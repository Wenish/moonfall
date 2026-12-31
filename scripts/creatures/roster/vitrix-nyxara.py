"""Nyxara, the Nightmare Rider: an alien with curved horns, white hair and light under her skin, half in black armor, half bare to the arm. She rides a six-legged beast with a piece of night sky for a mane, and carries a long curved lance."""
from people import *
from people.hair import bundle, Locks
from kit.field import _curve

SHOT, TURN = 0.30, 0.12
HEIGHT = 1.50
ICE, BLUE, VIOLET, SKIN, HAIR, SUIT, PLATE, EDGE, HIDE = 0x4AE6FF, 0x3A6CE8, 0x6A54D8, 0xB09CDA, 0xB0B0CE, 0x1C2142, 0x46568C, 0x96A2C4, 0x34449A
YAW = -64; B = turn(0, YAW, 0); L = lambda x, y, z: v(*(B @ v(x, y, z))); M = lambda f: move(f, (0, 0, 0), B); inv = lambda q: np.asarray(q, float) @ B  # the beast's own places: z ahead, x to its left
fl, fr = L(0.200, 0, 0.060), L(-0.200, 0, 0.060)
fig = Figure("f", muscle=1.04, hips=(0, 0.012, 0), hip=(-3, YAW + 20), sway=5, turn=-14, lean=-3, look=(4, 4, -5), bust=0.92, shoulders=1.06, hands=((0.330, 0.800, 0.110), (-0.215, 0.775, 0.200)), elbows=((1, -0.4, -0.7), (-1, -0.5, -0.4)), feet=((fl[0], fl[2]), (fr[0], fr[2])), lift=(0.215, 0.215), toes=(YAW + 16, YAW - 16), knees=(tuple(L(0.70, 0.20, 1)), tuple(L(-0.70, 0.20, 1))))
PERSON = p = Person(fig, rim="vitrix", side=1)

# ---------------------------------------------------------------- the rider
def runes(t, q):
    x, y, z = q.T; ax = np.abs(x); f = z > 0.05; draw(t, step(0.0010, -0.004, np.maximum(ax * 1.0 + np.abs(y - 0.690) * 0.34 - 0.020, 0)) * f, ICE, 1); draw(t, line(ax - 0.205 - (y - 0.30) * 0.42, 0.0062) * (y > 0.21) * (y < 0.370) * (ax < 0.262) * f, ICE, 1); draw(t, line(ax - 0.238 - (y - 0.30) * 0.42, 0.0050) * (y > 0.27) * (y < 0.355) * (ax < 0.268) * f, ICE, 1)
head = Head(fig, skin=SKIN, eyes=0x7CF2FF, brows=0x5A4C84, lip=0x9458B4, shadow=0x4A3E88, blush=0x8A6CB8, glow_eyes=1.0, liner=0x120C24, wide=0.95, jaw=0.94, chin=0.88, cheek=1.44, nose=0.86, bridge=0.80, lips=1.02, eye=1.02, tilt=0.034, open=0.60, wing=1.6, smile=0.25, brow_shape=(0.7, 1.1), marks=runes); p.add(head.part(tris=720))
def bare_(t):
    u, a = fig.limb_of("arm", 0, t.p); on = t.p[:, 0] > fig.shoulder[0][0] - 0.01; draw(t, line(a - 30 - 34 * np.sin(u * 13), 5.0) * (u > 0.06) * (u < 0.90) * on, ICE, 1); draw(t, step(6.5, 4.5, np.abs(((a + 20) % 60) - 30)) * (np.abs(((u * 13 + 0.2) % 1) - 0.5) < 0.09) * (u > 0.1) * (u < 0.86) * on, ICE, 1)
p.add(Part(fuse(fig.throat, both(fig.trunk, half(fig.at_chest(v(0, 0.945, 0)), fig.chest @ v(0, -1, 0))), both(fig.arm[0], fig.slice("arm", 0, -0.35, 1.02)), k=0.014), "skin", SKIN, 250, "bare", paint=bare_, fine=1.3))
# horns: up, back and forward again; the left one is broken and shod with light
def horn(k, pts, w, name, cap=None):
    q = [head.at(*c) for c in pts]; c = _curve(np.array(q, float), 40); long = np.linspace(0, 1, len(c))
    def ribs(t):
        from scipy.spatial import cKDTree
        u = long[cKDTree(c).query(t.p)[1]]; draw(t, step(0.30, 0.10, np.abs((u * 11) % 1 - 0.5)) * (u < 0.72) * 0.75, 0x0C0E1C); cap and draw(t, step(cap, cap + 0.01, u), ICE, 1)
    return Part(strand(q, np.array(w) * fig.size, np.array(w) * fig.size * 0.80, steps=22, tip=0.3), "bone", 0x4C4A68, 110, name, 0.0030, paint=ribs)
