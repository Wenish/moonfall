"""Leon Sterling, an officer who duels: fitted navy vest over a white shirt, armored sleeves, a short cape over one shoulder. One polished pistol is out and aimed, the other spun around in his left hand, barrel up along the arm."""
from people import *

ICE, WHITE, NAVY, STEEL, DARK = 0x4AE4FF, 0xA6AEC2, 0x30498A, 0x64708E, 0x1A2036
TURN = 0.22
SKIN = 0xA8714E
fig = Figure("m", muscle=1.02, heavy=0.94, hips=(0.012, -0.036, 0.010), hip=(-3, -24), sway=5, turn=34, lean=-2, look=(3, -34, -3), hands=((0.300, 0.650, -0.060), (-0.330, 0.890, 0.245)), elbows=((1, 0.1, -0.6), (-0.3, -1, 0)), feet=((0.130, -0.155), (-0.115, 0.165)), toes=(62, -16), knees=((0.45, 0, 1), (-0.25, 0, 1)))
PERSON = p = Person(fig, rim="vitrix", side=-1)
head = Head(fig, skin=SKIN, eyes=0x58B4DC, brows=0x15121A, lip=0x8A5448, wide=0.98, jaw=1.34, chin=1.42, cheek=1.02, nose=1.10, bridge=1.22, lips=0.80, eye=0.90, tilt=0.008, open=0.56, smile=0.35, brow_shape=(0.0, 1.0)); p.add(head.part(tris=820)); p.add(Part(fig.throat, "skin", SKIN, 80, "neck"))
# combed back in broad pieces, one has come loose
swept = [([(x * 0.85, 0.86, 0.36), (x * 1.0, 1.05 + h, 0.34 - abs(x) * 0.3), (x * 1.15, 1.13 + h, 0.02), (x * 1.2, 0.98 + h, -0.34), (x * 1.0, 0.60, -0.50)], [0.05, 0.095, 0.105, 0.105, 0.010], [0.03, 0.060, 0.055, 0.050, 0.010]) for x, h in ((-0.27, -0.09), (-0.10, 0.0), (0.09, 0.01), (0.27, -0.08))]
p.add(short(head, 0x26222E, top=0.07, front=0.05, side=0.006, back=0.03, flow="back", wild=0.15, many=8, groove=0.012, nape=0.27, line=0.02, tris=520, locks=swept))
# shirt, vest, armored sleeves
p.add(jacket(fig, WHITE, "cloth", low=0.74, high=0.985, open=0.001, spread=1, sleeves=(0.93, 0.93), loose=0.010, thick=0.010, collar=0, cuff=0.006, tris=420, crease=0.005, name="shirt"))
V = fuse(grow(fig.trunk, 0.010), move(box((0, 0, 0), (0.250, 0.170, 0.150), 0.040), fig.at_chest(v(0, 0.890, 0.006)), fig.chest), k=0.030)  # a flat, broad chest
def seams(t):
    q = fig.chest_of(t.p); f = q[:, 2] > 0; draw(t, line(q[:, 0] - 0.018 - (q[:, 1] - 0.74) * 0.10, 0.0020) * f, 0x8E9CC4); draw(t, line(np.abs(q[:, 0]) - 0.082, 0.0018) * (q[:, 1] < 0.88), 0x101830)
    for n, y in enumerate((0.905, 0.922, 0.939)): draw(t, line(q[:, 1] - y + np.abs(q[:, 0] + 0.062) * 0.55, 0.0030) * (np.abs(q[:, 0] + 0.062) < 0.020) * f, ICE, 1)
