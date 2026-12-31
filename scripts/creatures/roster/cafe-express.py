"""Black Market Express: an armored engine as low as a shark, one eye of a reactor under a steel brow, two stacks that burn, and a sealed wagon with a gun on top. Nobody asks what's in it. It rides on light, out of a bend."""
from people import *

HOT, AMBER, WHITE, IRON, MAROON, STEEL, DARK, VIOLET = 0xFF6A1E, 0xFFB23E, 0xFFF0C8, 0x3A3644, 0x6E2430, 0x6A6474, 0x18151F, 0x322A48
PERSON = p = Person(rim="cafe", side=-1); HEIGHT = 1.22; SHOT = 0.0; TURN = 0.20; STATURE = 1.12
R = 1.15
def W(x, y, s): a = s / R; return v(-R + 0.07 + (R + x) * np.cos(a), y, (R + x) * np.sin(-a) + 0.40)
def car(s): a = s / R; return frame(v(0, 1, 0), v(np.sin(a), 0, np.cos(a)))
def put(f, s): return move(f, W(0, 0, s), car(s))
def back(s): m, o = car(s), W(0, 0, s); return lambda t: (t.p - o) @ m
s0, s1 = 0.14, 0.86; in0, in1 = back(s0), back(s1); both_ = (1, -1)
def worn(t, q, seed=3, much=0.55): draw(t, step(0.58, 0.66, noise(q * [22, 40, 9], seed)) * step(0.42, 0.6, noise(q * 80, seed + 2)) * much, DARK)
seams = lambda t, a, gap, wide=0.0045: draw(t, line(((a / gap) % 1) - 0.5, wide / gap), 0x0C0A12)

# the engine: a long eight-sided hood, thick cheeks of armor, a brow over the eye
hood_ = hull([(x, y, z) for z, k in ((-0.24, 1.0), (0.17, 1.0)) for x, y in ((0.060 * k, 0.600), (0.128 * k, 0.555), (0.150 * k, 0.430), (0.120 * k, 0.290))] + [(0.050, 0.560, 0.270), (0.100, 0.520, 0.270), (0.112, 0.420, 0.270), (0.085, 0.310, 0.270)], True)
def iron(t): q = in0(t); worn(t, q); seams(t, q[:, 2], 0.098); draw(t, line(np.abs(q[:, 0]) - 0.030, 0.0040) * (q[:, 1] > 0.57) * (q[:, 2] < 0.16), AMBER, 1)
p.add(Part(put(hood_, s0), "metal", IRON, 210, "hood", 0.0046, paint=iron))
cheeks = [hull([(k * x, y, z) for x, y, z in ((0.130, 0.530, 0.120), (0.120, 0.520, -0.200), (0.178, 0.470, 0.140), (0.176, 0.460, -0.200), (0.182, 0.330, 0.250), (0.182, 0.300, -0.200), (0.140, 0.270, 0.270), (0.140, 0.270, -0.200), (0.120, 0.440, 0.260))]) for k in both_]
def skin(t):
    q = in0(t); x, y, z = q.T; worn(t, q, 7, 0.45); draw(t, line(y - 0.455 + (z < 0.02) * 0.0, 0.0045) * (z < 0.13), AMBER, 1); draw(t, line(z + y * 0.55 - 0.20, 0.0050) + line(z + y * 0.55 - 0.06, 0.0050), 0x0C0A12)
    draw(t, (np.abs((((z + y) / 0.040) % 1) - 0.5) < 0.24) * (z > -0.185) * (z < -0.03) * (y > 0.300) * (y < 0.345), 0xC88A3A)
