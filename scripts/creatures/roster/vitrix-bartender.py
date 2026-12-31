"""The Saloon Bartender: white sleeves rolled up, armored navy waistcoat, dark tie, a short armored apron. A machine arm from her back pours a glowing drink into her glass, and the pistol waits behind her hip."""
from people import *

ICE, WHITE, VEST, STEEL, DARK, SKIN = 0x3EE0FF, 0xA2A9BE, 0x36508A, 0x56627E, 0x1A1E2E, 0xC28A66
SHOT, TURN = 0.68, 0.10
fig = Figure("f", muscle=1.03, hips=(-0.032, -0.004, 0), hip=(10, 14), sway=-12, turn=-14, lean=-2, look=(4, 18, -5), bust=0.92, hands=((0.215, 0.835, 0.225), (-0.215, 0.660, -0.085)), elbows=((0.8, -1, -0.1), (-1, 0.1, -0.35)), feet=((0.105, 0.110), (-0.080, -0.040)), toes=(26, -30), knees=((0.25, 0, 1), (-0.2, 0, 1)))
PERSON = p = Person(fig, rim="vitrix", side=1)
head = Head(fig, skin=SKIN, eyes=0xA8683C, brows=0x1C1420, lip=0x8E2E44, shadow=0x5A4058, wide=0.97, jaw=1.06, chin=0.96, cheek=1.14, nose=0.94, bridge=0.90, lips=1.02, eye=0.98, tilt=0.026, open=0.62, smile=0.45, brow_shape=(0.6, 0.6), wing=1.2); p.add(head.part(tris=840)); p.add(bare(fig, head, arms=(1.02, 1.02), low=0.93, tris=260, muscles=False))
# half her hair up in a hard knot, the rest to her shoulders, one white streak
HAIR = 0x2E2A44
down = [([(x * 0.4, 0.98, -0.10), (x * 1.0, 0.86, -0.34), (x * 1.22, 0.50, -0.50), (x * 1.30, 0.10, -0.44), (x * 1.35, -0.26 - 0.07 * (n % 2), -0.36)], [0.06, 0.12, 0.13, 0.11, 0.008], [0.04, 0.06, 0.055, 0.045, 0.008]) for n, x in enumerate((-0.34, -0.17, 0.0, 0.17, 0.34))]
side_ = [([(0.02, 1.03, 0.22), (0.20, 1.04, 0.31), (0.350, 0.82, 0.29), (0.415, 0.48, 0.17), (0.385, -0.06, 0.16)], [0.05, 0.075, 0.065, 0.050, 0.006], [0.03, 0.045, 0.035, 0.03, 0.006]), ([(0.02, 1.03, 0.10), (0.28, 0.98, 0.14), (0.44, 0.66, 0.06), (0.45, 0.24, 0.02), (0.42, -0.14, 0.04)], [0.05, 0.10, 0.11, 0.09, 0.006], [0.03, 0.05, 0.045, 0.035, 0.006]), ([(0.02, 1.03, 0.18), (-0.20, 1.02, 0.22), (-0.38, 0.82, 0.06), (-0.40, 0.66, -0.20), (-0.36, 0.40, -0.40)], [0.05, 0.080, 0.080, 0.070, 0.006], [0.03, 0.040, 0.035, 0.03, 0.006]), ([(0.06, 1.02, 0.24), (0.16, 1.05, 0.38), (0.27, 0.88, 0.40), (0.335, 0.62, 0.345), (0.345, 0.34, 0.31)], [0.03, 0.045, 0.042, 0.036, 0.005], [0.02, 0.03, 0.028, 0.02, 0.005])]
knot = [([(0.0, 0.98, -0.30), (0.10 * k, 1.14, -0.42), (0.16 * k, 1.22, -0.30), (0.02 * k, 1.27, -0.24), (-0.10 * k, 1.17, -0.36)], [0.06, 0.09, 0.09, 0.08, 0.03], [0.05, 0.06, 0.06, 0.06, 0.03]) for k in (1, -1)]
p.add(short(head, HAIR, top=0.075, front=0.05, side=0.03, back=0.06, wild=0.2, many=7, groove=0.018, nape=0.18, tris=720, locks=down + side_))
p.add(Part(head.put(fuse(ball((0, 1.10, -0.34), (0.170, 0.135, 0.165)), ball((0.05, 1.21, -0.35), (0.115, 0.080, 0.115)), strand([(-0.17, 1.02, -0.30), (0.0, 1.06, -0.15), (0.17, 1.12, -0.32), (0.02, 1.17, -0.51), (-0.15, 1.13, -0.40)], 0.050, 0.030, steps=16), k=0.012)), "hair", HAIR, 110, "knot", 0.0032, stroke=1.6))
p.add(Part(head.put(fuse(rod((-0.32, 1.27, -0.30), (0.30, 1.02, -0.36), 0.015), k=0)), "metal", 0x8A96B0, 24, "pin", 0.0028))
# shirt, tie, waistcoat with plates
p.add(jacket(fig, WHITE, "cloth", low=0.735, high=0.985, open=0.002, spread=1, sleeves=(0.46, 0.46), loose=0.012, thick=0.010, collar=0, cuff=0.009, tris=420, crease=0.008, name="shirt"), collar(fig, WHITE, "cloth", high=0.030, flare=0.020, gap=16, y=0.996, dip=0.016, tris=90))
V = grow(fig.trunk, 0.013)
p.add(plating(fig, [(0, 0.990), (0.014, 0.987), (0.010, 0.966), (0.020, 0.850), (0, 0.832)], 0x18305E, on=V, loose=0.002, thick=0.007, tris=50, name="tie", mat="silk"))
p.add(jacket(fig, VEST, "leather", low=0.715, high=0.972, open=0.010, spread=5.2, sleeves=(0, 0), under=V, loose=0.008, thick=0.012, collar=0, tris=330, crease=0.004, name="vest", paint=lambda t: draw(t, line(np.abs(fig.chest_of(t.p)[:, 0]) - 0.017 - np.maximum(fig.chest_of(t.p)[:, 1] - 0.715, 0) * 0.158, 0.0016) * (fig.chest_of(t.p)[:, 2] > 0), 0x7888AC)))
W = grow(fig.trunk, 0.030)
p.add(plating(fig, [(0.036, 0.880), (0.054, 0.945), (0.086, 0.940), (0.094, 0.870), (0.070, 0.800), (0.030, 0.780)], STEEL, mirrored=False, on=W, loose=0.002, thick=0.009, tris=70, name="breast", trim=ICE), plating(fig, [(-0.026, 0.800), (-0.072, 0.818), (-0.080, 0.765), (-0.026, 0.742)], 0x3C507E, mirrored=False, on=W, loose=-0.004, thick=0.008, tris=50, name="ribs"))
for k in (1, -1): p.add(strap(fig, [fig.at_chest(v(k * 0.070, 0.90, 0.10)), fig.at_chest(v(k * 0.078, 0.985, 0.02)), fig.at_chest(v(k * 0.070, 0.92, -0.10))], 0.013, 0.0032, DARK, on=grow(fig.trunk, 0.020), over=0.004, tris=60, name=f"brace{k}"))
p.add(cargo(fig, 0x262C44, to=0.58, loose=0.007, crease=0.004, pockets=False, tris=520))
# the apron: a hard panel over one thigh and a shorter one over the other
def panel(a0, a1, long, color, name, out=0.030, trim=None):
    from kit.mesh import gradient
    body = grow(fig.body, 0.010); angles = np.radians(np.linspace(a0, a1, 9)); top_ = np.array([fig.at_hip(v(math.sin(a) * 0.15, 0.715, math.cos(a) * 0.13)) for a in angles], np.float32)
    for _ in range(6): top_ = top_ - gradient(body, top_, 0.004) * (body(top_) - np.float32(0.012))[:, None]
    rows = np.array([[top_[j] + v(0, -long * t * (1 - 0.16 * abs(j - 4) / 4 * t), 0) + v(math.sin(a), 0, math.cos(a)) * (out * t + 0.018 * math.sin(math.pi * t)) for j, a in enumerate(angles)] for t in np.linspace(0, 1, 5)]); f = sheet(rows, 0.008)
    def painted(t): a, b = f.uv(t.p).T; e = np.minimum(np.minimum(b, 1 - b) * 1.3, 1 - a); draw(t, step(0.07, 0.05, e), 0x8492B4); draw(t, line(a - 0.52, 0.010), 0x0A0E1A); trim is not None and draw(t, line(a - 0.86, 0.018) * (e > 0.10), trim, 1)
    return Part(f, "leather", color, 130, name, 0.0040, thin=0.0054, paint=painted, sway=lambda x, y, z: 0.25 * np.clip((float(top_[:, 1].mean()) - y) / long, 0, 1) ** 1.5, phase=0.3)
