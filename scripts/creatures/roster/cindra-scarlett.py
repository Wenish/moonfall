"""Scarlett Vayne, Queen of the Outlaws: one revolver up beside her face, the other out to the side, weight on one hip, her cape torn and full of light."""
from people import *

NEON, HOT, GOLD, WINE = 0xFF2E4E, 0xFF8A3A, 0xF2B450, 0x5E2036
fig = Figure("f", heel=0.042, hips=(-0.026, 0, 0), hip=(6, 12), sway=-9, turn=-10, lean=-6, look=(-12, 16, -7),
             hands=((0.270, 1.060, 0.110), (-0.385, 0.730, 0.140)), elbows=((1, -0.9, 0.15), (-0.7, 0.2, -1)), feet=((0.170, 0.060), (-0.080, -0.020)), toes=(34, -16), knees=((0.45, 0, 1), (-0.15, 0, 1)), bust=1.04)
PERSON = p = Person(fig); head = Head(fig, skin=0xF2BC9E, eyes=0x4FE09A, brows=0x5A1418, lip=0xC01830, shadow=0x9A3A50, smile=0.9, gaze=(-0.006, 0), brow_shape=(0.6, 0.35), jaw=0.94, cheek=1.1)
p.add(head.part(tris=950))
p.add(Part(fuse(fig.throat, both(grow(fig.trunk, 0), half(fig.at_chest(v(0, 0.70, 0)), fig.chest @ v(0, -1, 0))), k=0.012), "skin", head.c["skin"], 330, "torso", ink=0.8, fine=1.3, paint=fig.form))

# hair: long waves over both shoulders and down her back
rng = np.random.default_rng(5); L = []
for x, z, end in ((0.40, 0.10, (0.56, -0.52, 0.28)), (-0.41, 0.14, (-0.60, -0.44, 0.26)), (0.43, -0.06, (0.72, -0.76, 0.02)), (-0.43, -0.06, (-0.70, -0.80, 0.02)), (0.36, -0.28, (0.60, -1.00, -0.22)), (-0.36, -0.28, (-0.64, -0.95, -0.24)), (0.20, -0.44, (0.28, -1.12, -0.44)), (-0.20, -0.44, (-0.24, -1.18, -0.46)), (0.0, -0.48, (0.04, -1.10, -0.50)), (0.10, -0.46, (0.48, -0.92, -0.38)), (-0.12, -0.46, (-0.50, -0.94, -0.40))):
    L.append(flow(rng, (x * 0.35, 1.00, z * 0.45 + 0.05), end, drop=(x, 0.60, z), wave=0.110, turns=1.4, out=0.20, wide=(0.10, 0.19, 0.19, 0.16, 0.11, 0.015), thick=(0.04, 0.085, 0.085, 0.075, 0.05, 0.015)))
L += [([(0.06, 0.96, 0.33), (0.23, 0.84, 0.37), (0.335, 0.60, 0.31), (0.330, 0.34, 0.27), (0.40, 0.10, 0.29), (0.37, -0.12, 0.33)], [0.03, 0.075, 0.065, 0.050, 0.040, 0.008], [0.02, 0.035, 0.032, 0.028, 0.022, 0.008]), ([(0.02, 0.97, 0.33), (-0.16, 0.90, 0.38), (-0.305, 0.70, 0.35), (-0.345, 0.46, 0.27), (-0.40, 0.22, 0.27)], [0.03, 0.085, 0.080, 0.060, 0.010], [0.02, 0.036, 0.034, 0.030, 0.010])]
p.add(hair(head, L, 0xD8203A, tris=1050, tips=0xFF6A3A, sway=lambda x, y, z: 0.30 * smooth(1.02, 0.80, y), phase=0.2, k=0.006))
p.add(hat(head, 0x3A2838, brim=0.60, crown=0.40, tilt=(-20, 4, -8), curl=0.20, dip=0.02, at=0.80, band=0xA81830, rim=NEON, tris=400))

