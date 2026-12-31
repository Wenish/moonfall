"""The Canyon Raider, who lives off what others lose: a hood, a breathing mask and round lenses, armor from three wrecks, half a torn cape and a sawn-off shotgun."""
from people import *

SUN, HOT, HOOD, RUST, STEEL, DARK, SKIN = 0xFFB030, 0xFF5A24, 0x84382A, 0x8A4226, 0x565052, 0x2A2222, 0xA06A4C
fig = Figure("m", muscle=1.20, hips=(-0.010, -0.050, 0), hip=(4, 14), sway=-5, turn=-18, lean=14, look=(9, 12, 6), shoulders=1.02,
             hands=((0.300, 0.800, 0.260), (-0.330, 0.640, 0.140)), elbows=((1, -0.5, -0.3), (-1, 0.0, -0.7)), feet=((0.150, 0.120), (-0.190, -0.090)), toes=(16, -44), knees=((0.35, 0, 1), (-0.65, 0, 0.9)))
PERSON = p = Person(fig, rim="cindra", side=1); head = Head(fig, skin=SKIN, eyes=0xC8A040, brows=0x201410); p.add(Part(grow(fig.throat, 0.015), "cloth", 0x2A1E1E, 60, "neck"))
full = fuse(ball((0, 0.600, -0.130), (0.500, 0.560, 0.560)), ball((0, 0.900, 0.130), (0.330, 0.260, 0.400)), strand([(0, 0.40, -0.10), (0, 0.05, -0.08), (0, -0.22, -0.05)], [0.46, 0.44, 0.60], [0.50, 0.44, 0.46], out=[(0, 0, 1)] * 3, steps=9, tip=0.2), k=0.16); inner = grow(full, -0.055)
shape = cut(both(full, half((0, 0.70, 0.400), (0, -0.42, 1)), k=0.02), both(inner, half((0, 0, -0.10), (0, 0, -1))), strand([(0, 0.30, 0.60), (0, -0.10, 0.60)], 0.34, 0.45, out=[(0, 0, 1)] * 2, steps=4), k=0.012)
def shade(t): q = head.inside(t.p).astype(F); draw(t, step(-0.030, -0.045, full(q)) * (q[:, 2] > -0.10), 0x1A1014); draw(t, line(((q[:, 1] * 9) % 1) - 0.5, 0.16) * (np.abs(q[:, 0]) < 0.022) * 0.9, 0x2A1410)
p.add(Part(rough(head.put(shape), folds(0.004, 20, 33), 0.004), "cloth", HOOD, 480, "hood", 0.0040, thin=0.006, paint=shade), Part(head.put(both(grow(head.local, 0.022), half((0, 0.42, 0), (0, -1, 0)))), "cloth", 0x241A1A, 120, "wrap-head"), mask(head, 0x3E302E, "leather", filters=True, tris=220, top=0.40), goggles(head, 0x2E2422, lens=0xFF8A24, y=0.465, up=0, tris=150))
for q in p.parts: q.color = 0x5E4C42 if q.name.startswith("filter") else q.color
p.add(cowl(fig, 0x4E2A22, y=0.996, high=0.040, wide=1.10, thick=0.026, tris=260))
def ink(t): u, a = fig.limb_of("arm", 1, t.p); draw(t, ((np.abs(((u * 11) % 1) - 0.5) < 0.16) * (u > 0.28) * (u < 0.46)) * (fig.chest_of(t.p)[:, 0] < -0.14) * 0.85, 0x4A2A24)
p.add(bare(fig, head, arms=(0.52, 1.02), low=0.735, tris=330, paint=ink, fine=1.2)); p.add(top(fig, DARK, "cloth", low=0.725, high=1.0, loose=0.008, tris=280, crease=0.006), cargo(fig, 0x332A2E, knees=RUST, to=0.80, pocket=0x443236))
# three wrecks: a car's door, a piece of hull, a warning sign
J = grow(fuse(fig.trunk, ball(fig.at_chest(v(0, 0.900, 0.030)), (0.105, 0.090, 0.058)), k=0.03), 0.010)
def door(t): q = fig.chest_of(t.p); draw(t, (np.abs(q[:, 1] - 0.905 + q[:, 0] * 0.5) < 0.0085) * 1.0, 0xB89A78); draw(t, step(0.62, 0.70, noise(t.p * 48, 3)) * 0.7, 0x3A2420)
def sign(t, x, y, z): draw(t, (np.abs((((z + y) / 0.030) % 1) - 0.5) < 0.25) * (x > 0.046) * 1.0, 0x241A18); draw(t, step(0.66, 0.74, noise(t.p * 48, 9)) * 0.7, 0x6A4226)
p.add(plating(fig, [(-0.120, 0.950), (-0.050, 0.985), (0.060, 0.985), (0.122, 0.950), (0.116, 0.870), (0.050, 0.842), (-0.060, 0.852), (-0.108, 0.886)], RUST, mirrored=False, on=J, loose=0.012, thick=0.014, tris=100, name="door", paint=door), plating(fig, [(-0.084, 0.860), (0.080, 0.850), (0.092, 0.800), (0.050, 0.758), (-0.040, 0.756), (-0.080, 0.792)], STEEL, mirrored=False, on=J, loose=0.004, thick=0.011, tris=90, name="hull"), plating(fig, [(0, 0.975), (0.095, 0.970), (0.110, 0.880), (0.050, 0.800), (0, 0.790)], STEEL, front=False, on=J, loose=0.004, thick=0.012, tris=90, name="back"))
p.add(strap(fig, [fig.at_chest(v(0.075, 0.945, 0.10)), fig.at_chest(v(0.02, 0.89, 0.13)), fig.at_chest(v(-0.10, 0.79, 0.08))], 0.013, 0.007, 0x5A3826, on=grow(fig.trunk, 0.030), tris=80, name="bandolier"))
B = grow(fuse(fig.trunk, ball(fig.at_chest(v(0, 0.900, 0.030)), (0.105, 0.090, 0.058)), k=0.03), 0.040)
SHELLS = []
for u in np.linspace(0, 1, 5):
    q = fig.at_chest(v(0.030 - 0.105 * u, 0.955 - 0.125 * u, 0.25)).astype(float); o = fig.chest @ v(0, 0, 1)
    for _ in range(30): q = q - o * float(B(q[None].astype(F))[0]) * 0.8
    SHELLS.append(q)
