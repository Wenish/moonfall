"""Amber Blaze, a pit fighter: a crest of auburn curls, a split lip, wrapped waist, and two gauntlets as large as engines that crackle."""
from people import *

SUN, HOT, VEST, STEEL, DARK, SKIN = 0xFFC24A, 0xFF6A2A, 0x3A2630, 0x5C4E4C, 0x2A2024, 0x8A5640
fig = Figure("f", muscle=1.34, hips=(0.000, -0.046, 0.010), hip=(-3, -26), sway=4, turn=-28, lean=9, look=(4, 10, -6), heel=0.012, bust=0.88, shoulders=1.08,
             hands=((0.245, 0.905, 0.270), (-0.245, 0.860, 0.150)), elbows=((0.7, -1, -0.1), (-0.8, -1, 0.0)), feet=((0.115, 0.150), (-0.165, -0.120)), toes=(6, -52), knees=((0.25, 0, 1), (-0.75, 0, 0.9)))
PERSON = p = Person(fig, rim="cindra", side=-1)
def soft(t, q):
    """No beard of shadow on a woman's jaw: the dark side of her cheeks and chin keeps some of her skin's color."""
    x, y, z = np.abs(q[:, 0]), q[:, 1], q[:, 2]; m = step(0.44, 0.36, y) * step(-0.05, 0.06, z) * (1 - np.exp(-((x / 0.115) ** 4 + ((y - 0.176) / 0.050) ** 4))) * (1 - np.exp(-((x / 0.060) ** 4 + ((y - 0.300) / 0.045) ** 4))); t.color[:] = mix(t.color, np.maximum(t.color, rgb(SKIN) * [0.80, 0.58, 0.54]), m * 0.85)
def marks(t, q):
    soft(t, q)
    x, y = q[:, 0], q[:, 1]; draw(t, line(x - 0.044 - (y - 0.16) * 0.3, 0.0065) * (y > 0.130) * (y < 0.212) * (q[:, 2] > 0.2), 0x5A1418); draw(t, line(y - 0.575 + (x + 0.17) * 0.5, 0.0065) * (np.abs(x + 0.195) < 0.035) * (q[:, 2] > 0), 0xC88A70); draw(t, line(y - 0.352, 0.016) * (np.abs(x) < 0.075) * (q[:, 2] > 0.3), 0xB89A80)
head = Head(fig, skin=SKIN, eyes=0xE0902A, brows=0x241210, lip=0x8A3A34, smile=1.0, brow_shape=(0, 1.0), wide=1.02, jaw=1.12, chin=1.04, cheek=1.22, nose=1.10, bridge=1.02, lips=1.12, eye=0.95, tilt=0.018, open=0.66, lash=0.6, wing=0.4, eyes_at=0.468, marks=marks); p.add(head.part(tris=820))
# tight at the sides, and from the forehead to the neck a crest of curls
rng = np.random.default_rng(23); MID = np.array([0, 0.60, -0.075]); from scipy.spatial import cKDTree
def ridge(f, up=0.0): a = math.radians(f); return MID + np.array([0, math.sin(a) * (0.42 + up), math.cos(a) * (0.44 + up)])
F_ = np.linspace(24, 214, 9); tall_ = np.interp(F_, [24, 55, 95, 150, 214], [0.07, 0.24, 0.26, 0.16, 0.02]); wide_ = np.interp(F_, [24, 70, 140, 214], [0.17, 0.225, 0.205, 0.10])
crest = strand([ridge(f, t * 0.45) for f, t in zip(F_, tall_)], wide_, tall_ * 0.60 + 0.08, out=[ridge(f, 0.3) - MID for f in F_], steps=30, tip=0.5)
# where each tight curl sits on it, and how it's wound
from kit.mesh import gradient
P = np.array([ridge(f, t * 0.45 + rng.uniform(-0.1, 0.4)) + [rng.uniform(-0.3, 0.3), 0, 0] for f in rng.uniform(18, 220, 420) for t in (np.interp(f, F_, tall_),)], F)
for _ in range(8): P = P - gradient(crest, P, 0.004) * crest(P)[:, None]
keep = []
for q in P:
    if not keep or np.linalg.norm(np.array(keep) - q, axis=1).min() > 0.066: keep.append(q)
