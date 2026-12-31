"""Lady Velvet, who owns the house: a long armored coat with a collar like a throne's back and fur on one shoulder, a corset of black plates laced with light, gold wherever it hurts, seven cards that stand in the air over her hand, and a slim golden pistol nobody was meant to see."""
from people import *

ROSE, UV, GOLD, COAT, PLATE, DARK, SILK = 0xFF4FB4, 0xB062FF, 0xC08A34, 0x4A2E72, 0x2E2840, 0x181420, 0x7E2260
fig = Figure("f", muscle=1.04, hips=(0.026, -0.004, 0), hip=(-9, -16), sway=11, turn=16, lean=-3, look=(1, -15, 6), heel=0.040, bust=1.0, shoulders=1.06, hands=((0.285, 0.665, 0.010), (-0.290, 0.815, 0.205)), elbows=((1, 0.1, -0.7), (-1, -0.8, -0.2)), feet=((0.085, -0.045), (-0.125, 0.100)), toes=(28, -14), knees=((0.25, 0, 1), (-0.15, 0, 1)))
PERSON = p = Person(fig, rim="nocthra", side=1); SKIN, SHOT, TURN = 0xC48A66, 0.30, -0.12
head = Head(fig, skin=SKIN, eyes=0xC884FF, brows=0x22141E, lip=0x8A1C40, shadow=0x5C2C7C, wide=0.95, jaw=1.03, chin=1.06, cheek=1.38, nose=1.06, bridge=1.08, lips=1.18, eye=0.98, tilt=0.020, open=0.62, wing=1.35, lash=1.2, old=0.30, smile=0.55, glow_eyes=0.3, brow_shape=(0.8, 0.85), marks=lambda t, q: draw(t, step(0.0095, 0.0070, np.hypot(q[:, 0] - 0.112, q[:, 1] - 0.236)) * (q[:, 2] > 0.1), 0x2A0E16)); p.add(head.part(tris=880))
# everything falls to her left, one wave to the ribs, the other side lies tight behind her ear
L = [([(-0.17, 1.00, 0.16), (0.03, 1.14, 0.33), (0.25, 1.00, 0.42), (0.385, 0.68, 0.37), (0.400, 0.30, 0.34), (0.50, -0.06, 0.42), (0.44, -0.42, 0.50), (0.52, -0.74, 0.46)], [0.05, 0.10, 0.11, 0.095, 0.09, 0.10, 0.085, 0.006], [0.03, 0.05, 0.045, 0.040, 0.040, 0.045, 0.040, 0.010]), ([(-0.17, 1.00, 0.06), (0.10, 1.15, 0.18), (0.38, 0.93, 0.24), (0.48, 0.56, 0.21), (0.50, 0.18, 0.22), (0.62, -0.18, 0.30), (0.55, -0.56, 0.40), (0.64, -0.92, 0.36)], [0.05, 0.12, 0.125, 0.12, 0.115, 0.12, 0.10, 0.006], [0.03, 0.06, 0.055, 0.050, 0.050, 0.055, 0.045, 0.010]), ([(-0.17, 1.00, -0.06), (0.14, 1.13, 0.0), (0.46, 0.86, 0.0), (0.53, 0.48, -0.02), (0.55, 0.08, 0.02), (0.70, -0.28, 0.12), (0.64, -0.66, 0.24)], [0.05, 0.12, 0.13, 0.125, 0.12, 0.11, 0.007], [0.03, 0.06, 0.06, 0.055, 0.055, 0.05, 0.010]), ([(-0.17, 0.98, -0.18), (0.08, 1.08, -0.24), (0.40, 0.80, -0.30), (0.48, 0.42, -0.32), (0.52, 0.04, -0.24), (0.62, -0.34, -0.08)], [0.05, 0.12, 0.13, 0.13, 0.12, 0.008], [0.03, 0.06, 0.06, 0.055, 0.05, 0.010]), ([(-0.22, 0.90, -0.28), (-0.10, 0.84, -0.46), (0.16, 0.58, -0.54), (0.30, 0.28, -0.50), (0.40, -0.02, -0.38)], [0.05, 0.12, 0.13, 0.12, 0.010], [0.03, 0.055, 0.055, 0.05, 0.010])]
p.add(short(head, 0x3C2458, top=0.09, front=0.05, side=0.022, back=0.05, flow="left", wild=0.15, many=8, groove=0.016, nape=0.24, tris=780, locks=L, tips=0x7A3AA4, sway=lambda x, y, z: 0.20 * smooth(1.10, 0.85, y), phase=0.2))
p.add(bare(fig, head, arms=(0, 0), low=0.88, tris=190, muscles=True))
# the corset: black plates, a seam of light where they meet
def plates(t):
    q = fig.chest_of(t.p); x, y, z = q.T; ax = np.abs(x); f = z > 0; k = np.clip(y - 0.775, 0, 1) * 0.26 + np.clip(0.775 - y, 0, 1) * 0.40
    for d, c, g, w in ((0.026, GOLD, 0, 0.0030), (0.052, 0x0A0810, 0, 0.0022)): draw(t, line(ax - d - k, w), c, g)
    lace = np.abs(((y / 0.028) % 1) - 0.5) * 2; draw(t, step(0.0036, 0.0026, np.abs(ax - lace * (0.013 + k * 0.5)) * 0.8) * f * (y < 0.890), ROSE, 1); draw(t, step(0.012, 0.007, np.abs(y - 0.930 + ax * 0.10)) * f * (ax < 0.09), GOLD)
