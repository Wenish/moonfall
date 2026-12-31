"""Jade Mercer, hunter of what lives in the dark woods: a shoulder of alien shell, claws on her harness, a long knife, a carbine on her back and the night lizard that hunts with her."""
from people import *

ACID, AMBER, SHELL, TOP, PANTS, HIDE = 0xA8FF3E, 0xFFB43A, 0x62602E, 0x1F4A32, 0x5E5232, 0x3E3022
fig = Figure("f", muscle=1.22, hips=(-0.020, -0.030, 0), hip=(6, 14), sway=-7, turn=-20, lean=7, look=(5, 18, -5), bust=0.90, shoulders=1.06, hands=((0.270, 0.640, 0.130), (-0.240, 0.790, 0.215)), elbows=((1, -0.1, -0.7), (-1, -0.5, -0.4)), feet=((0.135, 0.110), (-0.130, -0.085)), toes=(18, -38), knees=((0.25, 0, 1), (-0.45, 0, 1)))
PERSON = p = Person(fig, rim="mosshara", side=1)
head = Head(fig, skin=0xB87A50, eyes=0xC8E24A, brows=0x2E1C12, lip=0x94503E, glow_eyes=0.15, wide=0.98, jaw=1.10, chin=1.04, cheek=1.35, nose=1.10, bridge=1.05, lips=1.05, eye=0.95, tilt=0.026, open=0.62, brow_shape=(0.25, 0.8), freckles=0.35, marks=lambda t, q: (draw(t, step(0.055, 0.045, np.abs(q[:, 1] - 0.452 - np.abs(q[:, 0]) * 0.10)) * (np.abs(q[:, 0]) > 0.225) * (q[:, 2] > 0) + step(0.030, 0.022, np.abs(np.abs(q[:, 0]) - 0.235)) * (q[:, 1] < 0.45) * (q[:, 1] > 0.34) * (q[:, 2] > 0), 0x2C4A2C), draw(t, sum(line(q[:, 0] - 0.10 - n * 0.050 + (q[:, 1] - 0.45) * 0.30, 0.0060) for n in range(3)) * (q[:, 1] > 0.24 + 0.03 * np.abs(q[:, 0] - 0.15) * 10) * (q[:, 1] < 0.400) * (q[:, 2] > 0), 0xE4AE88))); p.add(head.part(tris=860))
p.add(short(head, 0x3A2A22, top=0.085, front=0.07, side=0.025, back=0.06, wild=0.25, many=9, groove=0.022, nape=0.22, tris=690, tips=0x6E9A34, locks=braid([(0.02, 0.62, -0.52), (-0.22, 0.30, -0.56), (-0.44, -0.10, -0.36), (-0.46, -0.50, 0.10), (-0.38, -1.05, 0.34), (-0.36, -1.60, 0.40)], wide=0.105) + fringe("left", low=0.42, wide=0.95)[:1] + fringe("left", low=0.60, wide=0.9)[2:]))
def scars(t): u, a = fig.limb_of("arm", 1, t.p); draw(t, sum(line(u - 0.24 - n * 0.035 + (a - 40) * 0.0008, 0.0045) for n in range(3)) * (np.abs(a - 45) < 40) * (t.p[:, 0] < fig.shoulder[1][0] + 0.03), 0xDCA480)
p.add(bare(fig, head, arms=(1.02, 1.02), low=0.80, tris=640, paint=scars))
p.add(top(fig, TOP, "suit", low=0.728, high=0.962, loose=0.007, neck=(0.052, 0.030), tris=360, crease=0.003, paint=lambda t: draw(t, line(np.abs(fig.chest_of(t.p)[:, 0]) - 0.046, 0.0022) * (t.n[:, 2] > 0), 0x121C14)))
p.add(cargo(fig, PANTS, to=0.76, pocket=0x46391F, tris=580))
# wrapped forearms, one glove of claws
wraps = lambda t: draw(t, line((fig.limb_of("arm", 0, t.p)[0] / 0.034 + fig.limb_of("arm", 0, t.p)[1] / 360) % 1 - 0.5, 0.10), 0x1A140E)
p.add(sleeve(fig, 0, HIDE, "cloth", t0=0.56, t1=0.97, loose=0.008, tris=110, name="wrap", paint=wraps), sleeve(fig, 1, HIDE, "cloth", t0=0.52, t1=0.97, loose=0.008, tris=110, name="wrap", paint=lambda t: draw(t, line((fig.limb_of("arm", 1, t.p)[0] / 0.034 + fig.limb_of("arm", 1, t.p)[1] / 360) % 1 - 0.5, 0.10), 0x1A140E)))
p.add(guard(fig, "arm", 1, 0.60, 0.88, SHELL, face=20, span=70, point=(0.05, -0.04), loose=0.016, thick=0.009, ridge=0.016, mat="bone", tris=80))
# the shell: scales of a big thing, one over the other, spiked
glowing = lambda t, x, y, z: draw(t, line(y - 0.032 - 0.010 * np.cos(z * 90), 0.0028) * (x > 0.02), AMBER, 1)
p.add(pauldron(fig, 0, SHELL, 1.36, layers=3, up=1.55, deep=0.088, mat="bone", tris=120, paint=glowing))
A = lambda x, y, z: fig.shoulder[0] + (fig.chest @ v(x, y, z)); horn = [strand([A(0.045 + 0.018 * n, 0.080 - 0.034 * n, z), A(0.085 + 0.020 * n, 0.122 - 0.030 * n, z * 1.2), A(0.095 + 0.028 * n, 0.180 - 0.036 * n, z * 1.35 - 0.020)], [0.017, 0.012, 0.002], steps=8) for n, z in ((0, 0.030), (0, -0.030), (1, 0.0))]
p.add(Part(fuse(*horn, k=0), "bone", 0xA89A72, 130, "horns", 0.0032))
# harness with teeth
J = grow(fig.trunk, 0.010); p.add(strap(fig, [fig.at_chest(v(0.085, 0.975, 0.03)), fig.at_chest(v(0.035, 0.900, 0.12)), fig.at_chest(v(-0.050, 0.810, 0.12)), fig.at_chest(v(-0.110, 0.760, 0.02))], 0.014, 0.0055, 0x2C2018, on=J, over=0.004, tris=110), strap(fig, [fig.at_chest(v(0.10, 0.975, 0.0)), fig.at_chest(v(0.03, 0.90, -0.12)), fig.at_chest(v(-0.08, 0.80, -0.11))], 0.014, 0.0055, 0x2C2018, on=J, over=0.004, tris=80, name="strap-back"))
teeth = []
for x, y in ((0.052, 0.932), (0.024, 0.893), (-0.008, 0.860), (-0.042, 0.830)): teeth.append(buckle(fig, strand([(0, 0.010, 0.0), (0.004, -0.012, 0.006), (0.0, -0.036, 0.002)], [0.0085, 0.0070, 0.0015], [0.0060, 0.0050, 0.0015], steps=7), y, x, 0.0, on=grow(fig.trunk, 0.024), chest=True))
p.add(Part(fuse(*teeth, k=0), "bone", 0xB0A47C, 100, "teeth", 0.0026, line=0.7))
p.add(belt(fig, 0x2C2018, y=0.716, wide=0.018, on=grow(fig.trunk, 0.012), tris=130), belt(fig, 0x4A3826, y=0.694, wide=0.012, tilt=(-0.030, 0.010), over=0.022, name="belt2", tris=130), pouch(fig, 70, 0.690, 0x3A2E20, (0.048, 0.056, 0.030)), pouch(fig, -100, 0.700, 0x3A2E20, (0.044, 0.05, 0.030)), pouch(fig, -62, 0.690, 0x3A2E20, (0.036, 0.05, 0.026), trim=ACID))
for i in (0, 1): p.add(combat(fig, i, 0x33281E, t=0.70, plate=SHELL if i else 0x3C4434))
p.add(guard(fig, "leg", 0, 0.42, 0.57, SHELL, span=64, taper=(0.5, 0.4), loose=0.016, ridge=0.018, mat="bone", tris=80, name="knee"), guard(fig, "leg", 1, 0.10, 0.34, SHELL, face=25, span=54, taper=(1, 0.4), point=(0, 0.06), loose=0.018, ridge=0.014, mat="bone", tris=80, name="thigh"))
# the knife, held back along her arm, and the other hand calls the lizard to wait
def knife(place, tag=""):
    inv = undo(place, 1.0); flat = outline([(-0.010, 0.050), (0.017, 0.050), (0.021, 0.150), (0.016, 0.245), (-0.016, 0.330), (-0.013, 0.200), (-0.018, 0.190), (-0.012, 0.175), (-0.016, 0.160), (-0.010, 0.145)])
    def steel(t): x, y, z = inv(t.p).T; draw(t, step(0.0045, 0.0030, -flat(z.astype(F), y.astype(F))) * (z > 0.004) * (y > 0.06), ACID, 1); draw(t, line(z - 0.002, 0.0014) * (y > 0.07) * (y < 0.23), 0x14180E)
    return [Part(place(move(plate(flat, 0.0085, 0.0016), by=turn(0, -90, 0))), "metal", 0x6A6E58, 90, f"knife{tag}", 0.0026, paint=steel, line=0.6), Part(place(fuse(rod((0, -0.052, 0), (0, 0.045, 0), 0.0125), box((0, 0.048, 0.002), (0.020, 0.012, 0.050), 0.002), ball((0, -0.056, 0), 0.015), k=0.002)), "leather", 0x2A2018, 60, f"knife{tag}-hilt", 0.0030)]
