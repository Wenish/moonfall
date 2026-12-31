"""Sierra Vale, sniper: white hair to one side and shaved on the other, a lens where her left eye was, a short hooded cloak and a scarf longer than herself, one leg in armor, a rifle as tall as she is, and the one round she needs between her fingers."""
from people import *
from scipy.ndimage import gaussian_filter1d, maximum_filter1d

ROSE, UV, SUIT, CLOAK, PLATE, DARK, SCARF = 0xFF52C4, 0xA86CFF, 0x302E4C, 0x3A3E66, 0x4C4A6C, 0x1C1B28, 0x8E2C72
fig = Figure("f", muscle=1.08, hips=(0.024, -0.010, 0), hip=(-8, -16), sway=9, turn=12, lean=0, look=(4, -14, 5), bust=0.88, shoulders=1.05, hands=((0.300, 0.905, 0.085), (-0.150, 0.880, 0.215)), elbows=((0.8, -1, -0.3), (-1, -0.75, 0.05)), feet=((0.100, -0.045), (-0.130, 0.090)), toes=(30, -16), knees=((0.3, 0, 1), (-0.25, 0, 1)))
PERSON = p = Person(fig, rim="nocthra", side=-1)
TURN = 0.12
def lens(t, q):
    x, y, z = q.T; e = np.maximum(np.abs(x - 0.190) - 0.125 - (y - 0.46) * 0.25, np.abs(y - 0.475 - (x - 0.15) * 0.20) - 0.088); f = z > 0.02; draw(t, step(0.004, -0.004, e) * f, 0x3C3A56); draw(t, line(e + 0.012, 0.0045) * f, 0x8A86A8); draw(t, line(x - 0.215 - (y - 0.36) * 0.2, 0.0055) * (y < 0.385) * (y > 0.215) * f, UV, 1)