p.add(top(fig, PLATE, "suit", low=0.705, high=0.936, neck=(0.034, 0.020), loose=0.011, tris=340, name="corset", crease=0, paint=plates))
p.add(plating(fig, [(0.016, 0.924), (0.058, 0.938), (0.082, 0.895), (0.060, 0.850), (0.022, 0.868)], 0x3E3656, mirrored=False, loose=0.014, thick=0.009, ridge=0.006, tris=80, name="cup0", trim=GOLD, glow=0), plating(fig, [(-0.016, 0.924), (-0.058, 0.938), (-0.082, 0.895), (-0.060, 0.850), (-0.022, 0.868)], 0x3E3656, mirrored=False, loose=0.014, thick=0.009, ridge=0.006, tris=80, name="cup1", trim=GOLD, glow=0))
# armored legs, two panels of silk that hide neither
p.add(trousers(fig, 0x2A2438, "suit", loose=0.006, top=0.735, to=0.70, tris=360, crease=0.002))
for i in (0, 1): p.add(guard(fig, "leg", i, 0.10, 0.40, PLATE, face=48, span=72, taper=(0.75, 0.6), point=(0.03, 0.05), loose=0.009, thick=0.009, ridge=0.012, trim=GOLD, glow=0, tris=80), boot(fig, i, 0x241E30, "suit", t=0.60, loose=0.008, tris=250, sole=GOLD, cuff=0.004), guard(fig, "leg", i, 0.44, 0.60, PLATE, span=58, taper=(0.4, 0.5), point=(0.05, 0.04), loose=0.013, thick=0.009, ridge=0.018, tris=60, trim=ROSE if i else GOLD, glow=i), guard(fig, "leg", i, 0.62, 0.90, PLATE, span=52, taper=(0.8, 0.5), point=(0.03, 0.05), loose=0.011, thick=0.007, ridge=0.012, tris=60, trim=GOLD, glow=0))
def panel(n, a0, a1, long, narrow, wind, lit):
    body = grow(fuse(fig.trunk, *fig.leg, k=0.02), 0.024); mid = fig.at_hip(v(0, 0.71, 0)); angles = np.linspace(a0, a1, 7); rows = []; top_ = []
    for a in np.radians(angles):
        q = (mid + v(math.sin(a), 0, math.cos(a)) * 0.24).astype(float); d = unit(mid - q)
        for _ in range(30): q = q + d * float(body(q[None].astype(np.float32))[0]) * 0.8
        top_.append(q)
    mean = np.mean(top_, 0)
    for r in np.linspace(0, 1, 7): rows.append([q + v(0, -long * r * (1 - 0.13 * abs(j - 3) / 3 * r), 0) + unit((mean - mid) * v(1, 0, 1)) * 0.055 * r ** 0.6 + v(*wind) * r ** 1.5 + (mean - q) * v(1, 0, 1) * narrow * r + v(0, 0, 0.007) * math.sin(j * 1.9) * r for j, q in enumerate(top_)])
    f = sheet(np.array(rows), 0.0065)
    def edge(t): a, b = f.uv(t.p).T; e = np.minimum(b, 1 - b); draw(t, np.maximum(step(0.966, 0.976, a), step(0.070, 0.050, e)), GOLD); draw(t, line(a - 0.925, 0.010) * (e > 0.10), lit, 1); draw(t, step(0.11, 0.08, np.abs(b - 0.5) + np.abs(a - 0.80) * 0.8) * 1.0, lit, 1)
    return Part(f, "silk", SILK, 130, f"panel{n}", 0.0040, thin=0.0044, paint=edge, sway=lambda x, y, z: 0.35 * np.clip((0.75 - y) / 0.5, 0, 1) ** 1.6, phase=0.3 + 0.2 * n)