h, g = fig.hand(1, (0.55, 0.10, 0.80), (0.75, -0.2, -0.6), "fist", 1.12); p.add(Part(h, "leather", 0x241C16, 170, "hand1", 0.0028, fine=1.2, line=0.7), knife(lambda f, at=(0, 0, 0), size=1.0: g.place(f, at, up=(-0.80, 0.10, 0.62), out=(-0.1, -1, 0), size=size)))
h, _ = fig.hand(0, (0.25, -0.70, 0.75), (0.1, -0.8, -0.5), "open", 1.10); p.add(Part(h, "leather", 0x241C16, 170, "hand0", 0.0028, fine=1.2, line=0.7))
# the carbine on her back
p.add(gun("carbine", metal=0x5A6050, body=0x2E3A2C, core=ACID, size=1.0, tris=0.8)(floating(fig.at_chest(v(0.070, 0.800, -0.135)), fig.chest @ v(1, 0.45, 0.0), fig.chest @ v(-0.45, 1, -0.05))))
# the night lizard at her feet: low, long, all edges, light only in its stripes and eyes
Q = turn(0, -24, 0); O = v(-0.300, 0.106, 0.110); W_ = lambda f: move(f, O, Q); inl = lambda q: (np.asarray(q, float) - O) @ Q; H_ = [(0, 0.150, 0.0), (0, 0.158, 0.080), (0, 0.205, 0.140), (0, 0.262, 0.172)]
spine = [(0.115, 0.045, -0.330), (0.060, 0.060, -0.290), (0, 0.095, -0.190), (0, 0.140, -0.085)] + H_; trunk = strand(spine, [0.004, 0.012, 0.024, 0.044, 0.050, 0.046, 0.032, 0.026], [0.004, 0.013, 0.027, 0.042, 0.050, 0.046, 0.034, 0.028], out=[(0, 1, 0.1)] * 5 + [(0, 1, -0.6), (0, 0.8, -1), (0, 0.8, -1)], steps=34)
legs = [fuse(strand([(k * 0.030, 0.135, z), (k * 0.085, 0.120 + b, z + 0.012), (k * 0.090, 0.055, z - 0.012), (k * 0.096, 0.014, z + 0.022)], [0.026, 0.021, 0.013, 0.012], steps=12), *[strand([(k * 0.096, 0.014, z + 0.018), (k * (0.096 + s), 0.010, z + 0.048), (k * (0.096 + s * 1.3), 0.003, z + 0.066)], [0.011, 0.008, 0.002], steps=6) for s in (-0.022, 0.0, 0.022)], k=0.006) for k in (1, -1) for z, b in ((0.070, 0.0), (-0.090, 0.020))]
S_ = lambda f: move(f, (0, 0.268, 0.170), turn(14, 26, 0), 1.25); skull = S_(strand([(0, 0.006, -0.050), (0, 0.016, 0.005), (0, 0.006, 0.060), (0, -0.004, 0.104)], [0.032, 0.042, 0.025, 0.012], [0.024, 0.026, 0.018, 0.010], out=[(0, 1, 0)] * 4, steps=14, tip=0.3)); jaw = S_(strand([(0, -0.018, -0.030), (0, -0.036, 0.030), (0, -0.046, 0.088)], [0.030, 0.026, 0.009], [0.010, 0.010, 0.006], out=[(0, 1, 0)] * 3, steps=10))
frill = [strand([(k * 0.0, 0.290, 0.150), (k * (0.030 + 0.022 * n), 0.335 - 0.030 * n, 0.105), (k * (0.046 + 0.040 * n), 0.372 - 0.062 * n, 0.045)], [0.012, 0.018, 0.002], [0.005, 0.004, 0.002], steps=8) for k in (1, -1) for n in range(3)] + [strand([(0, y + 0.036, z), (0, y + 0.072, z - 0.014), (0, y + 0.086, z - 0.040)], [0.006, 0.005, 0.0015], [0.016, 0.010, 0.0015], out=[(1, 0, 0)] * 3, steps=6) for y, z in ((0.165, 0.085), (0.150, 0.02), (0.142, -0.05), (0.112, -0.13))]
def hide(t):
    x, y, z = inl(t.p).T; k = np.abs(((z * 1.0 + y * 0.5) / 0.050) % 1 - 0.5) * 2; draw(t, step(0.72, 0.82, k + (noise(inl(t.p) * 45, 2) - 0.5) * 0.3) * (t.n[:, 1] > 0.05) * (y > 0.075), ACID, 1); draw(t, step(-0.35, -0.7, t.n[:, 1]) * 0.6, 0x5A5C40)