p.add(horn(-1, [(-0.215, 0.860, 0.14), (-0.400, 1.060, 0.10), (-0.600, 1.280, -0.10), (-0.620, 1.560, -0.22), (-0.440, 1.740, -0.10)], [0.092, 0.088, 0.072, 0.048, 0.008], "horn1"), horn(1, [(0.215, 0.860, 0.14), (0.400, 1.060, 0.10), (0.590, 1.260, -0.08), (0.625, 1.440, -0.18)], [0.092, 0.088, 0.074, 0.056], "horn0", 0.90))
# long hair, all blown to her left and back
H = [([(-0.10, 1.00, 0.24), (0.08, 1.08, 0.34), (0.28, 0.90, 0.36), (0.390, 0.52, 0.26), (0.43, 0.02, 0.16), (0.56, -0.44, 0.04)], [0.05, 0.090, 0.090, 0.085, 0.070, 0.006], [0.03, 0.045, 0.040, 0.035, 0.03, 0.006]), ([(-0.06, 1.00, 0.24), (-0.20, 1.00, 0.30), (-0.37, 0.76, 0.18), (-0.42, 0.44, -0.04), (-0.40, 0.10, -0.12)], [0.05, 0.075, 0.080, 0.070, 0.006], [0.03, 0.040, 0.035, 0.03, 0.006]), ([(-0.12, 0.98, 0.26), (0.02, 1.02, 0.40), (0.17, 0.90, 0.44), (0.275, 0.68, 0.40), (0.315, 0.40, 0.36)], [0.03, 0.050, 0.050, 0.040, 0.005], [0.02, 0.03, 0.028, 0.02, 0.005])]
H += [([(x * 0.4, 1.02, -0.04), (x, 0.96, -0.32), (x * 1.25 + 0.04, 0.50, -0.56), (x * 1.3 + 0.30, -0.04, -0.62), (x * 1.5 + 0.72, -0.50, -0.62 - y), (x * 1.8 + 1.32, -0.74 + x * 0.5, -0.62 - y)], [0.06, 0.125, 0.140, 0.135, 0.105, 0.008], [0.04, 0.06, 0.055, 0.05, 0.04, 0.008]) for x, y in ((-0.32, 0.0), (-0.12, 0.10), (0.10, 0.02), (0.31, 0.12))]
chin_y = float(fig.chin[1])
p.add(short(head, HAIR, top=0.075, front=0.06, side=0.04, back=0.06, wild=0.2, many=7, groove=0.018, nape=0.20, tris=560, locks=H, tips=0x7E9AE0, paint=lambda t: t.color.__setitem__(slice(None), np.maximum(t.color, (t.color * 0.35 + rgb(0x9A9ED0) * 0.66) * (0.60 + 0.40 * t.open[:, None]))), sway=lambda x, y, z: 0.42 * np.clip((chin_y + 0.02 - y) / 0.24, 0, 1) ** 1.4, phase=0.5))
# a suit of black with light in it, open at the left arm and shoulder
def veins(t):
    q = fig.chest_of(t.p); x, y, z = q.T; f = z > 0; draw(t, (line(np.abs(x) - 0.018 - np.abs(y - 0.80) * 0.45, 0.0024) * (y > 0.745) * (y < 0.865)) * f, ICE, 1); stripe(fig, ICE, "leg", 48, 3.2, 0.10, 0.46)(t)
