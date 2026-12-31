"""The Prospector, a miner from the deep shafts: dust on his arms, a lamp on his helmet, a frame of steel that carries his back, and a pickaxe that cuts with plasma."""
from people import *

AMBER, HELM, SHIRT, PANTS, STEEL, DARK = 0xFFA62E, 0x5A5428, 0x6E5A34, 0x443C2A, 0x565A4E, 0x1E1C16
way = unit(v(0.76, 0.42, 0.0))
fig = Figure("m", muscle=1.42, heavy=1.10, hips=(0.020, -0.034, 0), hip=(-5, -14), sway=6, turn=16, lean=9, look=(7, -14, 4), shoulders=1.04, hands=((0.215, 0.870, 0.195), (-0.150, 0.690, 0.195)), elbows=((1, -0.7, -0.1), (-1, -0.1, -0.6)), feet=((0.160, -0.075), (-0.155, 0.085)), toes=(38, -18), knees=((0.45, 0, 1), (-0.35, 0, 1)))
PERSON = p = Person(fig, rim="mosshara", side=-1); SKIN = 0x9A6040
dust = lambda t, q: draw(t, step(0.46, 0.62, noise(q * 11, 6)) * (q[:, 1] < 0.42) * 0.55, 0x4A3222)
head = Head(fig, skin=SKIN, eyes=0xD08A3A, brows=0x1C1210, lip=0x7A483C, old=0.35, stubble=0.95, smile=0.7, wide=1.08, jaw=1.42, chin=1.25, cheek=0.95, nose=1.45, bridge=1.30, lips=0.9, open=0.60, tilt=-0.006, brow_shape=(0.2, 0.7), marks=dust); p.add(head.part(tris=800))
def worn(t, q): draw(t, step(0.66, 0.72, noise(q * 16, 2)) * 0.6, 0x7A725A); draw(t, line(q[:, 0] + 0.235, 0.028) * (q[:, 1] > 0.80) + line(q[:, 0] + 0.150, 0.012) * (q[:, 1] > 0.80), AMBER)
p.add(helmet(head, HELM, kind="open", fin=True, tris=440, paint=worn))
# a brim of steel over the brow, and the lamp on the left of his helmet
brim = move(plate(outline([(-0.300, 0.180), (-0.330, 0.330), (-0.200, 0.560), (-0.080, 0.610), (0.080, 0.610), (0.200, 0.560), (0.330, 0.330), (0.300, 0.180)]), 0.042, 0.008), (0, 0.735, 0), turn(90, 0, 0) @ turn(-9, 0, 0)); p.add(Part(head.put(brim), "metal", 0x3A3A30, 60, "brim", 0.0030, line=0.8))
lamp = lambda f: head.put(move(f, (0.270, 0.880, 0.330), turn(-6, 12, 0))); p.add(Part(lamp(fuse(box((0, 0, 0.02), (0.180, 0.150, 0.26), 0.02), box((0.0, -0.01, -0.14), (0.10, 0.09, 0.12), 0.01), k=0.006)), "metal", 0x2E2E28, 70, "lamp", 0.0030, line=0.7), Part(lamp(box((0, 0, 0.140), (0.140, 0.108, 0.040), 0.012)), "neon", 0xFFD88A, 40, "lamp-light", 0.0028, glow=1, line=0.5))
def dirt(t): n = noise(t.p * 26, 8); u, a = fig.limb_of("arm", 0, t.p); w, b_ = fig.limb_of("arm", 1, t.p); draw(t, step(0.50, 0.66, n) * step(0.25, 0.5, np.maximum(u, w)) * 0.5, 0x4A3222)
p.add(bare(fig, head, arms=(1.0, 1.0), low=0.88, tris=700, paint=dirt))
p.add(top(fig, SHIRT, "cloth", low=0.722, high=0.956, loose=0.007, tris=340, crease=0.005, paint=lambda t: draw(t, step(0.50, 0.62, noise(t.p * 17, 5)) * 0.8, 0x3A3628)))
p.add(cargo(fig, PANTS, knees=STEEL, to=0.80, pocket=0x362E20, tris=600), belt(fig, 0x3A2A1A, y=0.722, wide=0.022, on=grow(fig.trunk, 0.012), tris=140), pouch(fig, 58, 0.702, 0x46341E, (0.050, 0.060, 0.034)), pouch(fig, -64, 0.702, 0x46341E, (0.050, 0.060, 0.034)), pouch(fig, 20, 0.708, 0x3A3022, (0.036, 0.046, 0.026), on=grow(fig.trunk, 0.018), trim=AMBER))
for i in (0, 1): p.add(combat(fig, i, 0x3A2A1C, t=0.68, chunky=1.35))
# the harness: straps over the shoulders, a motor on the back, struts down the arms and to the hips
J = grow(fig.trunk, 0.010)
for k in (1, -1): p.add(strap(fig, [fig.at_chest(v(k * 0.080, 0.800, 0.09)), fig.at_chest(v(k * 0.074, 0.900, 0.12)), fig.at_chest(v(k * 0.080, 1.0, 0.03)), fig.at_chest(v(k * 0.065, 0.93, -0.10))], 0.021, 0.0062, DARK, on=J, over=0.004, tris=90, name=f"harness{k}"))
p.add(strap(fig, around(fig, 0.812, chest=True), 0.020, 0.0045, DARK, on=J, over=0.004, closed=True, tris=130, name="band"), Part(buckle(fig, plate(outline([(-0.034, 0.020), (0.034, 0.020), (0.026, -0.022), (-0.026, -0.022)]), 0.014, 0.002), 0.812, on=grow(fig.trunk, 0.024), chest=True), "metal", STEEL, 40, "clasp", 0.0030, paint=lambda t: draw(t, line(fig.chest_of(t.p)[:, 1] - 0.812, 0.004) * (np.abs(fig.chest_of(t.p)[:, 0]) < 0.018), AMBER, 1)))
p.add(pack(fig, 0x3E3C2E, (0.190, 0.190, 0.090), on=J, trim=AMBER, tubes=2, tris=190)); struts, joints, HUBS = [], [], []
for i in (0, 1):
    k = 1 - 2 * i; o = lambda t, r: fig.spot("arm", i, t)[0] + unit(np.cross(fig.spot("arm", i, t)[1], v(0, 0, 1)) * -k + v(0, 0, 0.30)) * r; root = fig.at_chest(v(k * 0.110, 0.985, -0.115)); s, m_, e, w = o(0.08, 0.088), o(0.30, 0.078), o(0.52, 0.066), o(0.84, 0.054); HUBS += [s, e]; struts += [rod(root, s, 0.0150), rod(s, m_, 0.0150), rod(m_, e, 0.0150), rod(e, w, 0.0130)]; joints += [move(plate(outline([(math.cos(z * math.pi / 3) * 0.034, math.sin(z * math.pi / 3) * 0.034) for z in range(6)]), 0.040, 0.003), q, turn(0, k * 25, 0)) for q in (s, e)]
