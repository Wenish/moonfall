"""Silas Nine, card shark: slim and beautiful, black hair over one eye, a waistcoat full of buckles, ink from the knuckles to the elbow, two long coat-tails, and cards with edges like razors that leave his hand one after the other."""
from people import *

ROSE, VEST, SHIRT, PANTS, INK, DARK = 0xFF4FA8, 0x6A2850, 0x2C2838, 0x2E2A3C, 0x2A1E34, 0x1C1924
fig = Figure("m", muscle=1.02, heavy=0.95, hips=(0.022, -0.016, 0), hip=(-7, -18), sway=9, turn=28, lean=3, look=(4, -26, 6), shoulders=1.04, neck=0.80, hands=((0.265, 0.665, -0.020), (-0.395, 0.880, 0.215)), elbows=((1, 0.2, -0.6), (-1, -0.9, -0.1)), feet=((0.105, -0.060), (-0.150, 0.100)), toes=(34, -14), knees=((0.3, 0, 1), (-0.25, 0, 1)))
PERSON = p = Person(fig, rim="nocthra", side=1); SKIN = 0xD6A488
head = Head(fig, skin=SKIN, eyes=0x9A6CE8, brows=0x16101A, lip=0xA05A60, wide=0.95, jaw=1.14, chin=1.28, cheek=1.16, nose=1.04, bridge=1.12, lips=0.80, stubble=0.18, eye=0.98, tilt=0.014, open=0.68, lash=0.85, wing=0.35, glow_eyes=0.2, smile=0.5, brow_shape=(0.2, 0.75), marks=lambda t, q: draw(t, step(0.0100, 0.0075, np.hypot(q[:, 0] - 0.152, q[:, 1] - 0.392)) * (q[:, 2] > 0), 0x2A1418)); p.add(head.part(tris=840))
L = [([(0.14, 1.02, 0.12), (-0.02, 1.12, 0.33), (-0.18, 0.96, 0.46), (-0.255, 0.68, 0.455), (-0.215, 0.36, 0.44)], [0.05, 0.095, 0.095, 0.080, 0.006], [0.03, 0.055, 0.045, 0.035, 0.007]), ([(0.14, 1.02, 0.08), (-0.10, 1.11, 0.24), (-0.34, 0.92, 0.36), (-0.405, 0.60, 0.32), (-0.375, 0.24, 0.30)], [0.05, 0.10, 0.10, 0.085, 0.006], [0.03, 0.055, 0.045, 0.035, 0.007]), ([(0.12, 1.02, 0.0), (-0.20, 1.06, 0.06), (-0.45, 0.76, 0.08), (-0.46, 0.42, 0.06), (-0.44, 0.14, 0.10)], [0.05, 0.11, 0.11, 0.09, 0.007], [0.03, 0.06, 0.05, 0.04, 0.008]), ([(0.12, 1.02, 0.14), (0.26, 1.05, 0.28), (0.37, 0.80, 0.27), (0.405, 0.50, 0.14)], [0.04, 0.075, 0.065, 0.006], [0.03, 0.045, 0.035, 0.007])]
L += [([(x * 0.4, 1.02, -0.05), (x, 0.98, -0.32), (x * 1.22, 0.64, -0.52), (x * 1.20, 0.32, -0.47), (x * 1.2, y + 0.06, -0.36)], [0.06, 0.12, 0.12, 0.09, 0.008], [0.04, 0.06, 0.055, 0.04, 0.008]) for x, y in ((-0.28, 0.02), (-0.10, -0.06), (0.10, -0.02), (0.27, 0.06))]
p.add(short(head, 0x2A2438, top=0.10, front=0.06, side=0.04, back=0.08, flow="right", wild=0.3, many=7, groove=0.020, nape=0.16, tris=680, locks=L))
# ink on both arms: a spade, bands, thorns
def tattoo(t):
    fig.form(t)
    for i in (0, 1):
        u, a = fig.limb_of("arm", i, t.p); on = (u > 0.50) * (np.linalg.norm(t.p - fig.elbow[i], axis=1) < 0.24) * ((t.p[:, 0] - fig.hips[0]) * (1 - 2 * i) > 0.09); w = np.abs(((a + u * 420) / 90) % 1 - 0.5); draw(t, line(w - 0.25, 0.085) * (u > 0.62) * (u < 0.90) * on, INK); draw(t, (line(u - 0.605, 0.010) + line(u - 0.930, 0.016)) * on, INK); draw(t, step(0.13, 0.09, w) * (np.abs(((u * 22) % 1) - 0.5) < 0.22) * (u > 0.62) * (u < 0.90) * on, ROSE, 0.9)
