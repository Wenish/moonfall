"""High Noon: two of them, forty steps, one sun. Somebody will move first."""
from people import *

ACID, AMBER, DARK = 0x9CFF5A, 0xFFB84A, 0x18241C
PERSON = p = Person(rim="mosshara"); HEIGHT = 1.8
def face_(t, x, y): r = np.hypot(x, y); a = np.arctan2(y, x); t.color[:] = mix(np.tile(rgb(0xFFF6D0), (len(x), 1)), rgb(AMBER), step(0.45, 0.95, r)); draw(t, line(r - 0.80, 0.012) + line(((a / 6.2832 * 12) % 1) - 0.5, 0.03) * (r > 0.84), 0xFF7A2A, 1)
p.add(disc((0, 0.86, -0.50), 0.44, AMBER, "sun", paint=face_, ink=0, glow=1))
A = dict(sex="f", turn=20, look=(6, 14, 0), hands=((0.30, 0.66, 0.02), (-0.27, 0.66, 0.10)), elbows=((1, 0, -0.5), (-1, 0.1, -0.5)), feet=((0.15, -0.05), (-0.15, 0.06))); B = dict(A, sex="m", turn=-16, look=(6, -12, 0), muscle=1.05)
for n, (kw, x, face, c, lit) in enumerate(((A, -0.46, 62, 0x3A5232, ACID), (B, 0.46, -62, 0x5A4428, AMBER))):
    f = Figure(**kw); i = 1 if n == 0 else 0; h, g = f.hand(i, (0, -0.9, 0.35), (0.5 if i else -0.5, 0, -0.3), "claw", 1.2); hd = Head(f, skin=(0x9A6A48, 0x6A4430)[n], jaw=1.1, eyes=lit, glow_eyes=0.6)
    tails = skirts(f, c, "leather", length=0.46, spread=0.12, back=0.20, gap=46, wind=(0.02, 0.03, -0.14), tris=360, ragged=0.35, seed=n + 1)
    parts = [suit(f, 0x26302A, "suit", low=0.60, tris=460), cargo(f, 0x2E382E, tris=420, knees=0x6A7A5A), hd.part(tris=320), Part(fuse(f.throat, k=0), "skin", 0x6A4A38, 60, "neck"), (hood(hd, c, trim=lit) if n == 0 else [mask(hd, 0x20180F, trim=lit), short(hd, 0x2A1C14, tris=240)]), jacket(f, c, "leather", low=0.745, open=0.06, tris=380, loose=0.02), tails, pauldron(f, 0, 0x6A7A5A, trim=lit), pauldron(f, 1, 0x6A7A5A), Part(h, "leather", 0x1A1C18, 160, "hand", 0.0032), holster(f, i, 0x4A3424, t=0.20, trim=lit, gun=revolver(size=1.3, core=lit)), *[combat(f, j, 0x1C2018, tris=240) for j in (0, 1)]]
    p.add([q for q in shifted([q for q in parts if n == 0 or True], (x, 0, 0.08), turn(0, face, 0), 0.86, f"d{n}")])
for k in (1, -1): p.add(Part(move(plate(outline([(-0.10, 0), (0.10, 0), (0.08, 0.03), (-0.07, 0.035)]), 0.10, 0.01), (0.12 * k, 0, 0.1)), "bone", 0x6A7A4E, 40, f"stone{k}", 0.005))
