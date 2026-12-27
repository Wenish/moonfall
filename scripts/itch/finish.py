"""
Finishes the pictures of the itch.io page. The banner is done the way `scripts/cover/title.py` does the cover: sky, haze, glow, color and the name.
The background is the match's sky, much darker, and repeats without a seam. The embed picture is a match, darker, so the Run button stands out.

  python scripts/itch/finish.py banner|embed|background <out> [--work dist/itch]      # with numpy, scipy, pillow, fonttools, brotli and openimageio
"""
import io
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import gaussian_filter, zoom

KIND, OUT = sys.argv[1:3]; WORK = sys.argv[sys.argv.index("--work") + 1] if "--work" in sys.argv else "dist/itch"
def save(image):
    done = Image.fromarray((np.clip(image, 0, 1) * 255 + 0.5).astype(np.uint8))
    done.save(OUT, optimize=True) if OUT.endswith(".png") else done.save(OUT, quality=90, optimize=True, progressive=True, subsampling=0)
def smooth(a): a = np.clip(a, 0, 1); return a * a * (3 - 2 * a)

if KIND == "background":
    void = np.array([0x11, 0x11, 0x1F]) / 255; W, H = 2560, 1280; rng = np.random.default_rng(2)
    sky = np.asarray(Image.open("public/assets/sky.webp").convert("RGB").resize((W, H), Image.LANCZOS)) / 255
    y = np.mgrid[0:H, 0:W][0] / H; edge = smooth(y / 0.10) * smooth((1 - y) / 0.30)  # the page's own color above and below
    sky = void * 0.62 + sky * 0.42
    stars = np.zeros((H, W)); n = 700; stars[rng.integers(0, H, n), rng.integers(0, W, n)] = rng.random(n) ** 4 * 5
    image = void + (sky - void) * edge[..., None] + gaussian_filter(stars, 0.8, mode="wrap")[..., None] * np.array([1, 0.92, 1]) * 0.8
    save(image + rng.normal(size=(H, W, 1)) * 0.004); sys.exit()

if KIND == "embed":
    image = np.asarray(Image.open(f"{WORK}/table.png").convert("RGB")) / 255; H, W = image.shape[:2]; y, x = np.mgrid[0:H, 0:W] / H; x -= W / H / 2
    calm = 0.80 - 0.42 * smooth((np.hypot(x * 0.62, y - 0.46) - 0.26) / 0.42) - 0.30 * np.exp(-(x / 0.17) ** 4 - ((y - 0.5) / 0.12) ** 4)
    save(image * calm[..., None] + np.array([0x11, 0x11, 0x1F]) / 255 * (1 - calm[..., None]) * 0.6); sys.exit()

import OpenImageIO as oiio
from fontTools.ttLib import TTFont
f = oiio.ImageInput.open(f"{WORK}/scene.exr"); layers, i = {}, 0
while f.seek_subimage(i, 0): spec = f.spec(); layers[spec.channelnames[0].split(".")[-2]] = np.asarray(f.read_image(i, 0, 0, spec.nchannels, oiio.FLOAT)).reshape(spec.height, spec.width, -1); i += 1
color, depth = layers["Combined"], layers["Depth"][..., 0]; H, W = depth.shape; rng = np.random.default_rng(5)
def rgb(h): c = np.array([(h >> s) & 255 for s in (16, 8, 0)]) / 255; return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4).astype(np.float32)
y, x = np.mgrid[0:H, 0:W] / H; x -= W / H / 2
blur = lambda a, s: np.dstack([gaussian_filter(a[..., i], s * H, mode="nearest") for i in range(a.shape[2])])
def cloud(seed, cells):
    r = np.random.default_rng(seed); out = 0
    for k in range(5): n = cells * 2 ** k; g = r.random((n + 3, int(n * W / H) + 3)); out = out + zoom(g, (H / n, H / n), order=3)[:H, :W] / 1.9 ** k
    return (out - out.min()) / (out.max() - out.min())