head = Head(fig, skin=0xE2BCA6, eyes=0x9CC0F0, brows=0x8C88A4, lip=0x84405E, wide=0.96, jaw=0.94, chin=0.94, cheek=1.32, nose=1.04, bridge=1.02, lips=0.88, eye=0.95, tilt=0.012, open=0.60, wing=0.9, glow_eyes=0.15, brow_shape=(0.1, 0.95), old=0.08, marks=lens); p.add(head.part(tris=820))
eye = v(0.148, 0.468, 0.335); m_ = turn(-2, 12, 0); p.add(Part(head.put(fuse(move(cut(rod((0, 0, -0.03), (0, 0, 0.050), 0.066), rod((0, 0, 0.02), (0, 0, 0.12), 0.046)), eye, m_), rod((0.205, 0.485, 0.310), (0.330, 0.530, 0.110), 0.026, 0.034), k=0.006)), "metal", 0x4E4C64, 130, "lens", 0.0026, fine=1.5, line=0.6), Part(head.put(move(rod((0, 0, 0.0), (0, 0, 0.030), 0.044), eye, m_)), "neon", ROSE, 40, "eye", 0.0026, glow=1, line=0.4, fine=1.5, paint=lambda t: draw(t, step(0.018, 0.014, np.linalg.norm((head.inside(t.p) - (eye + m_ @ v(0, 0, 0.065))) * [1, 1, 0.2], axis=1)), 0xFFF0FF, 1)))
# white, all of it thrown to her right, the other side shaved to a shadow
L = [([(0.20, 1.00, 0.16), (0.02, 1.13, 0.34), (-0.20, 1.00, 0.45), (-0.345, 0.66, 0.41), (-0.395, 0.24, 0.35), (-0.36, -0.12, 0.36)], [0.05, 0.10, 0.105, 0.095, 0.075, 0.006], [0.03, 0.055, 0.045, 0.038, 0.032, 0.008]), ([(0.20, 1.00, 0.06), (-0.06, 1.14, 0.20), (-0.36, 0.94, 0.28), (-0.455, 0.56, 0.25), (-0.47, 0.12, 0.23), (-0.44, -0.26, 0.28)], [0.05, 0.11, 0.115, 0.11, 0.09, 0.006], [0.03, 0.06, 0.05, 0.042, 0.036, 0.008]), ([(0.20, 1.00, -0.06), (-0.10, 1.13, 0.02), (-0.44, 0.88, 0.04), (-0.51, 0.48, 0.02), (-0.51, 0.04, 0.06), (-0.50, -0.20, 0.12)], [0.05, 0.12, 0.12, 0.12, 0.09, 0.007], [0.03, 0.06, 0.055, 0.045, 0.038, 0.008]), ([(0.20, 0.98, -0.18), (-0.06, 1.08, -0.20), (-0.38, 0.82, -0.24), (-0.46, 0.42, -0.24), (-0.46, 0.02, -0.14)], [0.05, 0.12, 0.12, 0.11, 0.008], [0.03, 0.06, 0.055, 0.045, 0.008]), ([(0.18, 0.94, -0.30), (0.0, 0.94, -0.42), (-0.24, 0.66, -0.50), (-0.30, 0.34, -0.48), (-0.32, 0.04, -0.36)], [0.05, 0.12, 0.12, 0.11, 0.008], [0.03, 0.06, 0.055, 0.045, 0.008])]
def shaved(t): q = head.inside(t.p); draw(t, step(0.235, 0.285, q[:, 0] - np.maximum(0.80 - q[:, 1], 0) * 0.10 + np.maximum(q[:, 1] - 0.80, 0) * 0.3) * step(0.98, 0.90, q[:, 1]), 0x5C5874); draw(t, (line(q[:, 1] - 0.72 - q[:, 2] * 0.25, 0.010) + line(q[:, 1] - 0.66 - q[:, 2] * 0.25, 0.010)) * (q[:, 0] > 0.28) * (q[:, 2] < 0.12), 0x2A2838)
p.add(short(head, 0xC2C0DA, top=0.08, front=0.05, side=0.018, back=0.04, flow="right", wild=0.15, many=7, groove=0.012, nape=0.22, tris=600, locks=L, paint=shaved))
p.add(suit(fig, SUIT, "suit", low=0.72, arms=(0.93, 0.93), tris=760, high=1.03, crease=0.0030, paint=lambda t: draw(t, line(np.abs(fig.chest_of(t.p)[:, 0]) - 0.040, 0.0018) * (t.n[:, 2] > 0) * (fig.chest_of(t.p)[:, 1] < 0.82), 0x100E1A)))
p.add(plating(fig, [(0, 0.945), (0.056, 0.955), (0.076, 0.900), (0.056, 0.832), (0, 0.815)], PLATE, loose=0.006, thick=0.009, ridge=0.008, tris=130, name="chest"), plating(fig, [(-0.044, 0.806), (0.050, 0.800), (0.040, 0.752), (-0.030, 0.745)], PLATE, mirrored=False, loose=0.006, thick=0.008, tris=60, name="belly", trim=UV))
# her right leg is a machine's from the outside: four plates, a light behind the knee
p.add(guard(fig, "leg", 1, 0.04, 0.23, PLATE, face=25, span=88, taper=(0.95, 0.9), point=(0.02, 0.03), loose=0.012, thick=0.010, ridge=0.010, trim=ROSE, tris=120), guard(fig, "leg", 1, 0.23, 0.42, PLATE, face=40, span=80, taper=(0.9, 0.7), point=(0.02, 0.03), loose=0.008, thick=0.010, ridge=0.010, tris=110), guard(fig, "leg", 1, 0.42, 0.58, PLATE, span=70, taper=(0.6, 0.5), loose=0.013, thick=0.010, ridge=0.018, tris=90, trim=ROSE))
p.add(combat(fig, 0, 0x282638, t=0.66, accent=None), combat(fig, 1, 0x282638, t=0.72, plate=PLATE, accent=ROSE), guard(fig, "leg", 0, 0.43, 0.56, 0x34324A, span=56, loose=0.008, ridge=0.010))
p.add(belt(fig, DARK, y=0.712, wide=0.015, tris=130, over=0.010, tilt=(0.014, 0)), pouch(fig, 62, 0.700, 0x2E2C40), pouch(fig, 96, 0.704, 0x2E2C40, (0.040, 0.054, 0.028)), pouch(fig, -30, 0.702, 0x2E2C40, (0.030, 0.050, 0.020), trim=UV), belt(fig, DARK, y=0.655, wide=0.010, tris=110, over=0.009, tilt=(-0.050, 0), name="sling"))
p.add(guard(fig, "arm", 0, 0.58, 0.90, PLATE, face=20, span=95, taper=(1, 0.7), point=(0.04, 0), loose=0.010, thick=0.009, trim=UV), guard(fig, "arm", 1, 0.60, 0.86, 0x34324A, face=20, span=85, loose=0.009))
def drape(body, hem, a0, a1, top_, neck=0.060, off=0.026, count=27, rows=8, flare=0.03, wave=0.010, thick=0.008):
    """A cloth that lies over the shoulders and hangs from where they reach furthest, from the angle a0 to a1 (0 is in front, 90 her left)."""
    angles = np.radians(np.linspace(a0, a1, count)); mid = fig.at_chest(v(0, 0.985, -0.010)); ys = np.linspace(0, 1, 90); R, Y = [], []
    for a in angles:
        y0 = mid[1] + top_(math.degrees(a)); y = y0 + (hem(math.degrees(a)) - y0) * ys; r = np.linspace(0, 0.40, 130); P = (mid * v(1, 0, 1) + v(math.sin(a), 0, math.cos(a)) * r[None, :, None] + np.array([0, 1, 0]) * y[:, None, None]).reshape(-1, 3).astype(np.float32); on = (body(P) < off).reshape(90, 130); far = np.maximum(np.where(on.any(1), r[129 - on[:, ::-1].argmax(1)], 0), neck)
        for n in range(1, 90): far[n] = max(far[n], far[n - 1] - 0.0010)
        R.append(far); Y.append(y)
    R = gaussian_filter1d(gaussian_filter1d(maximum_filter1d(np.array(R), 5, axis=0, mode="nearest"), 1.9, axis=0, mode="nearest"), 1.6, axis=1, mode="nearest"); grid = np.zeros((rows, count, 3))
    for j, a in enumerate(angles):
        y = Y[j]; r = R[j] + flare * ys ** 1.5 * (0.6 + 0.8 * max(0, -math.cos(a))) + wave * math.sin(j * 1.9) * ys ** 0.8; long = np.concatenate([[0], np.cumsum(np.hypot(np.diff(r), np.diff(y)))]); at = np.linspace(0, long[-1], rows); rr, yy = np.interp(at, long, r), np.interp(at, long, y); grid[:, j] = np.stack([mid[0] + math.sin(a) * rr, yy, mid[2] + math.cos(a) * rr], 1)
    return sheet(grid, thick)