P = np.array(keep); OUT = gradient(crest, P.astype(F), 0.004).astype(float); TREE = cKDTree(P); WAY, HAND, FAT = rng.uniform(0, 1, len(P)), rng.choice([-1, 1], len(P)), rng.uniform(0.6, 1.3, len(P))
def bumps(x, y, z): d = TREE.query(np.stack([x, y, z], 1))[0]; return 0.024 * np.clip(1 - (d / 0.055) ** 2, -0.4, 1)
def curl(t):
    q = head.inside(t.p); _, i = TREE.query(q); o = q - P[i]; s = np.cross(OUT[i], [0.35, 0.25, 0.9]); s = s / np.linalg.norm(s, axis=1, keepdims=True); u = np.cross(OUT[i], s); x, y = (o * s).sum(1) * FAT[i], (o * u).sum(1); r = np.hypot(x, y) / 0.055; k = np.arctan2(y, x) / 6.2832 * HAND[i]
    w = np.abs(((r * 1.25 + k + WAY[i]) % 1) - 0.5) * 2; draw(t, step(0.62, 0.86, w) * step(0.10, 0.35, r) * 0.9, 0x3A1218); draw(t, step(0.34, 0.10, w) * step(0.30, 0.65, t.light) * step(0.15, 0.4, r) * 0.7, 0xE8833C)
p.add(short(head, 0x6A2E22, top=0.03, front=0.02, side=0.012, back=0.02, wild=0.1, many=17, groove=0.014, nape=0.26, tris=330))
p.add(Part(head.put(rough(crest, bumps, 0.024)), "hair", 0x9A3C20, 760, "curls", 0.0030, paint=curl, fine=1.6))
# a short armored top, an open vest, cloth wrapped around her waist
p.add(bare(fig, head, arms=(0.80, 0.80), low=0.735, tris=440, paint=lambda t: draw(t, ink(t), 0x3A1A18)))
def ink(t):
    u, a = fig.limb_of("arm", 1, t.p); return (step(0.10, 0.06, np.abs(((u * 13 + np.abs(((a / 60) % 1) - 0.5)) % 1) - 0.5)) * (u > 0.24) * (u < 0.44)) * (fig.chest_of(t.p)[:, 0] < -0.12)