p.add(bare(fig, head, arms=(1.02, 1.02), low=0.86, tris=420, paint=tattoo))
p.add(top(fig, SHIRT, "silk", low=0.725, high=1.040, loose=0.008, tris=250, crease=0.004, cutter=[move(plate(outline([(-0.050, 1.10), (0.050, 1.10), (0.0, 0.888)]), 0.3), fig.at_chest(v(0, 0, 0.16)), fig.chest)]), collar(fig, SHIRT, "silk", high=0.070, flare=0.034, gap=36, thick=0.009, tris=130, trim=ROSE))
for i in (0, 1):
    f = sleeve(fig, i, SHIRT, t1=0.46, loose=0.015, cuff=0.010, field=True); a, b = fig.elbow[i], fig.wrist[i]; f = cut(f, rod(a + (b - a) * 0.42, b, 0.062), k=0.003); p.add(Part(rough(f, folds(0.006, 34, 7 + i), 0.006), "silk", SHIRT, 200, f"sleeve{i}"))
# the waistcoat: cut high over the hips, three straps with buckles across it
def seams(t): q = fig.chest_of(t.p); draw(t, line(np.abs(q[:, 0]) - 0.055 - (q[:, 1] - 0.78) * 0.12, 0.0022), 0x240C1C)
p.add(jacket(fig, VEST, "leather", low=0.728, high=0.975, open=0.008, spread=7.5, sleeves=(0, 0), loose=0.013, thick=0.011, collar=0, tris=380, crease=0.003, paint=lambda t: (seams(t), piping(fig, ROSE, 0.012, slope=0.25)(t))))
W = grow(fig.trunk, 0.024)
for n, y in enumerate((0.768, 0.803, 0.838)):
    p.add(strap(fig, [fig.at_chest(v(x, y + 0.010 * x / 0.07, 0.12)) for x in (-0.072, -0.03, 0.03, 0.072)], 0.0070, 0.0040, DARK, over=0.003, on=W, tris=50, name=f"strap{n}"), Part(buckle(fig, cut(box((0, 0, 0), (0.026, 0.021, 0.008), 0.002), box((0, 0, 0), (0.013, 0.009, 0.05), 0.001)), y, 0.026 if n % 2 else -0.026, out=0.006, on=W, chest=True), "metal", 0x9A94B4, 50, f"buckle{n}", 0.0026, line=0.6))
p.add(cargo(fig, PANTS, "cloth", loose=0.009, to=0.78, crease=0.006, tris=560, pocket=0x383248), belt(fig, DARK, y=0.716, wide=0.015, tris=130, on=grow(fig.trunk, 0.016)), belt(fig, 0x3A2234, y=0.688, wide=0.010, tilt=(-0.030, 0.010), over=0.020, name="belt2", tris=120), pouch(fig, 74, 0.655, 0x342C40, (0.046, 0.066, 0.026), on=grow(fig.body, 0.012), trim=ROSE), guard(fig, "leg", 1, 0.43, 0.57, 0x4A4260, span=62, taper=(0.55, 0.45), loose=0.012, thick=0.008, ridge=0.014))
for i in (0, 1): p.add(combat(fig, i, 0x2A2632, t=0.70, chunky=1.05, plate=0x4A4260 if i else None, accent=ROSE if i else None))
# two long tails from the small of his back
def coat_tail(k, a0, a1, long, wind, tag):
    body = grow(fuse(fig.trunk, *fig.leg, k=0.02), 0.026); rows = []; up = [fig.at_hip(v(math.sin(math.radians(a)) * 0.20, 0.735, math.cos(math.radians(a)) * 0.20)) for a in np.linspace(a0, a1, 7)]; top_ = []
    for q in up:
        q = q.astype(float); d = unit(fig.at_hip(v(0, 0.735, 0)) - q)
        for _ in range(30): q = q + d * float(body(q[None].astype(np.float32))[0]) * 0.8
        top_.append(q)
    for r in np.linspace(0, 1, 7): rows.append([q + v(0, -long * r * (1 - 0.10 * abs(j - 3) / 3 * r), 0) + v(math.sin(math.radians(a)) * 0.09, 0, math.cos(math.radians(a)) * 0.15) * r ** 0.8 + v(*wind) * r ** 1.5 + v(0, 0, 1) * 0.012 * math.sin(j * 1.8 + k) * r + (np.mean(top_, 0) - q) * v(1, 0, 1) * 0.45 * r ** 3 for j, (q, a) in enumerate(zip(top_, np.linspace(a0, a1, 7)))])
    f = sheet(np.array(rows), 0.007)
    def edge(t): a, b = f.uv(t.p).T; mid = fig.at_hip(v(0, 0.6, 0)); draw(t, (((t.p - mid) * t.n * v(1, 0, 1)).sum(1) < 0) * 1.0, 0x8A2C66); draw(t, np.maximum(step(0.975, 0.985, a), step(0.035, 0.022, np.minimum(b, 1 - b))), ROSE, 1)
    return Part(f, "leather", VEST, 210, f"tail{tag}", 0.0042, thin=0.0048, paint=edge, sway=lambda x, y, z: 0.40 * np.clip((0.75 - y) / 0.6, 0, 1) ** 1.6, phase=0.3 + 0.3 * k)
