"""Seraphine Six, Angel of Death: six rifles open behind her like wings. She points, and they follow."""
from people import *

ICE, WHITE, BLACK, SILVER = 0x4AE8FF, 0xE8ECF8, 0x2C3350, 0xC8D4EC
fig = Figure("f", heel=0.050, hips=(0.020, 0, 0), hip=(-5, -10), sway=8, turn=8, lean=-6, look=(-12, -10, 6),
             hands=((0.255, 0.700, 0.030), (-0.340, 0.945, 0.260)), elbows=((1, 0.1, -0.7), (-0.8, -0.8, 0)), feet=((0.085, -0.020), (-0.130, 0.060)), toes=(16, -30), knees=((0.2, 0, 1), (-0.4, 0, 1)), bust=0.98)
PERSON = p = Person(fig); head = Head(fig, skin=0xF0CDBE, eyes=0x6AF0FF, brows=0x8A8498, lip=0xA84868, shadow=0x5A78B8, glow_eyes=0.9, brow_shape=(0.7, 0.7), smile=0.1, wide=0.98, jaw=0.90,
    marks=lambda t, q: draw(t, line(q[:, 0] - 0.175 - (q[:, 1] - 0.30) * 0.25, 0.006) * (q[:, 1] < 0.37) * (q[:, 1] > 0.17) * (q[:, 2] > 0.05), ICE, 1)); p.add(head.part(tris=950))
rng = np.random.default_rng(8); L = []
for n in range(13):
    a = np.radians(-118 + 236 * n / 12); x, z = 0.40 * np.sin(a + np.pi), 0.46 * np.cos(a + np.pi) - 0.02; L.append(flow(rng, (x * 0.25, 1.02, z * 0.35 + 0.06), (x * 1.05, -0.02 - 0.10 * (z < 0), z * 1.0), drop=(x, 0.62, z), wave=0.015, turns=0.6, out=0.06, n=6, wide=(0.08, 0.13, 0.13, 0.11, 0.06), thick=(0.04, 0.06, 0.055, 0.05, 0.03)))
L += [([(0.07, 1.00, 0.28), (-0.12, 0.93, 0.40), (-0.30, 0.74, 0.35), (-0.375, 0.44, 0.24), (-0.395, 0.10, 0.22)], [0.04, 0.075, 0.075, 0.060, 0.03], [0.03, 0.036, 0.032, 0.028, 0.02]), ([(0.10, 1.00, 0.28), (0.24, 0.88, 0.36), (0.365, 0.60, 0.25), (0.390, 0.12, 0.21)], [0.05, 0.075, 0.075, 0.05], [0.03, 0.036, 0.034, 0.02])]
p.add(hair(head, L, 0xDCE0F4, tris=720, k=0.005, tips=0x9AD8FF))
p.add(hat(head, 0xE4E8F6, "suit", brim=0.50, crown=0.33, tilt=(-19, 3, 7), curl=0.13, dip=0.0, at=0.81, band=0x2C3350, rim=ICE, tris=380))

# a suit of white plates over black, lights along the seams
def plates(t):
    q = fig.chest_of(t.p); h = fig.hips_of(t.p); x, y, z = q.T; ax = np.abs(x); up = y > 0.70
    white = (np.abs(ax - 0.030 - np.clip(y - 0.76, 0, 1) * 0.30) > 0.016) * up * (y < 1.0) * (z > -0.02) * (y > 0.80); white = np.maximum(white, up * (z <= -0.02) * (ax > 0.02) * (y < 1.0) * (y > 0.80))
    for i in (0, 1):
        s = 1 - 2 * i; u, a = fig.limb_of("arm", i, t.p); arm = (x * s > {0: 0.125, 1: 0.125}[i]) * up; white = np.where(arm, (u > 0.60) * (u < 0.90) + (u < 0.26), white); u, a = fig.limb_of("leg", i, t.p); leg = ~up * ((t.p[:, 0] - fig.hips[0]) * s > 0); white = np.where(leg, (np.abs(a - 30) < 62) * (u > 0.10) * (u < 0.43), white); draw(t, line(a + 34, 4) * leg * (u > 0.02), ICE, 1)
    draw(t, white, WHITE); draw(t, line(ax - 0.030 - np.clip(y - 0.76, 0, 1) * 0.30 - 0.016, 0.0028) * up * (z > 0) * (y > 0.80) * (y < 0.99) * (ax < 0.12), ICE, 1); draw(t, line(np.hypot(x, y - 0.905) - 0.0125, 0.0040) * (z > 0), ICE, 1)
p.add(suit(fig, BLACK, tris=1080, paint=plates, low=0.70, arms=(0.94, 0.94)))
low = grow(fig.body, 0.0045); p.add(belt(fig, SILVER, y=0.715, wide=0.012, mat="metal", over=0.008, tilt=(0.018, 0.012), tris=120)); p.add(Part(buckle(fig, badge(0.020, 6, 0.007), 0.706, on=low), "metal", SILVER, 80, "buckle", 0.0026))
for i in (0, 1): p.add(boot(fig, i, 0xE0E6F6, "suit", t=0.56, loose=0.010, tris=330, paint=lambda t, i=i: (draw(t, line(fig.limb_of("leg", i, t.p)[1] + 34, 5), ICE, 1), draw(t, line(fig.limb_of("leg", i, t.p)[0] - 0.585, 0.008), 0x2C3350))))
for i, k in ((0, 1), (1, -1)): p.add(Part(move(fuse(ball((0, 0, 0), (0.046, 0.030, 0.046)), ball((k * 0.016, -0.020, 0), (0.040, 0.030, 0.042)), k=0.004), fig.shoulder[i] + v(k * 0.010, 0.012, 0), fig.chest), "suit", WHITE, 110, f"pad{i}", paint=lambda t: None))
a, _ = fig.hand(0, (0.30, -1, 0.05), (-1, 0, -0.1), "relaxed", 1.1); b, g = fig.hand(1, (-0.35, 0.10, 1), (0.25, -1, 0.1), "point", 1.1); p.add(Part(a, "suit", BLACK, 200, "hand0", 0.0028), Part(b, "suit", BLACK, 200, "hand1", 0.0028))

# the wings: six rifles on a halo of light, muzzles out
back = fig.at_chest(v(0, 0.93, -0.155)); gun = rifle(size=1.22, long=1.05, metal=0xD8E2F6, body=0x46528A, core=ICE, tris=(130, 64, 40), scope=True)
for n in range(6):
    side = 1 if n < 3 else -1; a = np.radians((64, 22, -20)[n % 3]); out = v(side * np.cos(a), np.sin(a), -0.10); p.add([q for q in gun(floating(back + out * 0.105 + v(0, 0, -0.022 * (n % 3)), (-side * np.sin(a) * 1.0, np.cos(a), 0.0), out), str(n))])
for q in p.parts:
    if q.name.startswith("rifle"): q.sway, q.mode, q.phase = (lambda x, y, z: np.full(len(x), 0.16, np.float32)), 1, 0.12 * int(q.name[5]); q.line = 0.8
halo = move(ring((0, 0, 0), 0.112, 0.0055), back + v(0, 0, 0.012), turn(90, 0, 0)); p.add(Part(halo, "neon", ICE, 110, "halo", 0.0034, glow=1, line=0.4))