p.add(Part(fuse(*struts, k=0.002), "metal", STEEL, 230, "struts", 0.0032), Part(fuse(*joints, k=0), "metal", 0x3E3E34, 130, "joints", 0.0032, paint=lambda t: draw(t, line(np.min([np.hypot(*(t.p - c)[:, :2].T) for c in HUBS], 0) - 0.016, 0.0040) * (t.n[:, 2] > 0.5), AMBER, 1)))
p.add(pauldron(fig, 0, HELM, 0.92, layers=2, up=1.1, tris=100, paint=lambda t, x, y, z: draw(t, step(0.62, 0.70, noise(t.p * 60, 3)) * 0.5, 0x7A725A)))
p.add(sleeve(fig, 0, 0x33281C, "leather", t0=0.70, t1=1.0, loose=0.010, tris=90, name="cuff", cuff=0.008), sleeve(fig, 1, 0x33281C, "leather", t0=0.70, t1=1.0, loose=0.010, tris=90, name="cuff", cuff=0.008))
# a breathing mask that hangs at his neck
N = lambda f: move(f, fig.at_chest(v(-0.012, 0.930, 0.112)), fig.chest @ turn(24, -6, 0)); p.add(Part(N(fuse(plate(outline([(-0.034, 0.024), (0.034, 0.024), (0.044, -0.004), (0.022, -0.034), (-0.022, -0.034), (-0.044, -0.004)]), 0.034, 0.006), k=0)), "leather", 0x4A4A3E, 60, "breather", 0.0030, line=0.7), Part(N(fuse(*[rod((k * 0.036, -0.012, 0.006), (k * 0.052, -0.020, 0.026), 0.018) for k in (1, -1)])), "metal", STEEL, 70, "breather-cans", 0.0030, line=0.7), strap(fig, [fig.at_chest(v(0.030, 0.945, 0.12)), fig.at_chest(v(0.068, 0.990, 0.04)), fig.at_chest(v(0, 1.01, -0.07)), fig.at_chest(v(-0.075, 0.990, 0.04)), fig.at_chest(v(-0.045, 0.945, 0.12))], 0.0065, 0.004, DARK, on=fuse(fig.trunk, fig.throat, k=0.02), over=0.005, tris=90, name="breather-strap"))
# the pickaxe across him, both hands on it
h0, g0 = fig.hand(0, np.cross((0.2, 0.2, 1), way), None, "fist", 1.25); h1, g1 = fig.hand(1, np.cross(way, (0.2, 0.2, 1)), None, "fist", 1.25); way = unit(g0.at - g1.at); p.add(Part(h0, "leather", 0x3A2C1C, 180, "hand0", 0.0030, fine=1.1), Part(h1, "leather", 0x3A2C1C, 180, "hand1", 0.0030, fine=1.1))
M = frame(way, (0.1, 0.1, 1)); O = g1.at; K = lambda f: move(f, O, M); inv = lambda q: (np.asarray(q, float) - O) @ M; Y = float(np.linalg.norm(g0.at - g1.at)) + 0.205
tool = outline([(0.290, -0.120), (0.200, 0.000), (0.060, 0.050), (-0.045, 0.050), (-0.100, 0.034), (-0.155, 0.034), (-0.155, -0.036), (-0.100, -0.030), (-0.040, -0.036), (0.060, -0.030), (0.180, -0.048)])
def hot(t): x, y, z = inv(t.p).T; y = y - Y; d = tool(x.astype(F), y.astype(F)); draw(t, np.maximum(step(0.0110, 0.0080, -d) * ((x > 0.085) + (x < -0.135)), line(np.maximum(np.abs(x) - 0.026, np.abs(y - 0.008) - 0.012), 0.0035) * (np.abs(z) > 0.018)), AMBER, 1)
p.add(Part(K(fuse(rod((0, -0.115, 0), (0, Y + 0.075, 0), 0.0165), rod((0, -0.130, 0), (0, -0.095, 0), 0.0215), rod((0, Y - 0.085, 0), (0, Y - 0.055, 0), 0.0230), k=0.002)), "leather", 0x4A3A26, 130, "handle", 0.0034, paint=lambda t: draw(t, line((inv(t.p)[:, 1] / 0.028) % 1 - 0.5, 0.10), 0x1A140C)), Part(K(move(plate(tool, 0.046, 0.006), (0, Y, 0))), "metal", 0x54503E, 190, "pick", 0.0034, paint=hot))