frame_ = fuse(fig.trunk, *[both(fig.arm[i], fig.slice("arm", i, -0.35, (0.26, 0.34)[i])) for i in (0, 1)], k=0.05)
cloth = drape(frame_, lambda d: 0.905 - 0.115 * smooth(120, 200, d) + 0.02 * smooth(230, 300, d), 34, 318, lambda d: 0.044 - 0.044 * smooth(70, 34, d) - 0.030 * smooth(285, 318, d), off=0.036)
def hem(t): a, b = cloth.uv(t.p).T; inside = ((t.p - fig.at_chest(v(0, 0.9, 0))) * t.n * v(1, 0, 1)).sum(1) < 0; draw(t, inside * 0.9, 0x241C34); draw(t, line(a - 0.90, 0.012) * (1 - inside), UV, 1); draw(t, step(0.975, 0.985, a), 0x6A6E94)
p.add(Part(rough(cloth, folds(0.004, 16, 5), 0.004), "cloth", CLOAK, 480, "cloak", 0.0044, thin=0.0054, paint=hem, sway=lambda x, y, z: 0.20 * np.clip((0.98 - y) / 0.2, 0, 1) ** 1.6, phase=0.5))
# the hood lies on her back
hood_ = fuse(strand([fig.at_chest(v(0.105, 0.985, -0.030)), fig.at_chest(v(0.070, 0.975, -0.095)), fig.at_chest(v(0, 0.945, -0.135)), fig.at_chest(v(-0.070, 0.975, -0.095)), fig.at_chest(v(-0.105, 0.985, -0.030))], [0.020, 0.040, 0.052, 0.040, 0.020], [0.018, 0.026, 0.032, 0.026, 0.018], out=fig.chest @ v(0, 0.4, -1), steps=20), k=0)
p.add(Part(rough(hood_, folds(0.006, 18, 9), 0.006), "cloth", CLOAK, 170, "hood"))
p.add(cowl(fig, SCARF, y=0.994, high=0.044, wide=1.02, thick=0.020, tris=300))
S = fig.at_chest(v(-0.030, 0.985, -0.085)); W = lambda *pts: [tuple(S + v(*q)) for q in pts]
for n, (pts, w) in enumerate(((((0, 0, 0), (-0.075, -0.050, -0.090), (-0.165, -0.150, -0.110), (-0.215, -0.300, -0.140), (-0.300, -0.420, -0.120), (-0.330, -0.560, -0.150)), 0.036), (((0.01, 0, -0.01), (-0.030, -0.075, -0.110), (-0.080, -0.210, -0.170), (-0.075, -0.360, -0.190), (-0.140, -0.500, -0.215)), 0.032))):
    s = scarf(W(*pts), wide=w, thick=0.0075, color=SCARF, tris=210, name=f"scarf{n}", twist=0.10, sway=0.55, phase=0.3 + 0.2 * n); f = s.field; s.paint = lambda t, f=f: (lambda a: draw(t, np.maximum(line(a - 0.955, 0.010), line(a - 0.915, 0.006)), ROSE, 1))(f.uv(t.p)[:, 0]); p.add(s)