open_ = move(plate(outline([(0.030, 1.10), (0.20, 1.10), (0.20, 0.90), (0.088, 0.915)]), 0.5), fig.at_chest(v(0, 0, 0)), fig.chest)
p.add(suit(fig, SUIT, "suit", low=0.80, arms=(0, 0.93), high=0.985, crease=0.0028, tris=460, neck=False, cutter=[open_], paint=veins))
p.add(plating(fig, [(-0.082, 0.955), (-0.030, 0.972), (0.034, 0.950), (0.084, 0.905), (0.076, 0.845), (0.020, 0.805), (-0.058, 0.822), (-0.090, 0.880)], PLATE, mirrored=False, loose=0.006, thick=0.012, tris=150, name="chest", trim=None, paint=lambda t: draw(t, line(fig.chest_of(t.p)[:, 1] - 0.895 + fig.chest_of(t.p)[:, 0] * 0.42, 0.0026), ICE, 1)), plating(fig, [(0, 0.960), (0.070, 0.950), (0.076, 0.870), (0.040, 0.790), (0, 0.775)], PLATE, front=False, loose=0.006, thick=0.010, tris=70, name="back"))
p.add(pauldron(fig, 1, PLATE, 1.28, layers=3, up=1.75, trim=ICE, tris=100), guard(fig, "arm", 1, 0.56, 0.93, PLATE, face=8, span=110, taper=(1, 0.7), point=(0.08, 0), loose=0.010, thick=0.010, ridge=0.016, trim=ICE), guard(fig, "arm", 0, 0.80, 0.95, PLATE, face=10, span=170, taper=(1, 1), loose=0.006, thick=0.008))
p.add(belt(fig, 0x141828, y=0.714, wide=0.018, tris=120, over=0.010, tilt=(0.012, 0)))
for i in (0, 1): p.add(combat(fig, i, 0x171B2C, t=0.72, tris=240, plate=PLATE if i == 0 else None, accent=ICE if i == 0 else None), guard(fig, "leg", i, 0.08, 0.40, PLATE, face=42, span=64, taper=(0.9, 0.5), point=(0, 0.06), loose=0.009, thick=0.010, ridge=0.014, trim=ICE if i == 0 else None), guard(fig, "leg", i, 0.43, 0.57, EDGE if i == 0 else PLATE, span=62, loose=0.012, ridge=0.020))
# the scarf of energy: heavy around the neck, two bands on the wind
p.add(cowl(fig, 0x24407E, "silk", high=0.030, thick=0.021, tris=200, paint=lambda t: draw(t, step(0.45, 0.80, noise(t.p * 26, 4)) * 0.6, VIOLET)))
def band(pts, wide, phase, name):
    s = scarf(pts, wide=wide, color=0x2A4896, mat="silk", tris=170, name=name, sway=0.85, phase=phase, twist=0.10)
    def lit(t): a, b = s.field.uv(t.p).T; draw(t, step(0.50, 1.05, b + 0.12 * np.sin(a * 21)) * 0.9, VIOLET); draw(t, step(0.055, 0.040, np.minimum(a, 1 - a)), ICE, 1); draw(t, step(0.955, 0.965, b), ICE, 1)
    s.paint = lit; return s
n0 = fig.at_chest(v(0.035, 0.985, -0.070)); p.add(band([n0, n0 + v(0.110, 0.030, -0.110), n0 + v(0.230, -0.020, -0.170), n0 + v(0.340, 0.050, -0.190), n0 + v(0.470, 0.020, -0.230)], 0.034, 0.1, "scarf1"), band([n0 + v(-0.01, -0.01, 0), n0 + v(0.080, -0.060, -0.120), n0 + v(0.200, -0.130, -0.170), n0 + v(0.300, -0.110, -0.210), n0 + v(0.400, -0.180, -0.230)], 0.028, 0.6, "scarf2"))

