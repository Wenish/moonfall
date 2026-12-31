"""Silas Knox, who finds everyone: bare arms, one red-hot lens for an eye, a long coat of armored leather, and a crossbow that folds out wider than a door."""
from people import *

ACID, COAT, PLATE, HIDE, DARK, PANTS = 0xB0FF3E, 0x505C26, 0x465438, 0x54381F, 0x1E1C18, 0x262420
GUNS["crossbow"] = dict(layers=[([(-0.050, 0.040), (-0.060, 0.074), (-0.010, 0.086), (0.260, 0.076), (0.330, 0.066), (0.330, 0.042), (0.180, 0.034), (0.040, 0.024), (-0.020, 0.028)], 0.034, "body", 80), ([(-0.050, 0.074), (-0.150, 0.070), (-0.190, 0.056), (-0.186, -0.016), (-0.160, -0.020), (-0.112, 0.030), (-0.050, 0.044)], 0.026, "body", 54), ([(0.080, 0.090), (0.290, 0.082), (0.345, 0.070), (0.345, 0.052), (0.080, 0.062)], 0.024, "metal", 50), ([(0.010, 0.088), (0.016, 0.122), (0.100, 0.120), (0.112, 0.090)], 0.024, "dark", 30), (GRIP, 0.024, "dark", 34)], barrel=[(0.30, 0.352, 0.060, 0.0100)], lights=[[(0.024, 0.102), (0.090, 0.101), (0.090, 0.112), (0.024, 0.113)]], seams=[[(0.03, 0.03), (0.03, 0.084)], [(-0.05, 0.058), (0.24, 0.054)]], front=(0.175, 0.032), muzzle=0.35)
BIG, OUT, TOP = 1.16, (-0.46, 0.88, 0.10), (0.25, 0.15, -1); BOW = gun("crossbow", metal=0x5C5E4E, body=0x2E3426, dark=0x241C16, core=ACID, size=BIG); SKIN = 0xB47C58
fig = Figure("m", muscle=1.34, heavy=1.04, hips=(0.022, -0.012, 0), hip=(-6, -14), sway=7, turn=18, lean=1, look=(3, -20, 4), shoulders=1.05, hands=((0.300, 0.700, 0.150), (-0.290, 0.800, 0.150)), elbows=((1, 0, -0.6), (-1, -0.7, -0.2)), feet=((0.135, -0.055), (-0.145, 0.085)), toes=(34, -16), knees=((0.35, 0, 1), (-0.25, 0, 1)))
PERSON = p = Person(fig, rim="mosshara", side=-1); held, g = hold(fig, 1, BOW, OUT, TOP, glove=0x241C16, size=1.14); p.add(held)
head = Head(fig, skin=SKIN, eyes=0x8AA04A, brows=0x3A2A1C, lip=0x8A5444, old=0.45, stubble=0.5, wide=1.04, jaw=1.34, chin=1.4, cheek=1.15, nose=1.32, bridge=1.45, open=0.54, brow_shape=(-0.1, 1.0), marks=lambda t, q: draw(t, line(q[:, 0] - 0.185 - (q[:, 1] - 0.4) * 0.3, 0.007) * (q[:, 1] > 0.22) * (q[:, 1] < 0.40) * (q[:, 2] > 0), 0xE0AA88)); p.add(head.part(tris=820))
# one lens over his right eye, on a band around the head
lens = lambda r, d, z=0.330: rod((-0.150, 0.462, z), (-0.168, 0.462, z + d), r); band = Field(lambda q: np.maximum(np.maximum(head.local(q) - F(0.030), np.abs(q[:, 1] - F(0.49) - np.abs(q[:, 0] + F(0.15)) * F(0.32)) - F(0.030)), np.minimum(np.maximum(q[:, 0] - F(0.02), F(0.0) - q[:, 0] - F(9)), 9)).astype(F) * F(0.9), head.local.low - 0.05, head.local.high + 0.05)
p.add(Part(head.put(fuse(cut(lens(0.095, 0.100), lens(0.070, 0.30)), lens(0.040, 0.030, 0.28), band, k=0.004)), "metal", 0x3A3A32, 150, "eyepiece", 0.0030, fine=1.3, line=0.7), Part(head.put(lens(0.074, 0.070)), "neon", ACID, 40, "lens", 0.0028, glow=1, line=0.4, paint=lambda t: draw(t, line(np.hypot(head.inside(t.p)[:, 0] + 0.165, head.inside(t.p)[:, 1] - 0.462) - 0.042, 0.007), 0x1C2A08)))
knot = [([(x * 0.5, 0.90, -0.42), (x + 0.02, 0.98, -0.58), (x * 1.6 + 0.02, 0.70, -0.72), (x * 2.2 + 0.03, 0.38, -0.66), (x * 2.6 + 0.04, 0.10, -0.56)], [0.05, 0.08, 0.09, 0.07, 0.008], [0.05, 0.06, 0.05, 0.04, 0.008]) for x in (-0.07, 0.0, 0.08)]
p.add(short(head, 0x4A3828, top=0.07, front=0.05, side=0.02, back=0.05, wild=0.3, many=9, groove=0.024, nape=0.24, tris=560, locks=knot + fringe("left", low=0.66, wide=0.8)[:1]), beard(head, 0x3E2C1E, full=1.15, long=0.18, tris=300, tips=0x7A6A58))
def ink(t): u, a = fig.limb_of("arm", 1, t.p); k = np.abs(((a / 45) % 1) - 0.5) * 2; on = t.p[:, 0] < fig.shoulder[1][0] + 0.02; draw(t, on * np.maximum(line(u - 0.24 - 0.03 * k, 0.010), line(u - 0.31 - 0.03 * k, 0.010)), 0x24301E)
p.add(bare(fig, head, arms=(1.0, 1.0), low=0.90, tris=640, paint=ink))
wrap = lambda i: (lambda t: draw(t, line((fig.limb_of("arm", i, t.p)[0] / 0.040 + fig.limb_of("arm", i, t.p)[1] / 360) % 1 - 0.5, 0.10), 0x140E0A))
for i in (0, 1): p.add(sleeve(fig, i, HIDE, "leather", t0=0.55, t1=0.97, loose=0.009, tris=110, name="wrap", paint=wrap(i)))
p.add(guard(fig, "arm", 0, 0.60, 0.90, PLATE, face=20, span=72, point=(0.05, 0.03), loose=0.020, thick=0.010, ridge=0.014, tris=80))
# the coat: sleeveless, armored across the chest, long behind
p.add(top(fig, DARK, "cloth", low=0.72, high=0.965, loose=0.006, tris=240)); p.add(cargo(fig, PANTS, knees=PLATE, to=0.80, tris=540))
p.add(jacket(fig, COAT, "leather", low=0.735, high=0.985, open=0.060, spread=0.9, sleeves=(0.08, 0.08), loose=0.020, thick=0.014, collar=0, tris=420, crease=0.007), collar(fig, COAT, high=0.078, flare=0.050, gap=52, y=0.980, thick=0.012))
J = grow(fig.trunk, 0.022); p.add(plating(fig, [(-0.058, 0.945), (-0.125, 0.940), (-0.122, 0.870), (-0.066, 0.845)], PLATE, mirrored=False, on=J, loose=0.002, thick=0.011, tris=70, name="breast"), pauldron(fig, 0, PLATE, 0.90, layers=2, up=1.1, tris=110))
def edge(t): a, b = tails.field.uv(t.p).T; inner = np.sum((t.p - fig.hips - v(0, 0.7, 0)) * t.n * [1, 0, 1], 1) < 0; draw(t, inner * 1.0, 0x5A3A20); draw(t, line(((b * 9) % 1) - 0.5, 0.05) * (~inner) * (a > 0.06), 0x24281A)
tails = skirts(fig, COAT, top_=0.745, length=0.62, spread=0.12, back=0.17, gap=62, wind=(0.10, 0.02, -0.06), tris=480, paint=edge, on=grow(fig.body, 0.014), start=0.016, ragged=0.45, wave=0.026, seed=6); p.add(tails)
p.add(belt(fig, 0x2E2218, y=0.720, wide=0.022, on=grow(fig.trunk, 0.016), tris=140), pouch(fig, 38, 0.705, 0x3E3020, (0.046, 0.058, 0.030), on=grow(fig.trunk, 0.024)), pouch(fig, -30, 0.705, 0x3E3020, (0.046, 0.058, 0.030), on=grow(fig.trunk, 0.024)), strap(fig, [fig.at_chest(v(0.105, 0.985, 0.03)), fig.at_chest(v(0.030, 0.900, 0.13)), fig.at_chest(v(-0.090, 0.780, 0.10))], 0.015, 0.006, HIDE, on=J, over=0.012, tris=100))
for i in (0, 1): p.add(combat(fig, i, 0x2E241A, t=0.68, chunky=1.2, plate=PLATE if i else None))
# the quiver behind his left shoulder, bolts lit at the ends
q0, q1 = fig.at_chest(v(-0.030, 0.790, -0.130)), fig.at_chest(v(0.115, 1.030, -0.135)); d = unit(q1 - q0); s1 = unit(np.cross(d, v(0, 0, 1))); s2 = np.cross(d, s1); p.add(Part(cut(rod(q0, q1, 0.044, 0.050), rod(q1 - v(*d) * 0.02, q1 + v(*d) * 0.1, 0.040), half(q1 + v(*d) * 0.018, -d) , k=0.002), "leather", HIDE, 120, "quiver", 0.0040))
bolts, fins = [], []
for n in range(6):
    a = n * 1.05; o = (s1 * math.cos(a) + s2 * math.sin(a)) * (0.026 if n else 0); e = q1 + o + d * (0.080 + 0.022 * (n % 3)); bolts.append(rod(q1 + o * 0.8 - d * 0.06, e, 0.0050)); fins.append(move(plate(outline([(0, 0.030), (0.013, 0.016), (0.013, -0.018), (-0.013, -0.018), (-0.013, 0.016)]), 0.0075, 0.001), e, frame(d, s1 * math.cos(a * 1.7) + s2 * math.sin(a * 1.7))))