# clothes
def hem(t): draw(t, line(fig.chest_of(t.p)[:, 1] - 0.850, 0.0045), HOT, 1)
p.add(top(fig, 0xC01C34, "leather", low=0.845, high=0.952, neck=(0.050, 0.030), loose=0.006, tris=280, paint=hem))
def stripe(t):
    for i in (0, 1): u, a = fig.limb_of("leg", i, t.p); draw(t, line(a - 12, 5) * (u > 0.02) * ((t.p[:, 0] - fig.hips[0]) * (1 - 2 * i) > 0), NEON, 1)
low = trousers(fig, WINE, "leather", loose=0.006, top=0.752, tris=520, paint=stripe); p.add(low)
def trim(t):
    q = fig.chest_of(t.p); draw(t, np.maximum(line(q[:, 1] - 0.822, 0.0050), line(np.abs(q[:, 0]) - 0.062, 0.0045) * (q[:, 2] > 0) * (q[:, 1] < 0.985)), NEON, 1)
    for i in (0, 1): u, _ = fig.limb_of("arm", i, t.p); draw(t, line(u - 0.86, 0.012) * ((q[:, 0]) * (1 - 2 * i) > 0.09), HOT, 1)
p.add(jacket(fig, 0x5A2C3E, low=0.815, high=0.985, open=0.060, spread=0.95, sleeves=(0.90, 0.90), tris=560, paint=trim, loose=0.014))
p.add(belt(fig, 0x8A3A3A, y=0.742, wide=0.012, tris=130), belt(fig, 0x7A2C38, y=0.705, wide=0.013, tilt=(0.030, 0.012), over=0.015, name="gunbelt", tris=140))
p.add(Part(buckle(fig, fuse(badge(0.021, 5, 0.008), move(ring((0, 0, 0), 0.0245, 0.0034), (0, 0, 0), turn(90, 0, 0)), k=0.001), 0.742, on=low.field), "gold", GOLD, 100, "buckle", 0.0026, fine=1.5))
for i in (0, 1): p.add(boot(fig, i, 0x9A2030, t=0.60, tris=300, paint=lambda t, i=i: draw(t, line(fig.limb_of("leg", i, t.p)[0] - 0.625, 0.008), HOT, 1)))

# the two revolvers
up_, g0 = fig.hand(0, (-0.25, 1, 0.10), (-0.95, -0.25, 0.1), "trigger", 1.15); out_, g1 = fig.hand(1, (-0.72, -0.35, 0.60), (0.75, -0.30, 0.55), "trigger", 1.15)
for h, n in ((up_, "hand0"), (out_, "hand1")): p.add(Part(h, "leather", 0x6A2838, 190, n, 0.0028, fine=1.2))
gun = revolver(size=1.55, long=1.10, fat=1.18, metal=0xB8A8BE, core=NEON, gold=GOLD, grip=0x8A2430, tris=(190, 56, 50))
p.add(gun(g0.place, "0"), gun(g1.place, "1"))
for i in (0, 1): p.add(holster(fig, i, 0x7A2C38, 0.20, 1.0, trim=HOT, tris=80))

# the cape is a hologram that's coming apart
def holo(t):
    a, b = cape_.field.uv(t.p).T; g = 0.25 + 0.75 * a ** 1.2; rows = step(0.30, 0.10, np.abs(((a * 16) % 1) - 0.5) * 2) * 0.35; edge = np.maximum(step(0.955, 0.985, a), step(0.030, 0.012, np.minimum(b, 1 - b)))
    c = mix(rgb(0x7A0E34) * np.ones((len(a), 1)), rgb(0xFF2E5E), g * 0.8); c = mix(c, rgb(0xFF9A5A), np.clip(step(0.72, 1.0, a) * 0.6 + rows * g, 0, 1)); c = c * (0.60 + 0.6 * t.light[:, None]); t.color[:] = mix(c, rgb(0xFFC08A), edge); t.glow[:] = np.clip(edge + 0.42 * g + rows * g * 0.6, 0, 1)
cape_ = cape(fig, 0xC01A44, length=0.86, wide=0.13, spread=0.26, back=0.22, wind=(0.12, 0.06, -0.08), ragged=0.55, tris=560, paint=holo, sway=0.6); p.add(cape_)