p.add(jacket(fig, NAVY, "leather", low=0.700, high=0.980, open=0.0005, spread=1, sleeves=(0, 0), under=V, loose=0.008, thick=0.014, collar=0, tris=380, crease=0.004, name="vest", paint=seams), collar(fig, NAVY, high=0.066, flare=0.014, gap=22, y=0.984, trim=0x8E9CC4, glow=0, dip=0.022))
W = grow(V, 0.022); at = lambda *q: fig.at_chest(v(*q))
p.add(strap(fig, [at(0.060, 0.975, 0.06), at(0.010, 0.915, 0.13), at(-0.060, 0.835, 0.12), at(-0.115, 0.775, 0.03)], 0.014, 0.004, DARK, on=W, over=0.003, tris=80, name="sash"), pouch(fig, -30, 0.795, 0x24304E, (0.036, 0.046, 0.022), on=W, chest=True), pouch(fig, 14, 0.795, 0x24304E, (0.036, 0.046, 0.022), on=W, chest=True), plating(fig, [(0, 0.960), (0.085, 0.955), (0.090, 0.870), (0.045, 0.790), (0, 0.780)], DARK, front=False, on=W, loose=0.0, thick=0.008, tris=80, name="back"))
for i in (0, 1): p.add(guard(fig, "arm", i, 0.60, 0.94, NAVY if i else STEEL, face=10, span=110, taper=(1, 0.8), point=(0.05, 0), loose=0.017, thick=0.009, ridge=0.012, trim=ICE if i else None))
p.add(pauldron(fig, 1, STEEL, 0.88, layers=3, up=1.15), guard(fig, "arm", 1, 0.40, 0.56, STEEL, face=0, span=75, loose=0.018, ridge=0.014))
# the cape over his left shoulder
at = lambda *q: fig.at_chest(v(*q)); A = np.radians(np.linspace(28, 212, 13)); rows = []
for r, t in enumerate(np.linspace(0, 1, 8)):
    out = 0.055 + 0.150 * min(1, t / 0.32) ** 0.8; fall = 0.012 + 0.018 * min(1, t / 0.32) + 0.400 * max(0, t - 0.22) / 0.78 * 1.0
    rows.append([at(np.sin(a) * (out * 1.06 + 0.055 * max(0, t - 0.3)), 1.004 - fall * (1 - 0.18 * np.cos(a)), np.cos(a) * (out * 0.72 + 0.040 * t) - 0.004) + v(0.050, 0, -0.075) * max(0, t - 0.3) ** 1.3 + v(np.sin(a), 0, np.cos(a)) * 0.014 * np.sin(j * 1.9) * t for j, a in enumerate(A)])
F_ = sheet(np.array(rows), 0.0075)
def hem(t):
    a, b = F_.uv(t.p).T; inner = np.sum((t.p - fig.at_chest(v(0, 0.85, 0))) * t.n * [1, 0, 1], 1) < 0; draw(t, inner * 1.0, 0x4A64B0); draw(t, line(a - 0.86, 0.010) + line(a - 0.80, 0.005), 0x8E9CC4); draw(t, step(0.972, 0.978, a), ICE, 1)
p.add(Part(F_, "cloth", 0x24386C, 380, "cape", 0.0040, thin=0.0050, paint=hem, sway=lambda x, y, z: 0.40 * np.clip((fig.shoulder[0][1] + 0.02 - y) / 0.40, 0, 1) ** 1.6, phase=0.3), Part(buckle(fig, plate(outline([(0, 0.020), (0.018, 0), (0, -0.020), (-0.018, 0)]), 0.012, 0.002), 0.962, 0.050, on=W, chest=True), "metal", 0x9AA4BC, 30, "clasp", 0.0028))
# trousers with a stripe, polished boots
def lampas(t):
    for i in (0, 1): u, a = fig.limb_of("leg", i, t.p); draw(t, step(9, 8, np.abs(a - 4)) * ((t.p[:, 0] - fig.hips[0]) * (1 - 2 * i) > 0), 0x2A3E78)
p.add(cargo(fig, 0x868EA6, to=0.60, loose=0.008, crease=0.005, pockets=False, tris=480, paint=lampas))
p.add(belt(fig, DARK, y=0.716, wide=0.016, on=grow(fig.trunk, 0.024), tris=130), belt(fig, 0x28304A, y=0.690, wide=0.013, tilt=(-0.022, 0.012), over=0.024, name="gunbelt", tris=140), holster(fig, 0, DARK, 0.17, 1.15, trim=ICE, tris=80), holster(fig, 1, DARK, 0.17, 1.15, trim=ICE, tris=80), pouch(fig, 30, 0.694, 0x2C3654, (0.034, 0.040, 0.026)))
for i in (0, 1): p.add(combat(fig, i, 0x1C2440, t=0.54, loose=0.012, chunky=0.85, laces=0x1C2440, paint=lambda t, i=i: draw(t, line(fig.limb_of("leg", i, t.p)[0] - 0.585, 0.004), 0x8E9CC4)), guard(fig, "leg", i, 0.455, 0.60, NAVY, span=74, taper=(0.4, 0.7), point=(0.05, 0), loose=0.020, thick=0.008, ridge=0.012))
P = gun("heavy", metal=0x7A849E, body=0x28304A, core=ICE, size=1.10, trim=0x8E9CC4)
p.add(hold(fig, 1, P, (-0.50, 0.04, 0.86), (0, 1, 0.1), glove=DARK)[0])
h, g = fig.hand(0, (0.10, -1, 0.10), (-1, 0, 0.1), "fist", 1.1); p.add(Part(h, "leather", DARK, 170, "hand0", 0.0028, line=0.7, stroke=0.6), P(lambda f, at=(0, 0, 0), size=1.0: g.place(f, at, up=(0.55, -0.05, -0.85), out=(0.16, 1, 0.08), size=size), "0"))
