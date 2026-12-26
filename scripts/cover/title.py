"""
Finishes the cover: sky, haze, the glow of what's bright, color, and the game's name. Reads what scene.py rendered.

  python scripts/cover/title.py <out.png> [--work dist/cover]      # with numpy, scipy, pillow, fonttools, brotli and openimageio
"""
import io
import sys
import numpy as np
import OpenImageIO as oiio
from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import gaussian_filter, zoom

OUT = sys.argv[1]; WORK = sys.argv[sys.argv.index("--work") + 1] if "--work" in sys.argv else "dist/cover"
f = oiio.ImageInput.open(f"{WORK}/scene.exr"); layers, i = {}, 0
while f.seek_subimage(i, 0): spec = f.spec(); layers[spec.channelnames[0].split(".")[-2]] = np.asarray(f.read_image(i, 0, 0, spec.nchannels, oiio.FLOAT)).reshape(spec.height, spec.width, -1); i += 1
color, depth = layers["Combined"], layers["Depth"][..., 0]; H, W = depth.shape; rng = np.random.default_rng(5)
def rgb(h): c = np.array([(h >> s) & 255 for s in (16, 8, 0)]) / 255; return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4).astype(np.float32)
y, x = np.mgrid[0:H, 0:W] / H; x -= W / H / 2
blur = lambda a, s: np.dstack([gaussian_filter(a[..., i], s * H, mode="nearest") for i in range(a.shape[2])])
def cloud(seed, cells):
    """Soft shapes of a few sizes, 0 to 1."""
    r = np.random.default_rng(seed); out = 0
    for k in range(5): n = cells * 2 ** k; g = r.random((n + 3, int(n * W / H) + 3)); out = out + zoom(g, (H / n, H / n), order=3)[:H, :W] / 1.9 ** k
    return (out - out.min()) / (out.max() - out.min())

# the sky: dark above, plum and pink light low down, around the moon
MOON = (0.06, 0.36)
near = np.hypot(x - MOON[0], y - MOON[1]); veil = cloud(3, 3)
sky = rgb(0x0E1026) * 0.7 + rgb(0x5A3450) * (0.58 * np.exp(-(near / 0.55) ** 2) * (0.35 + veil))[..., None] + rgb(0x1A1E48) * (0.50 * cloud(9, 2) ** 2)[..., None]
stars = np.zeros((H, W)); n = 420; stars[rng.integers(0, H, n), rng.integers(0, W, n)] = rng.random(n) ** 5 * 9 * (H / 500) ** 2
sky += (gaussian_filter(stars, 0.0011 * H) * (1 - veil * 0.7) * np.clip((0.66 - y) / 0.08, 0, 1))[..., None] * np.array([1, 0.9, 1.0])
# pieces of the moon that burn up as they fall: where they are, how long their trail is, how bright
for px, py, long, power in ((-0.545, 0.075, 0.13, 1.0), (-0.30, 0.045, 0.09, 0.6), (0.555, 0.215, 0.15, 1.1), (0.47, 0.05, 0.07, 0.5)):
    way = np.array([px - 0.10, py + 0.55]); way = way / np.hypot(*way); along = -((x - px) * way[0] + (y - py) * way[1]); side = np.abs((x - px) * way[1] - (y - py) * way[0]); t = np.clip(along / long, 0, 1); on = np.where(along < 0, np.exp(-(along / 0.0022) ** 2), (1 - t) ** 2.2) * power
    sky = sky + (on * np.exp(-(side / (0.0022 * (1 - 0.8 * t))) ** 2))[..., None] * rgb(0xFFD0A0) * 3.2 + (on * np.exp(-(side / 0.007) ** 2))[..., None] * rgb(0xFF6A3C) * 0.55
a = color[..., 3:]; image = color[..., :3] + sky * (1 - a)

# haze between the ledges and the moon
far = np.where(np.isfinite(depth) & (depth < 1e4), depth, 60); haze = np.clip(1 - np.exp(-np.clip(far - 7.5, 0, 99) / 26), 0, 1) * a[..., 0]; haze = gaussian_filter(haze, 0.003 * H)
low = np.exp(-np.clip(0.72 - y, 0, 1) / 0.16) * gaussian_filter(np.clip((far - 7.0) / 6, 0, 1), 0.003 * H)
image = image * (1 - 0.12 * haze[..., None]) + rgb(0x524A80) * (0.05 * haze + 0.30 * low)[..., None]

# light spills over the edges of what stands in front of it
bright = np.clip(image - 0.75, 0, 6); image = image + 0.10 * blur(bright, 0.006) + 0.10 * blur(bright, 0.025) + 0.10 * blur(bright, 0.08)

image *= (1 - 0.55 * np.clip(np.hypot(x * 0.85, y - 0.46) - 0.34, 0, 1) ** 1.2 * 1.6)[..., None]
image *= (1 - 0.80 * np.clip((y - 0.70) / 0.20, 0, 1) ** 1.3)[..., None]  # the name's ground

def film(c): c = c * 1.05; return np.clip(c * (2.51 * c + 0.03) / (c * (2.43 * c + 0.59) + 0.14), 0, 1)
image = film(image); image = np.where(image <= 0.0031308, image * 12.92, 1.055 * image ** (1 / 2.4) - 0.055)
image += (gaussian_filter(rng.normal(size=(H, W)), 0.6) * 0.012)[..., None]

# the name, set letter by letter
S = 4; font = TTFont("public/assets/font/alegreya-sans-900.woff2"); font.flavor = None; f = io.BytesIO(); font.save(f)
def word(text, height, gap):
    f.seek(0); probe = ImageFont.truetype(f, 1000); b = probe.getbbox("H"); f.seek(0); face = ImageFont.truetype(f, int(1000 * height * H * S / (b[3] - b[1]))); top = face.getbbox("H")[1]
    wide = [face.getlength(c) for c in text]; step = gap * height * H * S; total = sum(wide) + step * (len(text) - 1); mask = Image.new("L", (W * S, H * S)); return face, top, wide, step, total, mask
def name(text, height, gap, base):
    face, top, wide, step, total, mask = word(text, height, gap); d = ImageDraw.Draw(mask); at = (W * S - total) / 2
    for c, w in zip(text, wide): d.text((at, (base - height) * H * S - top), c, 255, font=face); at += w + step
    return np.asarray(mask.resize((W, H), Image.LANCZOS)) / 255
letters = name("MOONFALL", 0.118, 0.20, 0.915); shade = np.clip(gaussian_filter(letters, 0.012 * H) * 1.2, 0, 1)
image *= (1 - 0.45 * shade)[..., None]; ink = np.array([0xFB, 0xF1, 0xEA]) / 255
image = image * (1 - letters[..., None]) + ink * letters[..., None]
Image.fromarray((np.clip(image, 0, 1) * 255 + 0.5).astype(np.uint8)).save(OUT, optimize=True)