# ---------------------------------------------------------------- the lance: a long curve, a blade like a claw
h, g = fig.hand(0, (0.15, 0.10, 1), (-1, 0, 0.15), "fist", 1.08); p.add(Part(h, "skin", SKIN, 160, "hand0", 0.0028, fine=1.2, line=0.6)); up = unit(np.array([0.30, 0.94, 0.10])); P_ = floating(g.at, up, (-0.90, 0.28, 0.25)); lin = undo(P_, 1.0)
shaft = strand([(0, -0.330, 0.030), (0, -0.12, 0.006), (0, 0.05, 0.0), (0, 0.22, 0.012), (0, 0.330, 0.034)], 0.0095, steps=22)
edge_ = [(0.018, 0.300), (0.052, 0.318), (0.078, 0.390), (0.082, 0.470), (0.058, 0.560), (0.000, 0.640), (-0.070, 0.680), (-0.020, 0.600), (0.012, 0.510), (0.018, 0.430), (0.002, 0.360)]; tail_ = [(0.012, -0.300), (0.052, -0.312), (0.040, -0.400), (-0.010, -0.470), (0.012, -0.390)]; hook = [(0.030, 0.330), (0.052, 0.300), (0.110, 0.290), (0.128, 0.320), (0.084, 0.330), (0.060, 0.360)]; flat_ = outline(edge_)
def honed(t): x, y, z = lin(t.p).T; e = flat_(z.astype(np.float32), y.astype(np.float32)); draw(t, step(-0.0060, -0.0045, e) * (z > 0.026 - np.maximum(y - 0.52, 0) * 0.86) * (y > 0.33), ICE, 1); draw(t, line(e + 0.014, 0.0014) * (y > 0.33), 0x0E1222); draw(t, step(0.004, 0.003, np.abs(y - 0.40)) * step(0.02, 0.018, np.abs(z - 0.05)), ICE, 1)
p.add(Part(P_(shaft), "metal", 0x3A4260, 90, "lance", 0.0032, paint=lambda t: draw(t, line(((lin(t.p)[:, 1]) / 0.052) % 1 - 0.5, 0.05) * (np.abs(lin(t.p)[:, 1]) > 0.06), ICE, 1)), Part(P_(fuse(slab(edge_, 0.014, 0.003), slab(tail_, 0.014, 0.003), slab(hook, 0.018, 0.002), k=0.001)), "metal", 0x5C678A, 220, "lance-blade", 0.0028, paint=honed))
h, r = fig.hand(1, (-0.25, -0.15, 1), (0.35, -1, 0), "fist", 1.08); p.add(Part(h, "leather", 0x141828, 160, "hand1", 0.0028, line=0.7))

# ---------------------------------------------------------------- the beast
trunk = strand([(0, 0.500, -0.330), (0, 0.522, -0.230), (0, 0.540, -0.080), (0, 0.528, 0.080), (0, 0.532, 0.200), (0, 0.560, 0.290)], [0.050, 0.082, 0.070, 0.090, 0.092, 0.062], [0.060, 0.098, 0.080, 0.112, 0.120, 0.085], out=[(0, 1, 0)] * 6, steps=20, tip=0.6)
neck = strand([(0, 0.560, 0.240), (0, 0.660, 0.345), (0, 0.770, 0.420), (0, 0.830, 0.480)], [0.078, 0.058, 0.046, 0.044], [0.115, 0.086, 0.066, 0.056], out=[(0, 0.5, -1)] * 4, steps=12, tip=0.6); hull = fuse(trunk, neck, k=0.03)
"""Hip, knee, hock, foot of each leg on its left side at x > 0, and how far the right one is behind it."""
LEGS = [(1, [(0.070, 0.515, 0.215), (0.105, 0.400, 0.330), (0.100, 0.245, 0.300), (0.100, 0.200, 0.360)]), (-1, [(0.070, 0.515, 0.215), (0.105, 0.340, 0.265), (0.100, 0.165, 0.215), (0.100, 0.040, 0.255)]), (1, [(0.066, 0.520, 0.000), (0.120, 0.335, 0.045), (0.120, 0.165, -0.035), (0.120, 0.040, 0.005)]), (-1, [(0.066, 0.520, 0.000), (0.120, 0.335, 0.080), (0.120, 0.170, 0.030), (0.120, 0.040, 0.075)]), (1, [(0.066, 0.505, -0.235), (0.115, 0.330, -0.165), (0.110, 0.190, -0.310), (0.110, 0.040, -0.275)]), (-1, [(0.066, 0.505, -0.235), (0.115, 0.330, -0.225), (0.110, 0.205, -0.390), (0.110, 0.040, -0.375)])]
legs, claws, greaves = [], [], []; CLAW = [(-0.034, 0.034), (-0.012, 0.062), (0.026, 0.052), (0.060, 0.026), (0.098, 0.000), (0.040, -0.006), (0.030, 0.006), (-0.020, 0.000), (-0.046, 0.012)]
for k, q in LEGS:
    a, b, c, d = [v(k * x, y, z) for x, y, z in q]; lifted = q[3][1] > 0.1; rear = q[0][2] < -0.1; legs.append(strand([a, a + (b - a) * 0.5 + v(0, 0, 0.014 if not rear else 0.020), b, c, d], [0.046, 0.044, 0.026, 0.018, 0.017], [0.080 if rear or not lifted else 0.070, 0.062, 0.034, 0.023, 0.020], out=[(0, 0, 1)] * 5, steps=16)); m = turn(48 if lifted else 0, 0, 0)
    claws.append(move(fuse(*[move(slab(CLAW, 0.019, 0.003), (o * 0.019, 0, -abs(o) * 0.014), turn(0, o * 15, 0)) for o in (-1, 0, 1)], k=0.002), d + (v(0, -0.020, 0.006) if lifted else v(0, -0.036, 0)), m)); n = b - c
    if k == 1: greaves.append(move(plate(outline([(-0.020, -0.075), (0.020, -0.075), (0.034, 0.010), (0.022, 0.074), (0.0, 0.100), (-0.022, 0.074), (-0.034, 0.010)]), 0.016, 0.004), (b + c) / 2 + v(k * 0.010, 0.020, 0.022), frame(n, v(k * 0.55, 0, 1))))