# the rifle stands on its stock, her hand around the barrel
SIZE = 1.48; h, g = fig.hand(0, (-0.35, 0.05, 0.94), (0.94, 0, 0.35), "fist", 1.12); out = unit(v(0.050, 1, -0.055)); up = unit(np.cross(np.cross(out, unit(v(0.75, 0, 0.66))), out)); fr = frame(up, out); z = g.at[1] / SIZE - 0.232; at = g.at - fr @ v(0, 0.060 * SIZE, z * SIZE)
p.add(Part(h, "leather", DARK, 170, "hand0", 0.0028, fine=1.2, line=0.7, stroke=0.6), gun("sniper", metal=0x55546E, body=0x35324E, dark=0x1C1B28, core=ROSE, size=SIZE, tris=1.0)(floating(at, up, out), ""))
# one round
f1 = unit(v(0.30, 0.55, 0.80)); h, g = fig.hand(1, f1, (0.80, -0.45, 0.0), "card", 1.12); tip = fig.wrist[1] + f1 * 0.092; way = unit(v(0.10, 1, 0.15)); shell_ = lambda q: ((np.asarray(q, float) - tip) @ way)
p.add(Part(h, "leather", DARK, 180, "hand1", 0.0028, fine=1.3, line=0.7, stroke=0.6), Part(fuse(rod(tip - way * 0.030, tip + way * 0.030, 0.0092), rod(tip + way * 0.030, tip + way * 0.062, 0.0080, 0.0022), k=0.002), "metal", 0x8A7CA0, 80, "round", 0.0026, fine=1.5, line=0.7, paint=lambda t: draw(t, step(0.024, 0.028, shell_(t.p)), ROSE, 1)))