p.add(panel(0, -26, 26, 0.50, 0.35, (0.030, 0, 0.060), ROSE), belt(fig, GOLD, y=0.716, wide=0.0075, mat="gold", over=0.020, thick=0.005, tris=100, tilt=(0.012, 0.012)))
moon = plate(outline([(0.024 * math.sin(a), 0.024 * math.cos(a)) for a in np.linspace(0.5, 5.8, 12)] + [(0.004 + 0.016 * math.sin(a), 0.003 + 0.016 * math.cos(a)) for a in np.linspace(5.6, 0.7, 10)]), 0.010, 0.002); p.add(Part(buckle(fig, moon, 0.704, 0.0, out=0.034), "gold", GOLD, 70, "moon", 0.0026, fine=1.3))
# the coat, short sleeves over long gloves
p.add(jacket(fig, COAT, "leather", low=0.735, high=0.988, open=0.084, spread=0.94, sleeves=(0.46, 0.42), loose=0.020, thick=0.011, collar=0, tris=400, crease=0.005, cuff=0.010, paint=lambda t: draw(t, line(np.abs(fig.chest_of(t.p)[:, 0]) - 0.092, 0.0036) * (fig.chest_of(t.p)[:, 2] > 0) * (fig.chest_of(t.p)[:, 1] < 0.99), GOLD)))
def edge(t):
    a, b = tails.field.uv(t.p).T; e = np.minimum(b, 1 - b); inner = np.sum((t.p - fig.hips - v(0, 0.6, 0)) * t.n * [1, 0, 1], 1) < 0; draw(t, inner * 1.0, 0x9A2A74); draw(t, inner * line((b * 22) % 1 - 0.5, 0.05), 0x6A1A50); draw(t, np.maximum(step(0.972, 0.980, a), step(0.018, 0.012, e)), GOLD); draw(t, line(a - 0.945, 0.0065) * (1 - inner), ROSE, 1)
    d = np.abs((b * 11) % 1 - 0.5) * 0.55 + np.abs((a * 7 + 0.5 * np.floor(b * 11)) % 1 - 0.5); draw(t, line(d - 0.20, 0.022) * (1 - inner) * (a > 0.35), 0x6E4E9C)