def skin_(t):
    x, y, z = inv(t.p).T; ax = np.abs(x); s = ax > 0.035
    for n in range(4): draw(t, line(z - 0.20 + n * 0.055 + (y - 0.50) * 0.75 + 0.012 * np.sin(y * 60), 0.0030) * (y > 0.435 + n * 0.008) * (y < 0.575 - n * 0.012) * s, ICE, 1)
    draw(t, step(0.50, 0.44, y - np.abs(z) * 0.06) * 0.35, 0x10121F)
p.add(Part(M(fuse(hull, *legs, k=0.020)), "leather", HIDE, 820, "beast", 0.0046, paint=skin_), Part(M(fuse(*claws)), "bone", 0x6A6E90, 330, "claws", 0.0036, paint=lambda t: draw(t, step(0.030, 0.012, inv(t.p)[:, 1]) * 0.6, 0x9AA0BC)))
p.add(Part(M(fuse(*greaves)), "suit", EDGE, 120, "greaves", 0.0036, paint=lambda t: None))
def on_side(points, by, thick, front=0.030):
    """A plate that lies on both flanks: an outline of (z, y) laid on the hull."""
    fl_ = outline(points); return Field(lambda q: (np.maximum(np.maximum(hull(q) - by - thick, by - hull(q)), np.maximum(fl_(q[:, 2], q[:, 1]), front - (q[:, 0] if front > 0 else np.abs(q[:, 0])))) * 0.9).astype(np.float32), hull.low - 0.05, hull.high + 0.05), fl_
def armored(points, color, tris, name, by=0.006, thick=0.012, trim=None, front=0.030):
    f, fl_ = on_side(points, by, thick, front)
    def shown(t): x, y, z = inv(t.p).T; e = fl_(z.astype(np.float32), y.astype(np.float32)); draw(t, step(-0.0045, -0.002, e) * 0.8, 0xA0AAC8); trim and draw(t, line(e + 0.012, 0.0020), ICE, 1)
    return Part(M(f), "suit", color, tris, name, 0.0040, paint=shown, stroke=1.2)