p.add(Part(W_(fuse(trunk, *legs, k=0.018)), "leather", 0x24443A, 500, "lizard", 0.0034, paint=hide), Part(W_(fuse(skull, k=0)), "leather", 0x2C5244, 110, "lizard-head", 0.0028, fine=1.4, paint=lambda t: draw(t, step(0.011, 0.008, np.linalg.norm((((inl(t.p) - [0, 0.268, 0.170]) @ turn(14, 26, 0)) * [1, 1, 1] * np.array([1, 1, 1]) - 0) * [0, 1, 0.75] - [0, 0.014, 0.020 * 0.75], axis=1)) * (np.abs(((inl(t.p) - [0, 0.268, 0.170]) @ turn(14, 26, 0))[:, 0]) > 0.018), AMBER, 1)), Part(W_(jaw), "leather", 0x4A5A40, 60, "lizard-jaw", 0.0028), Part(W_(fuse(*frill, k=0)), "bone", 0x3A6A4A, 200, "lizard-frill", 0.0028, sway=lambda x, y, z: np.full(len(x), 0.08, np.float32)))
# it sits on a stone, so its eyes are where hers look
R_ = [((0.10, 1, 0.12), 0.108), ((1, 0.18, 0.25), 0.140), ((-1, 0.22, 0.30), 0.138), ((0.25, 0.30, 1), 0.185), ((-0.60, 0.20, 0.8), 0.170), ((0.75, 0.15, 0.70), 0.172), ((0.1, 0.2, -1), 0.180), ((0.7, 0.3, -0.7), 0.180), ((-0.7, 0.15, -0.7), 0.165)]
stone = box((0, 0.06, 0), (0.42, 0.12, 0.46), 0.002)
for n_, d_ in R_: stone = both(stone, half(np.array(unit(n_)) * d_, n_))
p.add(Part(move(stone, (-0.300, 0, 0.095), Q), "bone", 0x3E463A, 70, "stone", 0.0044, paint=lambda t: draw(t, step(0.55, 0.85, t.n[:, 1]) * step(0.35, 0.55, noise(t.p * 22, 7)), 0x4E6A2E)))
SHOT = 0.06
WIDE = 1.0