p.add(coat_tail(0, 95, 174, 0.60, (0.16, 0.05, -0.05), "0"), coat_tail(1, 186, 262, 0.54, (0.10, 0.03, -0.12), "1"))
# cards: longer than real ones, corners cut to points
def card(n, at, up, out, w=0.052, h=0.088, still=False):
    m = frame(unit(up), unit(out)); flat = outline([(-w / 2, -h / 2 + w * 0.22), (-w / 2 + w * 0.22, -h / 2), (w / 2, -h / 2), (w / 2, h / 2 - w * 0.22), (w / 2 - w * 0.22, h / 2), (-w / 2, h / 2)])
    def paint(t):
        x, y, z = ((t.p - at) @ m).T; e = flat(x.astype(np.float32), y.astype(np.float32)); draw(t, np.ones(len(x)), 0x5A1244, 0.35); draw(t, step(-0.0068, -0.0050, e), ROSE, 1); X, Y = x / w * 2, y / w * 2; draw(t, np.maximum(step(0.46, 0.38, np.abs(X) * 1.35 + np.abs(Y) * 0.62), step(0.13, 0.09, np.hypot(X - 0.58 * np.sign(-Y), np.abs(Y) - 1.15))), 0xFFE0F2, 1)
    return Part(move(plate(flat, 0.0055, 0.0015), at, m), "holo", ROSE, 34, f"card{n}", 0.0024, glow=0.9, line=0.5, fine=1.7, mode=0 if still else 1, phase=0.15 + 0.17 * n, sway=None if still else (lambda x, y, z: np.full(len(x), 0.20, np.float32)), paint=paint)
f1 = unit(v(-0.45, 0.40, 0.85)); right, g1 = fig.hand(1, f1, (0.80, -0.45, 0.25), "card", 1.10); left, g0 = fig.hand(0, (0.30, -0.90, 0.25), (-0.2, 0.2, 1), "card", 1.10)
def rings(i, f):
    f = unit(f)
    def paint(t): d = (t.p - fig.wrist[i]) @ f; draw(t, line(d - 0.058, 0.0036), 0xC8B4D8); draw(t, line(d - 0.034, 0.0030) + line(d - 0.026, 0.0016), INK)
    return paint
p.add(Part(right, "skin", SKIN, 190, "hand1", 0.0028, fine=1.4, line=0.7, paint=rings(1, f1)), Part(left, "skin", SKIN, 180, "hand0", 0.0028, fine=1.2, line=0.7, paint=rings(0, (0.30, -0.90, 0.25))))
tip = fig.wrist[1] + f1 * 0.098; p.add(card(0, tip + v(0, 0.026, 0.010), (0.15, 1, 0.1), (0.75, -0.10, 0.65), still=True), card(1, tip + v(-0.095, 0.075, 0.045), (0.55, 1, 0.0), (0.45, -0.20, 0.85)), card(2, tip + v(-0.045, 0.175, 0.020), (-0.35, 1, 0.1), (0.30, 0.15, 0.95)), card(3, tip + v(0.070, 0.215, -0.010), (0.7, 0.8, 0), (0.35, 0.1, 0.9)))
fan = fig.wrist[0] + unit(v(0.30, -0.90, 0.25)) * 0.080
for n, a in enumerate((-30, 0, 30)): d = turn(0, 0, a) @ v(0.35, -0.94, 0.10); p.add(card(4 + n, fan + d * 0.045 + v(0, 0, 0.007 * n), d, (0.0, 0.1, 1), still=True))