p.add(Part(put(fuse(*cheeks), s0), "suit", MAROON, 200, "cheeks", 0.0044, paint=skin, fine=1.3))
def core(t): q = in0(t); r = np.hypot(q[:, 0], q[:, 1] - 0.430); a = np.arctan2(q[:, 0], q[:, 1] - 0.430); c = mix(np.tile(rgb(0xFFFFFF), (len(r), 1)), rgb(AMBER), step(0.018, 0.040, r)); c = mix(c, rgb(HOT), step(0.040, 0.066, r)); t.color[:] = mix(c, rgb(0x7A1E0C), (np.abs(((a / 6.2832 * 7 + r * 10) % 1) - 0.5) < 0.14) * (r > 0.030)); t.glow[:] = 1
p.add(Part(put(rod((0, 0.430, 0.24), (0, 0.430, 0.290), 0.078), s0), "neon", HOT, 110, "eye", 0.0036, glow=1, paint=core, fine=1.6), Part(put(fuse(cut(rod((0, 0.430, 0.24), (0, 0.430, 0.315), 0.102), rod((0, 0.430, 0.20), (0, 0.430, 0.40), 0.076)), k=0), s0), "metal", STEEL, 170, "rim", 0.0036, paint=lambda t: seams(t, np.arctan2(in0(t)[:, 0], in0(t)[:, 1] - 0.430), 0.5236, 0.05)))
p.add(Part(put(fuse(hull([(0.0, 0.500, 0.390), (0.060, 0.505, 0.365), (0.150, 0.560, 0.200), (0.150, 0.520, 0.250), (0.060, 0.625, 0.140), (0.100, 0.610, 0.060), (0.0, 0.590, 0.300), (0.050, 0.480, 0.330)], True), k=0), s0), "suit", DARK, 80, "brow", 0.0040, paint=lambda t: (worn(t, in0(t), 5, 0.2), draw(t, line(in0(t)[:, 1] - 0.505 - 0.40 * (np.abs(in0(t)[:, 0])), 0.0050) * (in0(t)[:, 2] > 0.2), AMBER, 1))))
for k in both_: p.add(Part(put(hull([(k * x, y, z) for x, y, z in ((0.122, 0.505, 0.262), (0.166, 0.525, 0.235), (0.122, 0.485, 0.278), (0.164, 0.500, 0.245), (0.14, 0.50, 0.20))]), s0), "neon", WHITE, 26, f"lamp{k}", 0.0030, glow=1))
# the plow: a jaw of blades
blades = [hull([(k * x, y, z) for x, y, z in ((x0, 0.330, 0.300 - x0 * 0.4), (x0 + 0.034, 0.330, 0.290 - x0 * 0.45), (x0, 0.120, 0.455 - x0 * 0.95), (x0 + 0.036, 0.135, 0.425 - x0 * 0.98), (x0 + 0.018, 0.240, 0.410 - x0 * 0.80), (x0 + 0.017, 0.150, 0.330 - x0 * 0.80))]) for k in both_ for x0 in (0.003, 0.050, 0.097, 0.144)]
p.add(Part(put(fuse(*blades, hull([(0.185, 0.345, 0.200), (0.180, 0.290, 0.250), (0.0, 0.350, 0.300), (0.0, 0.290, 0.350), (0.180, 0.290, 0.150), (0.0, 0.330, 0.200)], True)), s0), "metal", STEEL, 330, "plow", 0.0040, paint=lambda t: (worn(t, in0(t), 9, 0.4), draw(t, step(0.150, 0.142, in0(t)[:, 1]), HOT, 1))))
# two stacks, swept back, on fire
def fire(t): y, z = in0(t)[:, 1], in0(t)[:, 2]; u = np.clip((0.10 - z) / 0.42 + (noise(t.p * 26, 3) - 0.5) * 0.3, 0, 1); c = mix(np.tile(rgb(WHITE), (len(u), 1)), rgb(AMBER), step(0.05, 0.25, u)); c = mix(c, rgb(HOT), step(0.30, 0.60, u)); t.color[:] = mix(c, rgb(0xA01C28), step(0.70, 1.0, u)); t.glow[:] = 0.95
stacks = [beam((k * 0.074, 0.560, 0.080), (k * 0.108, 0.755, -0.010), (0.034, 0.038), (0.046, 0.052)) for k in both_]
p.add(Part(put(cut(fuse(*stacks), *[beam((k * 0.100, 0.715, 0.008), (k * 0.112, 0.800, -0.030), (0.032, 0.036), (0.036, 0.040)) for k in both_]), s0), "metal", IRON, 150, "stacks", 0.0040, paint=lambda t: (draw(t, line(in0(t)[:, 1] - 0.690, 0.007), HOT, 1), seams(t, in0(t)[:, 1], 0.055))))
flames = [strand([(k * 0.104, 0.725, 0.004), (k * (0.112 + 0.010 * n), 0.800 + 0.020 * n, -0.050), (k * (0.120 + 0.022 * n), 0.830 + 0.040 * n, -0.150 - 0.03 * n), (k * (0.128 + 0.03 * n), 0.850 + 0.055 * n, -0.290 - 0.05 * n)], [0.026, 0.038, 0.024, 0.002], [0.024, 0.030, 0.018, 0.002], steps=12) for k in both_ for n in (0, 1)]
p.add(Part(put(fuse(*flames, k=0.012), s0), "neon", AMBER, 260, "flames", 0.0040, glow=0.95, paint=fire, ink=0, hidden=False, phase=0.2, sway=lambda x, y, z: 0.35 * np.clip((y - 0.74) / 0.12, 0, 1)))
pipes = [strand([(k * 0.135, 0.505, 0.170), (k * 0.190, 0.515, 0.090), (k * 0.190, 0.505, -0.120), (k * 0.160, 0.520, -0.240)], [0.0125] * 4, steps=12) for k in both_]; p.add(Part(put(fuse(*pipes), s0), "gold", 0xA8683A, 110, "pipes", 0.0040))
# the cab: raked, with slits
cab = hull([(0.105, 0.690, -0.270), (0.128, 0.670, -0.450), (0.165, 0.540, -0.200), (0.175, 0.540, -0.460), (0.182, 0.300, -0.200), (0.182, 0.300, -0.460), (0.120, 0.600, -0.190)], True)
def slit(t): q = in0(t); x, y, z = q.T; worn(t, q, 12, 0.4); draw(t, (np.abs(y - 0.590) < 0.022) * ((np.abs(x) < 0.085) + (np.abs(z + 0.33) < 0.075) > 0) * (z > -0.45), 0xFFD080, 1); draw(t, line(np.abs(y - 0.590) - 0.028, 0.004) * (z > -0.45), 0x0C0A12); draw(t, line(y - 0.455, 0.0045), AMBER, 1); seams(t, z, 0.13)
p.add(Part(put(cab, s0), "suit", MAROON, 150, "cab", 0.0044, paint=slit, fine=1.4), Part(put(hull([(0.135, 0.690, -0.170), (0.150, 0.680, -0.480), (0.060, 0.718, -0.200), (0.070, 0.722, -0.470), (0.130, 0.672, -0.180), (0.146, 0.664, -0.476)], True), s0), "metal", DARK, 60, "roof", 0.0040))