p.add(armored([(0.150, 0.640), (0.250, 0.660), (0.318, 0.600), (0.300, 0.500), (0.235, 0.440), (0.175, 0.500)], EDGE, 100, "shoulder-plates", trim=True), armored([(-0.130, 0.640), (-0.300, 0.620), (-0.352, 0.540), (-0.300, 0.455), (-0.215, 0.440), (-0.165, 0.520)], PLATE, 100, "rump-plates", trim=True), armored([(0.120, 0.700), (0.120, 0.560), (0.030, 0.470), (-0.070, 0.500), (-0.110, 0.700)], 0x161A30, 110, "saddle", by=0.006, thick=0.016, front=-1))
p.add(Part(M(fuse(*[slab([(z - 0.030, y - 0.020), (z + 0.030, y - 0.015), (z + 0.004, y + 0.045), (z - 0.048, y + s), (z - 0.036, y + 0.030)], 0.020, 0.004) for z, y, s in ((-0.170, 0.630, 0.100), (-0.245, 0.612, 0.085), (-0.312, 0.570, 0.066))])), "suit", PLATE, 90, "spine", 0.0036, paint=lambda t: draw(t, step(0.665, 0.700, inv(t.p)[:, 1]) * 0.8, EDGE)))
# its head: a long armored skull, four eyes, a jaw that opens, two swept horns
at0 = v(0, 0.880, 0.440); hm = turn(40, 0, 0) ; K = 1.16; hd = lambda f: M(move(f, at0, hm, K)); hin = lambda t: ((inv(t.p) - at0) @ hm) / K
taper = lambda f, w0, w1: both(both(f, half((w0, 0, 0.02), (1, 0, (w0 - w1) / 0.22))), half((-w0, 0, 0.02), (-1, 0, (w0 - w1) / 0.22)))
top_ = taper(slab([(-0.070, -0.010), (-0.050, 0.046), (0.010, 0.066), (0.090, 0.048), (0.170, 0.030), (0.232, 0.012), (0.252, -0.022), (0.236, -0.040), (0.120, -0.026), (0.020, -0.040), (-0.040, -0.044)], 0.150, 0.004), 0.062, 0.024); top_ = both(both(top_, half((0.034, 0.050, 0), (1, 1.1, 0))), half((-0.034, 0.050, 0), (-1, 1.1, 0)))
jaw = taper(move(slab([(-0.040, -0.030), (0.020, -0.044), (0.120, -0.048), (0.206, -0.052), (0.222, -0.040), (0.226, -0.066), (0.190, -0.082), (0.080, -0.082), (0.000, -0.078)], 0.120, 0.003), (0, 0.004, -0.004), turn(9, 0, 0)), 0.050, 0.018)
fangs = fuse(*[move(plate(outline([(-0.008, 0.004), (0.008, 0.004), (0.001, -l)]), 0.008, 0.001), (k * w, -0.030, z), turn(0, 90, 0)) for k in (1, -1) for z, w, l in ((0.222, 0.020, 0.042), (0.180, 0.028, 0.026))])
swept_ = fuse(*[strand([(k * 0.040, 0.044, 0.010), (k * 0.074, 0.090, -0.060), (k * 0.088, 0.100, -0.150), (k * 0.070, 0.150, -0.235)], [0.020, 0.018, 0.013, 0.003], [0.013, 0.012, 0.009, 0.003], steps=12) for k in (1, -1)])
def stare(t):
    x, y, z = hin(t).T; ax = np.abs(x)
    for z0, y0, w in ((0.060, 0.022, 0.030), (0.118, 0.008, 0.020)): draw(t, step(0.0105, 0.0080, np.abs(y - y0 + (z - z0) * 0.55)) * (np.abs(z - z0) < w) * (ax > 0.018), 0x9CF4FF, 1)
    draw(t, line(ax - 0.012 - np.maximum(0.05 - z, 0) * 0.3, 0.0022) * (y > 0.02) * (z > -0.03) * (z < 0.19), ICE, 1); draw(t, step(0.008, 0.005, np.hypot(z - 0.226, y + 0.004)) * (ax > 0.008), 0x05060C); draw(t, line(z - 0.030 - y * 0.4, 0.0020) + line(z - 0.140 - y * 0.5, 0.0020), 0x0C0E1A)
p.add(Part(hd(top_), "suit", 0x8C98BE, 190, "skull", 0.0034, fine=1.3, paint=stare), Part(hd(jaw), "suit", 0x20243C, 90, "jaw", 0.0034, paint=lambda t: draw(t, (hin(t)[:, 1] > -0.052) * (np.abs(hin(t)[:, 0]) < 0.02), BLUE, 0.8)), Part(hd(fangs), "bone", 0x9A9CB4, 60, "fangs", 0.0024, line=0.5), Part(hd(swept_), "bone", 0x5C6088, 120, "beast-horns", 0.0032))
# the mane: a piece of the night sky, blown back over its left side
def sky(curves, tris, name, phase, start):
    w = [([L(*c) for c in pts], np.array(wide), np.array(thick)) for pts, wide, thick in curves]; mid = L(0, 0.55, 0.20); made = [(np.array(q), a * 1.3, b * 0.6, np.array([L(o, 0.35, -0.2) for _ in q])) for (q, a, b), o in zip(w, [1 if c[0][-1][0] > 0 else -1 for c in curves])]; lines = [_curve(q, 36) for q, *_ in made]; g_ = Locks(lines); g_.tips, g_.glow_tips = None, 0; o_ = L(*start)
    def stars(t):
        from scipy.spatial import cKDTree
        u = g_.along[cKDTree(g_.at).query(t.p)[1]]; t.color[:] = mix(t.color, rgb(BLUE) * (0.55 + 0.6 * t.light[:, None]), step(0.25, 0.70, u) * 0.75); t.color[:] = mix(t.color, rgb(VIOLET), step(0.40, 0.75, noise(t.p * 22, 3)) * 0.55); draw(t, step(0.80, 0.84, noise(t.p * 115, 8)) * (u < 0.86), 0xB8F4FF, 1); draw(t, step(0.80, 0.93, u), ICE, 0.95)
    return Part(bundle(made, 0.006), "hair", 0x1C2252, tris, name, 0.0040, guide=g_, paint=stars, sway=lambda x, y, z: 0.60 * np.clip(np.linalg.norm(np.stack([x, y, z], -1) - o_, axis=-1) / 0.42, 0, 1) ** 1.3, phase=phase)