y_ = fig.chest @ unit(v(0.62, 0.78, 0)); p.add(Part(rod(SHELLS[0] + y_ * 0.030 + o * 0.016, SHELLS[-1] - y_ * 0.022 + o * 0.012, 0.0135), "neon", HOT, 70, "shells", 0.0030, glow=1, line=0.6, paint=lambda t: draw(t, (((t.p - SHELLS[-1]) @ y_ / 0.0405) % 1) > 0.66, 0x5A3426)))
p.add(pauldron(fig, 1, 0x9A6E2C, 1.12, layers=1, up=1.40, name="scrap", paint=sign), pauldron(fig, 1, RUST, 0.94, layers=1, up=1.0, name="scrap-low"), guard(fig, "arm", 1, 0.62, 0.92, 0x5A3826, face=10, span=120, taper=(1, 0.9), loose=0.008, thick=0.008, ridge=0, mat="leather", name="wrap"))
# the left forearm is a machine
a, b, c = fig.shoulder[0], fig.elbow[0], fig.wrist[0]; W = lambda t: b + (c - b) * t; d = unit(c - b); o = unit(np.cross(d, (0, 0, 1)))
p.add(Part(fuse(ball(b, 0.050), rod(W(0.02), W(0.96), 0.030, 0.026), *[rod(W(0.10) + v(*(o * 0.034 * k)), W(0.86) + v(*(o * 0.030 * k)), 0.0120) for k in (1, -1)], *[move(ring((0, 0, 0), r, 0.0105), W(t), frame(d, (0.1, 0.2, 1))) for t, r in ((0.16, 0.044), (0.88, 0.036))], k=0.003), "metal", STEEL, 260, "forearm", 0.0036), guard(fig, "arm", 0, 0.54, 0.90, RUST, face=30, span=80, taper=(1, 0.7), loose=0.020, thick=0.010, ridge=0.012, trim=HOT, paint=lambda t: draw(t, line(fig.limb_of("arm", 0, t.p)[1] - 40, 9) * (np.abs(fig.limb_of("arm", 0, t.p)[0] - 0.72) < 0.11), HOT, 1)))
h, _ = fig.hand(0, (0.25, -0.15, 1), (-0.45, -0.9, 0.1), "claw", 1.25); p.add(Part(h, "metal", 0x4A4246, 200, "hand0", 0.0030, line=0.8))
p.add(belt(fig, 0x4A2E22, y=0.722, wide=0.021, on=grow(fig.trunk, 0.012), tris=140), belt(fig, 0x5A3826, y=0.690, wide=0.013, tilt=(-0.028, 0.010), over=0.026, name="low", tris=130))
for a_, y in ((38, 0.700), (72, 0.690), (-62, 0.690)): p.add(pouch(fig, a_, y, 0x54362A, (0.046, 0.056, 0.032)))
for i in (0, 1): p.add(combat(fig, i, 0x3E2A24, t=0.70, chunky=1.25, plate=(STEEL, None)[i]))
# half a cape, torn, over the shoulder with the machine
rng = np.random.default_rng(8); N = 13; torn = rng.uniform(0, 1, N); ks = np.radians(np.linspace(24, 212, N)); g = []; from kit.mesh import gradient
for t in np.linspace(0, 1, 9):
    long = (0.40 + 0.20 * np.linspace(0, 1, N)) * (t - 0.42 * torn * (np.arange(N) % 2) * t ** 4); row = []
    for j, k in enumerate(ks): r = 0.070 + min(long[j], 0.17) * 0.95; y = 1.022 - max(long[j] - 0.13, 0) - 0.25 * min(long[j], 0.13); q = fig.at_chest(v(0.018 + r * math.sin(k) * 1.10, max(y, 0.93), r * math.cos(k) * 0.80 - 0.012)); row.append(q + [0.10 * t * math.sin(k), min(y - 0.93, 0), 0.018 * math.sin(j * 1.7) * t - 0.10 * t * t * (j / N)])
    row = np.array(row, F)
    for _ in range(8): row = row + gradient(fig.body, row, 0.004) * np.maximum(F(0.020) - fig.body(row), 0)[:, None]
    g.append(row)
rag = Part(sheet(np.array(g), 0.011), "cloth", HOOD, 440, "cape", 0.0036, thin=0.0070, sway=lambda x, y, z: 0.35 * smooth(0.98, 0.45, y) ** 1.5, phase=0.4, paint=lambda t: (draw(t, step(0.60, 0.75, rag.field.uv(t.p)[:, 0]) * 0.55, 0x3A1E1A), draw(t, line(rag.field.uv(t.p)[:, 0] - 0.44, 0.030) * 0.9, 0xC88A3A))); p.add(rag)
p.add(hold(fig, 1, gun("shotgun", metal=0x443C3E, body=0x3E2822, dark=0x2A1E1C, core=HOT, size=1.12), (-0.42, -0.42, 0.80), (-0.1, 0.8, 0.5), glove=0x4A3026)[0])