p.add(top(fig, 0x3A2226, "leather", low=0.828, high=0.952, neck=(0.052, 0.022), loose=0.006, tris=230), plating(fig, [(0, 0.915), (0.050, 0.935), (0.084, 0.915), (0.074, 0.852), (0, 0.838)], STEEL, loose=0.008, thick=0.008, ridge=0.008, tris=120, name="chest", paint=lambda t: draw(t, line(fig.chest_of(t.p)[:, 1] - 0.868 + np.abs(fig.chest_of(t.p)[:, 0]) * 0.35, 0.0040), HOT, 1)))
p.add(jacket(fig, VEST, "leather", low=0.800, high=0.985, open=0.088, spread=0.85, sleeves=(0, 0), loose=0.018, thick=0.011, collar=0, cuff=0.004, tris=400, crease=0.006, paint=lambda t: (draw(t, flame(t) * (fig.chest_of(t.p)[:, 2] < 0), HOT, 0.9), draw(t, line(np.abs(fig.chest_of(t.p)[:, 0]) - 0.082, 0.0045) * (fig.chest_of(t.p)[:, 2] > 0) * (fig.chest_of(t.p)[:, 1] < 0.97), 0xB8803A))), collar(fig, 0x7A3626, high=0.056, flare=0.040, gap=56, tris=120))
def flame(t): q = fig.chest_of(t.p); r = np.hypot(q[:, 0], q[:, 1] - 0.895); return line(r - 0.036 - 0.010 * np.abs(((np.arctan2(q[:, 0], q[:, 1] - 0.895) / 0.7854) % 1) - 0.5) * 2, 0.0050)
p.add(Part(rough(both(both(grow(fig.trunk, 0.012), half(fig.at_chest(v(0, 0.795, 0)), fig.chest @ v(0, 1, 0))), half(fig.at_hip(v(0, 0.700, 0)), fig.pelvis @ v(0, -1, 0))), lambda x, y, z: 0.005 * np.abs((((y + x * 0.25) * 42) % 1) - 0.5) * 2, 0.005), "cloth", 0x9A7A60, 210, "wrap", 0.0038, paint=lambda t: draw(t, line((((t.p[:, 1] + t.p[:, 0] * 0.25) * 42) % 1) - 0.5, 0.06), 0x3A2420)))
p.add(cargo(fig, 0x462C2C, knees=STEEL, to=0.86, pocket=0x5A3630)); p.add(belt(fig, 0x4A2A20, y=0.712, wide=0.016, on=grow(fig.trunk, 0.012), tris=130), pouch(fig, -78, 0.690, 0x4A2E26, (0.046, 0.054, 0.030)))
p.add(Part(buckle(fig, plate(outline([(0, 0.022), (0.026, 0.010), (0.020, -0.020), (-0.020, -0.020), (-0.026, 0.010)]), 0.010, 0.002), 0.712, on=grow(fig.trunk, 0.018)), "metal", 0x8A6A3A, 40, "buckle", 0.0028))
sash = scarf([fig.at_hip(v(-0.09, 0.715, -0.075)), fig.at_hip(v(-0.17, 0.62, -0.13)), fig.at_hip(v(-0.22, 0.50, -0.17)), fig.at_hip(v(-0.32, 0.42, -0.22))], wide=0.032, thick=0.008, color=0x9A7A60, tris=90, name="sash"); p.add(sash)
for i in (0, 1): p.add(combat(fig, i, 0x7A3222, "suit", t=0.84, chunky=1.38, accent=HOT, sole=0x8A7A72, tris=370))
# the gauntlets: a block around each fist, coils on the forearm, sparks between the knuckles
def gauntlet(i, size):
    e, w = fig.elbow[i], fig.wrist[i]; d = unit(w - e); top_ = unit(np.cross(d, (1, 0, 0))); top_ = top_ if top_[1] > 0 else -top_; m = frame(d, top_); at = w + d * 0.030; put = lambda f: move(f, at, m, size); inv = lambda t: ((np.asarray(t.p, float) - at) @ m) / size
    side_ = lambda pts, w: move(plate(outline([(-z, y) for z, y in pts]), w, 0.006), by=turn(0, 90, 0))
    fist = both(plate(outline([(-0.050, -0.060), (0.050, -0.060), (0.066, -0.030), (0.066, 0.030), (0.052, 0.056), (-0.052, 0.056), (-0.066, 0.030), (-0.066, -0.030)]), 0.2, 0.004), side_([(-0.050, -0.040), (-0.034, 0.052), (0.030, 0.056), (0.058, 0.026), (0.060, -0.060), (-0.030, -0.060)], 0.2)); knuckles = fuse(*[both(box((x, 0.050, 0.010), (0.026, 0.056, 0.086), 0.004), side_([(-0.034, 0.030), (-0.034, 0.066), (0.012, 0.080), (0.054, 0.060), (0.056, 0.022)], 0.2)) for x in (-0.046, -0.0155, 0.0155, 0.046)], k=0.001)
    cuff = both(plate(outline([(-0.040, -0.050), (0.040, -0.050), (0.052, -0.085), (0.072, -0.190), (0.050, -0.215), (-0.050, -0.215), (-0.072, -0.190), (-0.052, -0.085)]), 0.2, 0.004), side_([(-0.036, -0.050), (0.040, -0.050), (0.062, -0.100), (0.078, -0.200), (0.050, -0.222), (-0.046, -0.190)], 0.2))
    def coil(t): x, y, z = inv(t).T; draw(t, (np.abs(((y / 0.024) % 1) - 0.5) < 0.24) * (y > -0.180) * (y < -0.092) * (np.abs(x) < 0.024) * (z > 0.030), SUN, 1); draw(t, line(np.abs(x) - 0.031, 0.0022) * (y < -0.075) * (z > 0.03), 0x0A0608)
    def face_(t): x, y, z = inv(t).T; draw(t, line(np.abs(x) - 0.030, 0.0030) * (z > 0.045) * (y < 0.02), 0x0A0608); draw(t, line(y + 0.022, 0.0045) * (np.abs(x) > 0.055) * (np.abs(z) < 0.032), HOT, 1)
    p.add(Part(put(fist), "suit", 0xA04224, 130, f"fist{i}", 0.0034, paint=face_), Part(put(knuckles), "metal", STEEL, 150, f"knuckles{i}", 0.0032, paint=lambda t: draw(t, line(inv(t)[:, 2] - 0.010, 0.0060) * (inv(t)[:, 1] > 0.062), SUN, 1)), Part(put(cuff), "suit", 0x6A4A40, 130, f"cuff{i}", 0.0036, paint=coil))
    bolt = [(0.075, 0.020, 0.0), (0.098, 0.062, 0.02), (0.070, 0.084, 0.02), (0.088, 0.140, 0.01)]; p.add(Part(put(fuse(*[rod((k * a[0], a[1], a[2]), (k * b_[0], b_[1], b_[2]), 0.0075 - 0.0018 * n, 0.0057 - 0.0018 * n) for k in ((1, -1) if i == 0 else (1 - 2 * i,)) for n, (a, b_) in enumerate(zip(bolt, bolt[1:]))])), "neon", SUN, 60, f"arc{i}", 0.0026, glow=1, line=0.4, phase=0.5 * i, sway=lambda x, y, z: np.full(len(x), 0.05, np.float32)))
gauntlet(0, 1.14); gauntlet(1, 1.14)