MW, MT = [0.034, 0.052, 0.046, 0.004], [0.022, 0.028, 0.022, 0.004]
mane = [([(0, 0.905, 0.440), (0.020, 0.975, 0.360), (0.070, 0.990, 0.250), (0.120, 1.090, 0.150)], [0.036, 0.058, 0.052, 0.004], MT), ([(0, 0.870, 0.410), (0.040, 0.900, 0.340), (0.090, 0.870, 0.275), (0.140, 0.900, 0.210)], [0.028, 0.042, 0.036, 0.004], MT), ([(0, 0.815, 0.375), (0.056, 0.830, 0.300), (0.130, 0.790, 0.215), (0.235, 0.840, 0.110)], [0.034, 0.060, 0.056, 0.004], MT), ([(0, 0.755, 0.335), (0.050, 0.745, 0.275), (0.105, 0.690, 0.240), (0.165, 0.665, 0.205)], [0.030, 0.046, 0.040, 0.004], MT), ([(0, 0.885, 0.430), (-0.040, 0.930, 0.350), (-0.080, 0.910, 0.260), (-0.130, 0.970, 0.185)], MW, MT), ([(0, 0.800, 0.365), (-0.050, 0.810, 0.300), (-0.105, 0.765, 0.250), (-0.170, 0.785, 0.200)], MW, MT)]
tail2 = [([(0, 0.540, -0.340), (0.01 + o * 0.4, 0.600, -0.440), (0.03 + o, 0.570 + o * 0.6, -0.520), (0.05 + o * 1.8, 0.680 + o, -0.600)], [0.030, 0.050, 0.046, 0.004], MT) for o in (-0.045, 0.005, 0.055)]
p.add(sky(mane, 460, "mane", 0.2, (0, 0.82, 0.40)), sky(tail2, 200, "tail", 0.7, (0, 0.54, -0.34)))
# reins of light from her fist to its jaw
bit = [np.asarray((hd(ball((k * 0.040, -0.040, 0.090), 0.001)).low + hd(ball((k * 0.040, -0.040, 0.090), 0.001)).high) / 2, float) for k in (1, -1)]; hand_ = np.asarray(r.at, float)
p.add(Part(fuse(*[strand([hand_, (hand_ + b_) / 2 + v(0, -0.035, 0) + L(k * 0.045, 0, 0), b_], 0.0042, steps=16) for b_, k in zip(bit[:1], (1,))]), "neon", ICE, 60, "reins", 0.0024, glow=0.9, line=0.4))
# 6000 points for two bodies: most go to her face, the least to what the beast hides
FEW = {"beast": 620, "head": 700, "hair": 440, "suit": 300, "mane": 380, "claws": 240, "bare": 200, "lance-blade": 110, "cowl": 120, "tail": 130, "skull": 160, "scarf": 110, "hand": 110, "chest": 100, "belt": 60, "greaves": 80, "beast-horns": 90, "horn": 80, "saddle": 60, "pauldron": 60, "shoulder-plates": 70, "rump-plates": 70, "guard-arm1": 70, "guard-arm0": 40, "guard-leg0": 60, "guard-leg1": 40, "lance": 50, "spine": 60, "jaw": 60, "shin0": 50, "back": 40, "fangs": 40, "reins": 40, "boot0": 100, "boot1": 60, "boot0-sole": 60, "boot1-sole": 40}
for q in p.parts: q.tris = FEW[max((k for k in FEW if q.name.startswith(k)), key=len)]