tails = skirts(fig, COAT, top_=0.752, length=0.735, spread=0.155, back=0.285, gap=64, wind=(-0.03, 0.02, -0.03), tris=520, paint=edge, on=grow(fuse(fig.trunk, *fig.leg, k=0.018), 0.016), start=0.014, wave=0.020, thick=0.0075, sway=0.30, rows=8); p.add(tails)
C = lambda *q: fig.at_chest(v(*q)); turns = np.linspace(40, 320, 15)
def tower(d): return 0.150 + 0.050 * math.exp(-((d - 235) / 45) ** 2) - 0.085 * smooth(115, 60, d) - 0.050 * smooth(290, 320, d)
rows = [[C(math.sin(math.radians(d)) * (0.062 + 0.060 * u), 0.984 - 0.026 * max(0, math.cos(math.radians(d))) + tower(d) * u, math.cos(math.radians(d)) * (0.056 + 0.044 * u) - 0.012 - 0.018 * u) for d in turns] for u in (0, 0.35, 0.7, 1)]; high = sheet(np.array(rows), 0.0090)
def ribs(t): a, b = high.uv(t.p).T; inside = ((t.p - C(0, 1.02, 0)) * t.n * v(1, 0, 1)).sum(1) < 0; draw(t, inside * 1.0, 0x8A2668); draw(t, line((b * 13) % 1 - 0.5, 0.05) * (a > 0.12), 0x34204E); draw(t, np.maximum(step(0.925, 0.950, a), step(0.030, 0.020, np.minimum(b, 1 - b))), GOLD); draw(t, line(a - 0.86, 0.016) * inside, ROSE, 1)
p.add(Part(high, "leather", COAT, 230, "collar", 0.0042, thin=0.0060, paint=ribs))
# gold plates on her left shoulder, a dark beast's fur on the right
p.add(pauldron(fig, 0, 0x403658, 1.22, layers=3, up=1.45, trim=GOLD, glow=0, tris=90))
s = fig.shoulder[1]; X = lambda x, y, z: s + v(*(fig.chest @ v(x, y, z))); rng = np.random.default_rng(5); tufts = []; from kit.field import _curve
path = _curve(np.array([X(0.090, 0.022, 0.066), X(0.045, 0.050, 0.056), X(-0.010, 0.040, 0.036), X(-0.030, 0.032, 0.0), X(-0.012, 0.038, -0.046), X(0.040, 0.050, -0.078), X(0.100, 0.045, -0.095)], float), 40); mid = X(0.040, -0.020, 0.0)
for row, (many, lift, long) in enumerate(((13, -0.012, 0.085), (12, 0.006, 0.070), (10, 0.018, 0.045))):
    for n in range(many):
        q = path[int((n + 0.5 * (row % 2) + 0.2) / (many + 0.4) * (len(path) - 1))].astype(float) + v(0, lift, 0); o = unit((q - mid) * v(1, 0.15, 1)); side = rng.uniform(-0.012, 0.012); g_ = long * rng.uniform(0.85, 1.2); tufts.append((np.array([q - o * 0.012, q + o * g_ * 0.45 + v(side, 0.006, side), q + o * g_ * 0.80 + v(side * 1.5, -g_ * 0.55, -side)]), np.array([0.013, 0.017, 0.0015]), np.array([0.009, 0.010, 0.0015]), np.array([o * 0.5 + v(0, 1, 0)] * 3)))
