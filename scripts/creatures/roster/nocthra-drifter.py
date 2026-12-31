"""The Neon Drifter, who fought for three armies and kept a piece of each: rust, navy and olive plates under a torn cloak, an old revolver held low, and at his neck a shard that glows for no reason he knows."""
from people import *
from scipy.ndimage import gaussian_filter1d, maximum_filter1d

GLOW, CLOAK, CLOTH, DARK = 0xD070FF, 0x4C3660, 0x322E3E, 0x201D2A
fig = Figure("m", muscle=1.10, hips=(0.018, -0.022, 0), hip=(-6, -14), sway=7, turn=20, lean=6, look=(6, -20, 5), shoulders=1.03, neck=0.82, hands=((0.225, 0.700, 0.120), (-0.300, 0.665, 0.140)), elbows=((1, -0.1, -0.5), (-1, 0.1, -0.7)), feet=((0.140, -0.050), (-0.145, 0.085)), toes=(34, -20), knees=((0.35, 0, 1), (-0.3, 0, 1)))
PERSON = p = Person(fig, rim="nocthra", side=-1); SKIN = 0xB98468
def scar(t, q): x, y, z = q.T; draw(t, line(x + 0.150 + (y - 0.45) * 0.30, 0.0080) * (y > 0.27) * (y < 0.66) * (np.abs(y - 0.474) > 0.040) * (z > 0), 0xE0AC98); draw(t, line(x - 0.030 + (y - 0.17) * 0.3, 0.0060) * (y > 0.12) * (y < 0.235) * (z > 0), 0xDCA898)
head = Head(fig, skin=SKIN, eyes=0xB8A0E8, brows=0x1E1620, lip=0x8C5850, wide=1.0, jaw=1.16, chin=1.20, cheek=1.12, nose=1.28, bridge=1.25, lips=0.76, eye=0.86, open=0.54, brow_shape=(-0.2, 0.9), stubble=0.55, old=0.35, glow_eyes=0.15, marks=scar); p.add(head.part(tris=840))
# pushed back with the hand, never combed, down to the collar
L = [([(x * 0.8, 0.86, 0.40), (x * 0.9, 1.10, 0.28), (x * 1.0, 1.13, -0.12), (x * 1.25, 0.82, -0.52), (x * 1.5, y, -0.60)], [0.045, 0.095, 0.115, 0.11, 0.008], [0.03, 0.06, 0.06, 0.055, 0.010]) for x, y in ((-0.26, 0.34), (-0.09, 0.22), (0.09, 0.30), (0.26, 0.20))]
for k, y in ((1, 0.12), (-1, 0.04)): L += [([(0.34 * k, 0.74, 0.27), (0.43 * k, 0.86, 0.06), (0.47 * k, 0.62, -0.26), (0.44 * k, y, -0.36)], [0.035, 0.085, 0.10, 0.008], [0.025, 0.05, 0.05, 0.010]), ([(0.20 * k, 0.60, -0.46), (0.24 * k, 0.34, -0.52), (0.30 * k, y - 0.02, -0.46)], [0.09, 0.10, 0.008], [0.05, 0.05, 0.010])]
L += [([(-0.10, 0.92, 0.38), (-0.19, 0.97, 0.50), (-0.27, 0.76, 0.48), (-0.265, 0.56, 0.42)], [0.030, 0.050, 0.040, 0.005], [0.025, 0.035, 0.028, 0.006]), ([(0.02, 0.92, 0.40), (-0.02, 1.0, 0.52), (-0.10, 0.82, 0.52), (-0.13, 0.68, 0.46)], [0.030, 0.045, 0.034, 0.005], [0.025, 0.035, 0.028, 0.006])]
p.add(short(head, 0x3E3040, top=0.10, front=0.05, side=0.05, back=0.09, flow="back", wild=0.9, many=9, groove=0.030, nape=0.16, tris=660, locks=L))
p.add(Part(fuse(fig.throat, both(fig.trunk, ball(fig.at_chest(v(0, 0.950, 0.03)), (0.062, 0.095, 0.095))), k=0.014), "skin", SKIN, 170, "neck", paint=fig.form))
p.add(top(fig, CLOTH, "cloth", low=0.725, high=1.012, loose=0.009, tris=280, crease=0.006, cutter=[move(plate(outline([(-0.040, 1.10), (0.050, 1.10), (0.006, 0.900)]), 0.3), fig.at_chest(v(0, 0, 0.16)), fig.chest), ball(fig.at_chest(v(0.115, 0.975, -0.01)), (0.070, 0.085, 0.085))]), sleeve(fig, 1, CLOTH, "cloth", t1=0.90, loose=0.015, tris=230, crease=0.007), sleeve(fig, 0, CLOTH, "cloth", t0=0.46, t1=0.90, loose=0.015, tris=130, crease=0.007))
# what three armies left him
def worn(t): n = noise(t.p * 60, 8); draw(t, step(0.73, 0.77, n) * 0.6, 0x7A7890)
J = grow(fig.trunk, 0.010); p.add(plating(fig, [(-0.106, 0.945), (-0.052, 0.962), (0.010, 0.888), (0.080, 0.850), (0.076, 0.795), (0, 0.775), (-0.090, 0.800)], 0x35405E, on=J, mirrored=False, loose=0.004, thick=0.013, ridge=0.008, tris=150, name="chest", paint=worn), pauldron(fig, 1, 0x5E3830, 1.06, layers=3, up=1.15, trim=None, paint=lambda t, x, y, z: (worn(t), draw(t, line(np.abs(z) - 0.012, 0.004) * (x > 0.01), 0xB8A898))), guard(fig, "arm", 1, 0.60, 0.90, 0x454C3E, face=15, span=100, taper=(1, 0.8), loose=0.018, thick=0.010, ridge=0.008, paint=worn), guard(fig, "arm", 0, 0.60, 0.92, 0x5E3830, face=30, span=110, taper=(1, 0.8), loose=0.018, thick=0.010, ridge=0.008, paint=worn))
p.add(cargo(fig, 0x363246, to=0.80, pocket=0x403A50), guard(fig, "leg", 1, 0.42, 0.575, 0x35405E, span=66, taper=(0.6, 0.5), loose=0.015, thick=0.009, ridge=0.014, paint=worn), guard(fig, "leg", 1, 0.08, 0.36, 0x454C3E, face=30, span=58, taper=(0.9, 0.6), loose=0.020, thick=0.010, ridge=0.012, paint=worn))
for i in (0, 1): p.add(combat(fig, i, 0x3A3036, t=0.68 + 0.04 * i, chunky=1.15, plate=0x454C3E if i == 0 else None))
p.add(belt(fig, 0x4A3230, y=0.722, wide=0.018, tris=140, on=grow(fig.trunk, 0.010)), belt(fig, 0x5A3E38, y=0.690, wide=0.014, tilt=(0.026, 0.014), over=0.024, name="gunbelt", tris=140), pouch(fig, -40, 0.688, 0x4A3638, (0.046, 0.052, 0.030), on=grow(fig.body, 0.018)), pouch(fig, -72, 0.695, 0x4A3638, (0.046, 0.052, 0.030), on=grow(fig.body, 0.018)))
# the cloak lies over his left shoulder and is pinned under the right arm
def drape(body, hem, a0, a1, top_, neck=0.060, off=0.037, count=25, rows=9, flare=0.05, wave=0.012, thick=0.008):
    """A cloth that lies over a shoulder and hangs from where it reaches furthest, from the angle a0 to a1 (0 is in front, 90 his left)."""
    angles = np.radians(np.linspace(a0, a1, count)); mid = fig.at_chest(v(0, 0.985, -0.010)); ys = np.linspace(0, 1, 90); R, Y = [], []
    for a in angles:
        y0 = mid[1] + top_(math.degrees(a)); y = y0 + (hem(math.degrees(a)) - y0) * ys; r = np.linspace(0, 0.40, 130); P = (mid * v(1, 0, 1) + v(math.sin(a), 0, math.cos(a)) * r[None, :, None] + np.array([0, 1, 0]) * y[:, None, None]).reshape(-1, 3).astype(np.float32); on = (body(P) < off).reshape(90, 130); far = np.maximum(np.where(on.any(1), r[129 - on[:, ::-1].argmax(1)], 0), neck)
        for n in range(1, 90): far[n] = max(far[n], far[n - 1] - 0.0010)
        R.append(far); Y.append(y)
    R = gaussian_filter1d(gaussian_filter1d(maximum_filter1d(np.array(R), 5, axis=0, mode="nearest"), 1.9, axis=0, mode="nearest"), 1.6, axis=1, mode="nearest"); grid = np.zeros((rows, count, 3))
    for j, a in enumerate(angles):
        y = Y[j]; r = R[j] + flare * ys ** 1.5 * (0.6 + 0.8 * max(0, -math.cos(a))) + wave * math.sin(j * 1.9) * ys ** 0.8; long = np.concatenate([[0], np.cumsum(np.hypot(np.diff(r), np.diff(y)))]); at = np.linspace(0, long[-1], rows); rr, yy = np.interp(at, long, r), np.interp(at, long, y); grid[:, j] = np.stack([mid[0] + math.sin(a) * rr, yy, mid[2] + math.cos(a) * rr], 1)
    return sheet(grid, thick)