# the wagon: a vault on rails
vault = hull([(x, y, z) for z, k in ((-0.255, 0.90), (-0.225, 1), (0.225, 1), (0.255, 0.90)) for x, y in ((0.115 * k, 0.610), (0.172 * k, 0.550), (0.178 * k, 0.330), (0.150 * k, 0.270))], True)
def lock(t):
    q = in1(t); x, y, z = q.T; side = np.abs(x) > 0.150; worn(t, q, 21, 0.4); draw(t, (np.abs(np.abs(z) - 0.115) < 0.0045) + (np.abs(np.abs(z) - 0.232) < 0.004), 0x0C0A12); draw(t, line(y - 0.565, 0.0045), AMBER, 1)
    draw(t, step(0.45, 0.55, skull_on(z / 1.0, y - 0.440, 0.058)) * side, 0xE8DCC8, 0.35); draw(t, line(np.hypot(z, y - 0.435) - 0.098, 0.0045) * side, HOT, 1); draw(t, (np.abs(((z + y) / 0.040 % 1) - 0.5) < 0.25) * (y < 0.335) * (y > 0.290) * side, 0xC88A3A); draw(t, (np.abs(np.abs(z) - 0.172) < 0.028) * (np.abs(((y - 0.38) / 0.034 % 1) - 0.5) < 0.24) * (y > 0.38) * (y < 0.516) * side, HOT, 0.9)