G_ = Locks([_curve(t[0], 16) for t in tufts]); G_.tips, G_.glow_tips = None, 0; along = lambda t: G_.along[__import__("scipy.spatial", fromlist=["cKDTree"]).cKDTree(G_.at).query(t.p)[1]]
p.add(Part(fuse(bundle(tufts, 0.004), strand(path[::5], 0.022, 0.016, out=v(0, 1, 0), steps=24), k=0.006), "hair", 0x3A3050, 380, "fur", 0.0036, guide=G_, fine=0.8, line=0.8, paint=lambda t: draw(t, step(0.45, 0.95, along(t)) * 0.75, 0x9C8AB8)))
# gloves to over the elbow, gold around them
for i in (0, 1): p.add(sleeve(fig, i, DARK, "suit", t0=0.38, t1=0.97, loose=0.006, tris=90, crease=0.001, name="glove"))
p.add(guard(fig, "arm", 1, 0.62, 0.90, GOLD, face=25, span=85, taper=(1, 0.6), point=(0.04, 0.02), loose=0.009, thick=0.007, ridge=0.006, mat="gold", tris=80, paint=lambda t: draw(t, line((fig.limb_of("arm", 1, t.p)[0] - 0.62) / 0.05 % 1 - 0.5, 0.08), 0x5A3414)), guard(fig, "arm", 0, 0.78, 0.92, GOLD, face=25, span=120, taper=(1, 1), loose=0.009, thick=0.006, mat="gold", tris=60))
f1 = unit(v(-0.30, 0.18, 0.94)); right, g = fig.hand(1, f1, (0.05, 1, -0.10), "open", 1.12)
def rings(t): d = (t.p - fig.wrist[1]) @ f1; draw(t, line(d - 0.055, 0.0032), GOLD); draw(t, step(0.073, 0.076, d), GOLD)
p.add(Part(right, "suit", DARK, 210, "hand1", 0.0027, fine=1.4, line=0.7, paint=rings), hold(fig, 0, gun("pistol", metal=0x946A26, body=0x5C3E18, dark=0x2A1830, core=ROSE, size=1.45, trim=0xF0C060), (0.34, -0.86, 0.38), (0.6, 0.35, 0.6), glove=DARK, size=1.05)[0])
# her jewels
N = fuse(fig.throat, fig.trunk, k=0.01); p.add(Part(both(shell(grow(fig.throat, 0.0065), 0.011), both(half(fig.neck + v(*(fig.chest @ v(0, 0.036, 0))), fig.chest @ v(0, 1, 0.15)), half(fig.neck + v(*(fig.chest @ v(0, 0.020, 0))), fig.chest @ v(0, -1, -0.15)))), "gold", GOLD, 80, "choker", 0.0032), strap(fig, [C(x, y, 0.12) for x, y in ((-0.052, 0.985), (-0.030, 0.955), (0, 0.938), (0.030, 0.955), (0.052, 0.985))], 0.0036, 0.0030, GOLD, "gold", over=0.002, on=N, tris=60, name="necklace"), Part(buckle(fig, plate(outline([(0, 0.013), (0.009, 0), (0, -0.018), (-0.009, 0)]), 0.008, 0.002), 0.930, out=0.006, on=N, chest=True), "neon", ROSE, 30, "gem", 0.0024, glow=1, fine=1.4))
ear = lambda x, y, z: head.at(-x, y, z); p.add(Part(fuse(rod(ear(0.372, 0.35, -0.03), ear(0.380, 0.27, -0.03), 0.0034), move(plate(outline([(0, 0.022), (0.010, 0), (0, -0.040), (-0.010, 0)]), 0.006, 0.0015), ear(0.386, 0.16, -0.02), turn(0, -40, 0)), rod(ear(0.375, 0.50, -0.06), ear(0.385, 0.44, -0.08), 0.0045), k=0.001), "gold", GOLD, 60, "drop", 0.0024, line=0.7))
# seven cards of light
def card(n, at, m, color, w=0.070, h=0.112):
    flat = outline([(-w / 2, -h / 2), (w / 2 - w * 0.2, -h / 2), (w / 2, -h / 2 + w * 0.2), (w / 2, h / 2), (-w / 2 + w * 0.2, h / 2), (-w / 2, h / 2 - w * 0.2)])
    def paint(t):
        x, y, z = ((t.p - at) @ m).T; e = flat(x.astype(np.float32), y.astype(np.float32)); X, Y = x / w * 2, y / w * 2; draw(t, np.ones(len(x)), mix(rgb(color) * 0.20, rgb(color) * 0.42, step(-0.05, 0.05, y)), 0.35); draw(t, step(-0.0070, -0.0052, e), color, 1); draw(t, line(e + 0.0125, 0.0012), color, 1); a = np.arctan2(X, Y)
        pip = (np.abs(X) * 1.35 + np.abs(Y) * 0.85, np.hypot(X, Y) * (1.15 - 0.30 * np.cos(a * 4)), np.maximum(np.hypot(X, Y), np.where(np.hypot(X - 0.20, Y - 0.08) < 0.40, 9, 0)))[2 if n == 3 else n % 2]; draw(t, step(0.54, 0.47, pip), 0xFFF0D0 if n == 3 else 0xFFE6F8, 1); draw(t, step(0.11, 0.07, np.hypot(X - 0.62 * np.sign(Y) * -1, np.abs(Y) - 1.10)), 0xFFE6F8, 1)
    return Part(move(plate(flat, 0.0055, 0.0015), at, m), "holo", color, 34, f"card{n}", 0.0024, glow=0.9, line=0.55, fine=1.8, mode=1, phase=0.10 * n, sway=lambda x, y, z: np.full(len(x), 0.20, np.float32), paint=paint)
hub = g.at + v(-0.012, 0.012, 0.012); tip = turn(-6, -6, 0)
for n, a in enumerate((61, 44, 27, 10, -7, -24, -41)): m = tip @ turn(0, 0, a); p.add(card(n, hub + v(*(m @ v(0, 0.140 + 0.014 * (n == 3), 0))) + v(*(tip @ v(0, 0, 0.0095 * (3 - n)))), m, (ROSE, UV, ROSE, 0xFFB84A, ROSE, UV, ROSE)[n]))