frame_ = fuse(fig.trunk, both(fig.arm[0], fig.slice("arm", 0, -0.35, 0.56)), k=0.04); tear = lambda d: 0.050 * abs(math.sin(d * 0.21)) + 0.035 * abs(math.sin(d * 0.083 + 1))
cloth = drape(frame_, lambda d: (0.66 if d < 60 else 0.66 - 0.0034 * (min(d, 170) - 60)) + tear(d), 30, 236, lambda d: 0.066 - 0.050 * smooth(60, 26, d) - 0.10 * smooth(195, 236, d))
def weather(t):
    a, b = cloth.uv(t.p).T; mid = fig.at_chest(v(0, 0.85, 0)); inside = ((t.p - mid) * t.n * v(1, 0, 1)).sum(1) < 0; draw(t, inside * 0.85, 0x2A2236); draw(t, step(0.62, 1.0, a + 0.25 * (noise(t.p * 24, 3) - 0.5)) * 0.55, 0x33283E); draw(t, (line(a - 0.86, 0.008) + line(a - 0.82, 0.004)) * (1 - inside) * (noise(t.p * 40, 5) > 0.36), 0xB890D0); draw(t, step(0.988, 0.994, a), 0x9A86AA)
p.add(Part(rough(cloth, folds(0.004, 16, 5), 0.004), "cloth", CLOAK, 620, "cloak", 0.0044, thin=0.0054, paint=weather, sway=lambda x, y, z: 0.30 * np.clip((0.85 - y) / 0.6, 0, 1) ** 1.6, phase=0.5))
p.add(cowl(fig, CLOAK, y=0.994, high=0.040, wide=1.06, thick=0.022, tris=260), Part(buckle(fig, plate(outline([(0.021 * math.sin(a), 0.021 * math.cos(a)) for a in np.arange(6) * math.pi / 3]), 0.012, 0.003), 0.945, 0.068, out=0.006, on=fuse(fig.trunk, cloth), chest=True), "metal", 0x7A7488, 50, "clasp", 0.0030))
# the shard on its cord
cord = [fig.at_chest(v(x, y, 0.16)) for x, y in ((-0.046, 0.985), (-0.028, 0.935), (-0.004, 0.905), (0.020, 0.935), (0.040, 0.985))]; N = fuse(fig.trunk, fig.throat, J, k=0.01)
p.add(strap(fig, cord, 0.0036, 0.0030, 0x14101A, over=0.024, on=N, tris=60, name="cord"), Part(buckle(fig, plate(outline([(0.003, 0.032), (0.017, 0.010), (0.007, -0.040), (-0.013, -0.014), (-0.014, 0.015)]), 0.014, 0.003), 0.878, -0.004, out=0.052, on=N, chest=True), "neon", GLOW, 50, "shard", 0.0026, glow=1, fine=1.4))
p.add(hold(fig, 1, gun("revolver", metal=0x4E4A5C, body=0x2E2A38, dark=0x4A2E2A, core=GLOW, size=1.45), (-0.18, -0.55, 0.82), (0, 1, 0.6), glove=DARK, size=1.10)[0])
h, _ = fig.hand(0, (-0.75, -0.35, 0.55), (-0.45, -0.3, -0.8), "fist", 1.08); p.add(Part(h, "leather", DARK, 170, "hand0", 0.0030, fine=1.1, line=0.7))