MOON = (0.04, 0.25)
near = np.hypot((x - MOON[0]) * 0.75, y - MOON[1]); veil = cloud(3, 3)
sky = rgb(0x0E1026) * 0.7 + rgb(0x5A3450) * (0.58 * np.exp(-(near / 0.62) ** 2) * (0.35 + veil))[..., None] + rgb(0x1A1E48) * (0.55 * cloud(9, 2) ** 2)[..., None]
stars = np.zeros((H, W)); n = int(330 * W / H); stars[rng.integers(0, H, n), rng.integers(0, W, n)] = rng.random(n) ** 5 * 9 * (H / 500) ** 2
sky += (gaussian_filter(stars, 0.0011 * H) * (1 - veil * 0.7) * np.clip((0.70 - y) / 0.08, 0, 1))[..., None] * np.array([1, 0.9, 1.0])
falls = ((-0.72, 0.13, 0.15, 1.0), (-0.52, 0.30, 0.09, 0.6), (0.80, 0.10, 0.12, 0.9), (1.45, 0.12, 0.10, 0.6))
for px, py, long, power in falls:
    way = np.array([px - 0.10, py + 0.75]); way = way / np.hypot(*way); along = -((x - px) * way[0] + (y - py) * way[1]); side = np.abs((x - px) * way[1] - (y - py) * way[0]); t = np.clip(along / long, 0, 1); on = np.where(along < 0, np.exp(-(along / 0.0022) ** 2), (1 - t) ** 2.2) * power
    sky = sky + (on * np.exp(-(side / (0.0022 * (1 - 0.8 * t))) ** 2))[..., None] * rgb(0xFFD0A0) * 3.2 + (on * np.exp(-(side / 0.007) ** 2))[..., None] * rgb(0xFF6A3C) * 0.55
a = color[..., 3:]; image = color[..., :3] + sky * (1 - a)

far = np.where(np.isfinite(depth) & (depth < 1e4), depth, 60); near_ = 13.5
haze = gaussian_filter(np.clip(1 - np.exp(-np.clip(far - near_, 0, 99) / 26), 0, 1) * a[..., 0], 0.003 * H)
low = np.exp(-np.clip(0.76 - y, 0, 1) / 0.16) * gaussian_filter(np.clip((far - near_) / 6, 0, 1), 0.003 * H)
image = image * (1 - 0.12 * haze[..., None]) + rgb(0x524A80) * (0.05 * haze + 0.30 * low)[..., None]
bright = np.clip(image - 0.75, 0, 6); image = image + 0.10 * blur(bright, 0.006) + 0.10 * blur(bright, 0.025) + 0.10 * blur(bright, 0.08)

image *= (1 - 0.5 * smooth((np.abs(x) / (W / H / 2) - 0.72) / 0.4))[..., None]  # calmer to the sides
middle = np.exp(-(x / 1.05) ** 4)
image *= (1 - 0.80 * smooth((y - 0.46) / 0.30) * middle)[..., None]; image *= (1 - 0.55 * smooth((y - 0.80) / 0.20))[..., None]

def film(c): c = c * 1.05; return np.clip(c * (2.51 * c + 0.03) / (c * (2.43 * c + 0.59) + 0.14), 0, 1)
image = film(image); image = np.where(image <= 0.0031308, image * 12.92, 1.055 * image ** (1 / 2.4) - 0.055)
image += (gaussian_filter(rng.normal(size=(H, W)), 0.6) * 0.012)[..., None]

# the name, set letter by letter
S = 4; height, gap, base = 0.185, 0.20, 0.88; font = TTFont("public/assets/font/alegreya-sans-900.woff2"); font.flavor = None; f = io.BytesIO(); font.save(f)
f.seek(0); b = ImageFont.truetype(f, 1000).getbbox("H"); f.seek(0); face = ImageFont.truetype(f, int(1000 * height * H * S / (b[3] - b[1]))); top = face.getbbox("H")[1]
wide = [face.getlength(c) for c in "MOONFALL"]; step = gap * height * H * S; at = (W * S - sum(wide) - step * 7) / 2; mask = Image.new("L", (W * S, H * S)); d = ImageDraw.Draw(mask)
for c, w in zip("MOONFALL", wide): d.text((at, (base - height) * H * S - top), c, 255, font=face); at += w + step
letters = np.asarray(mask.resize((W, H), Image.LANCZOS)) / 255; shade = np.clip(gaussian_filter(letters, 0.02 * H) * 1.2, 0, 1)
image *= (1 - 0.55 * shade)[..., None]; image = image * (1 - letters[..., None]) + np.array([0xFB, 0xF1, 0xEA]) / 255 * letters[..., None]
save(image)