p.add(panel(-12, 100, 0.285, VEST, "apron0", trim=ICE), panel(-100, -20, 0.200, 0x222A44, "apron1"))
p.add(belt(fig, DARK, y=0.716, wide=0.016, on=grow(fig.trunk, 0.026), tris=130), pouch(fig, -40, 0.700, 0x303A56, (0.040, 0.046, 0.026)), pouch(fig, 150, 0.705, 0x303A56, (0.050, 0.046, 0.028)))
for i in (0, 1): p.add(combat(fig, i, 0x1A1D2E, t=0.50, loose=0.009, chunky=0.85, laces=0x1A1D2E, paint=lambda t, i=i: [draw(t, line(fig.limb_of("leg", i, t.p)[0] - u, 0.007), 0x56627E) for u in (0.60, 0.70, 0.80)] and None))
p.add(holster(fig, 1, DARK, 0.24, 1.0, trim=ICE, tris=80))
p.add(guard(fig, "arm", 1, 0.66, 0.92, STEEL, face=10, span=100, loose=0.006, thick=0.007, trim=ICE))
# the pistol behind her
p.add(hold(fig, 1, gun("pistol", metal=0x5A6278, body=0x222838, core=ICE, size=1.12), (-0.10, -0.90, 0.35), (0, 0.4, 1), glove=SKIN, skin=True)[0])
# the glass in her left hand
h, g = fig.hand(0, (0.10, 0.10, 1), (-1, 0.05, 0.1), "card", 1.05); p.add(Part(h, "skin", SKIN, 170, "hand0", 0.0028, fine=1.2, line=0.6))
G = floating(g.at + v(0.004, 0.0, 0.004), (0, 1, 0), (0, 0, 1)); gin = undo(G, 1.0)
p.add(Part(G(lathe([(0, -0.030), (0.017, -0.030), (0.023, 0.046), (0.0205, 0.046), (0.018, 0.030), (0, 0.030)], 0.001)), "metal", 0x8CA0C0, 90, "glass", 0.0026, line=0.6, paint=lambda t: draw(t, step(-0.018, -0.014, gin(t.p)[:, 1]) * step(0.034, 0.030, gin(t.p)[:, 1]), ICE, 1)))
# the machine arm over her shoulder, with the bottle
at = lambda *q: fig.at_chest(v(*q)); base, one, two, end = at(0.045, 0.905, -0.130), at(0.215, 1.125, -0.205), at(0.305, 1.285, -0.005), g.at + v(0.030, 0.245, -0.020)
def bar(a, b, w, d): m = b - a; long = float(np.linalg.norm(m)); return move(plate(outline([(-w * 0.5, 0), (w * 0.5, 0), (w * 0.72, long * 0.25), (w * 0.42, long), (-w * 0.42, long), (-w * 0.72, long * 0.25)]), d, 0.003), a, frame(m, (0.2, 0.1, 1)))
def joints(t): draw(t, np.max([line(np.linalg.norm(t.p - q, axis=1) - 0.0235, 0.003) * (np.abs(t.n[:, 2]) > 0.55) for q in (one, two)], 0), ICE, 1)
p.add(pack(fig, 0x303C5C, (0.130, 0.165, 0.060), on=W, trim=ICE, tris=130), Part(fuse(bar(base, one, 0.034, 0.026), bar(one, two, 0.030, 0.022), bar(two, end, 0.026, 0.020), k=0.001), "suit", STEEL, 130, "robot-arm", 0.0034), Part(fuse(*[move(rod((0, 0, -0.014), (0, 0, 0.014), 0.024), q) for q in (one, two)], ball(base, 0.030), k=0), "metal", 0x3A4258, 130, "robot-joints", 0.0032, paint=joints))
flow_ = unit(np.array([-0.62, -0.55, 0.30])); B = floating(end + v(0, -0.012, 0.0), -flow_, (0, 0.2, 1)); bin_ = undo(B, 1.0); lip_ = B(ball((0, -0.092, 0), 0.001)); mouth = (lip_.low + lip_.high) / 2
p.add(Part(B(lathe([(0, 0.074), (0.026, 0.074), (0.029, 0.066), (0.029, -0.010), (0.011, -0.044), (0.011, -0.090), (0, -0.090)], 0.0015)), "metal", 0x2A3A5C, 100, "bottle", 0.0030, paint=lambda t: draw(t, (np.abs(bin_(t.p)[:, 1] - 0.030) < 0.020) * (np.abs(np.arctan2(bin_(t.p)[:, 0], bin_(t.p)[:, 2])) < 1.3), ICE, 1)))
p.add(Part(fuse(*[rod(end + v(0.0, 0.004, 0), end + (B(ball(q, 0.001)).low - end) * 1.0, 0.0075) for q in ((0.030, 0.014, 0.012), (-0.030, 0.014, 0.012), (0.0, 0.014, -0.032))], k=0.003), "metal", 0x3A4258, 70, "robot-fingers", 0.0030))
drop = g.at + v(0.004, 0.030, 0.004); p.add(Part(strand([mouth, (mouth * 0.45 + drop * 0.55) + (drop - mouth) * v(0.28, 0, 0.28) + v(0, 0.018, 0), drop], [0.0052, 0.0046, 0.0050], steps=9), "neon", ICE, 40, "pour", 0.0024, glow=1, line=0.4))