p.add(Part(put(vault, s1), "suit", VIOLET, 230, "vault", 0.0046, paint=lock, fine=1.4)); p.add(Part(put(fuse(*[hull([(x, y, z0 + d) for d in (-0.018, 0.018) for x, y in ((0.125, 0.630), (0.192, 0.560), (0.196, 0.300), (0.150, 0.255))], True) for z0 in (-0.115, 0.115)]), s1), "metal", STEEL, 150, "ribs", 0.0044, paint=lambda t: seams(t, in1(t)[:, 1], 0.075)))
p.add(Part(put(fuse(hull([(0.075, 0.600, 0.090), (0.085, 0.600, -0.090), (0.050, 0.690, 0.050), (0.060, 0.690, -0.080), (0.085, 0.640, 0.070), (0.090, 0.640, -0.080)], True)), s1), "metal", IRON, 80, "turret", 0.0040, paint=lambda t: draw(t, line(in1(t)[:, 1] - 0.630, 0.005), HOT, 1)))
p.add(Part(put(fuse(*[beam((k * 0.034, 0.655, 0.04), (k * 0.034, 0.735, 0.270), (0.017, 0.019), (0.014, 0.016)) for k in both_], *[beam((k * 0.034, 0.722, 0.232), (k * 0.034, 0.742, 0.290), (0.022, 0.024), (0.022, 0.024)) for k in both_]), s1), "metal", STEEL, 110, "guns", 0.0036, paint=lambda t: draw(t, step(0.284, 0.288, in1(t)[:, 2]), HOT, 1)))
p.add(Part(strand([W(0, 0.320, 0.56), W(0, 0.320, 0.66)], [0.030, 0.030], steps=4), "metal", IRON, 40, "coupling"))
# what carries it: blocks of iron with light under them
for s, zs, inv in ((s0, (0.11, -0.10, -0.34), in0), (s1, (0.15, -0.15), in1)):
    p.add(Part(put(fuse(*[hull([(k * x, y, z + d) for d, w in ((-0.085, 0), (0.085, 0)) for x, y in ((0.070, 0.290), (0.168, 0.300), (0.176, 0.230), (0.150, 0.185), (0.080, 0.185))]) for k in both_ for z in zs]), s), "metal", DARK, 60 * len(zs), f"skids{s}", 0.0044), Part(put(fuse(*[box((k * 0.120, 0.176, z), (0.070, 0.018, 0.140), 0.004) for k in both_ for z in zs]), s), "neon", AMBER, 30 * len(zs), f"field{s}", 0.0040, glow=1, hidden=False))
rail = [strand([W(k * 0.120, 0.098, s) for s in np.linspace(-0.36, 1.28, 13)], [0.020] * 13, [0.024] * 13, out=[(0, 1, 0)] * 13, steps=30) for k in both_]
p.add(Part(fuse(*rail), "metal", STEEL, 220, "rail", paint=lambda t: draw(t, step(0.108, 0.114, t.p[:, 1]), AMBER, 1)), Part(fuse(*[strand([W(-0.190, 0.060, s), W(0.190, 0.060, s)], [0.034, 0.034], [0.018, 0.018], out=[(0, 1, 0)] * 2, steps=3, tip=0.2) for s in np.linspace(-0.30, 1.22, 9)]), "suit", DARK, 200, "ties"))