p.add(Part(fuse(*bolts, k=0), "metal", 0x4A4A3E, 110, "bolts", 0.0030, line=0.6), Part(fuse(*fins, k=0), "neon", ACID, 130, "fins", 0.0028, glow=1, line=0.4))
# the bow itself: two folding limbs with joints, the string lit
P = lambda f: g.place(f, size=BIG); limbs, bones = [], []
for k in (1, -1):
    limbs += [move(plate(outline([(k * 0.010, 0.026), (k * 0.110, 0.040), (k * 0.120, 0.004), (k * 0.010, -0.026)]), 0.020, 0.002), (0, 0.058, 0.300), turn(90, 0, 0)), move(plate(outline([(k * 0.104, 0.044), (k * 0.196, 0.000), (k * 0.262, -0.078), (k * 0.250, -0.084), (k * 0.180, -0.030), (k * 0.108, 0.000)]), 0.014, 0.002), (0, 0.058, 0.300), turn(90, 0, 0))]
    bones.append(rod((k * 0.112, 0.040, 0.322), (k * 0.112, 0.076, 0.322), 0.0190))
p.add(Part(P(fuse(*limbs, k=0)), "metal", 0x5C5E4E, 170, "limbs", 0.0030, line=0.8), Part(P(fuse(*bones, k=0)), "metal", 0x6A5030, 60, "joints", 0.0030, line=0.7))
p.add(Part(P(fuse(*[rod((k * 0.254, 0.058, 0.218), (0, 0.082, 0.060), 0.0042) for k in (1, -1)], rod((0, 0.086, 0.070), (0, 0.082, 0.350), 0.0055), k=0)), "neon", ACID, 100, "string", 0.0026, glow=1, line=0.4))
# his other hand has the next bolt ready
h, k_ = fig.hand(0, (0.05, -0.50, 0.86), (-0.95, 0.1, 0), "fist", 1.14); p.add(Part(h, "leather", 0x241C16, 170, "hand0", 0.0030, fine=1.2, line=0.7)); w = unit(v(0.42, -0.62, 0.62)); B = lambda f: move(f, k_.at, frame(w, (0, 0.6, 1)))
p.add(Part(B(rod((0, -0.13, 0), (0, 0.150, 0), 0.0058)), "metal", 0x4A4A3E, 40, "bolt", 0.0030, line=0.6), Part(B(fuse(plate(outline([(0, 0.215), (0.017, 0.165), (0.010, 0.140), (-0.010, 0.140), (-0.017, 0.165)]), 0.009, 0.001), plate(outline([(0.004, -0.09), (0.016, -0.115), (0.016, -0.150), (0.004, -0.135), (-0.004, -0.135), (-0.016, -0.150), (-0.016, -0.115), (-0.004, -0.09)]), 0.006, 0.001))), "neon", ACID, 70, "bolt-head", 0.0028, glow=1, line=0.4))
