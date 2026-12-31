"""Jax Hellborn, The Last Gunslinger: feet planted wide, the enormous revolver Sunbreaker held out low in his mechanical arm, his coat blown back."""
from people import *

SUN, FIRE, GOLD, COAT = 0xFFB03A, 0xFF5A24, 0xF0B050, 0x7E3A2A
fig = Figure("m", muscle=1.12, hips=(0.016, -0.018, 0), hip=(-3, -10), sway=5, turn=14, lean=2, look=(-10, -14, 4),
             hands=((0.300, 0.700, 0.075), (-0.340, 0.800, 0.210)), elbows=((1, 0.1, -0.7), (-1, -0.35, -0.4)), feet=((0.190, -0.040), (-0.150, 0.070)), toes=(38, -22), knees=((0.4, 0, 1), (-0.3, 0, 1)))
PERSON = p = Person(fig); SKIN = 0xD89A72
head = Head(fig, skin=SKIN, eyes=0xFFB43A, brows=0x241618, lip=0xA05A50, glow_eyes=0.45, brow_shape=(-0.4, 0.9), smile=0.25, stubble=0.35, jaw=1.22, gaze=(-0.004, 0)); p.add(head.part(tris=860))
def tattoo(t):
    fig.form(t)
    q = fig.chest_of(t.p); x, y = q[:, 0] + 0.052, q[:, 1] - 0.905; r = np.hypot(x, y); a = np.arctan2(y, x); rays = step(0.62, 0.30, np.abs(((a * 12 / (2 * np.pi)) % 1) - 0.5) * 2) * (r > 0.025) * (r < 0.050 + 0.008 * np.cos(a * 6)); on = np.maximum(np.maximum(line(r - 0.019, 0.0040), rays), 0) * (q[:, 2] > 0.01); draw(t, on, FIRE, 0.9)
p.add(Part(fuse(fig.throat, both(fig.trunk, half(fig.at_chest(v(0, 0.70, 0)), fig.chest @ v(0, -1, 0))), k=0.014), "skin", SKIN, 420, "torso", paint=tattoo, fine=1.4))
rng = np.random.default_rng(3); L = []
for n in range(17):
    a = np.radians(-112 + 224 * n / 16); x, z = 0.41 * np.sin(a + np.pi), 0.47 * np.cos(a + np.pi) - 0.02; low_ = 0.02 + 0.22 * max(0, z + 0.2) + rng.uniform(-0.10, 0.10); L.append(flow(rng, (x * 0.25, 1.03, z * 0.35 + 0.08), (x * 1.22 + rng.uniform(-0.05, 0.05), low_, z * 1.10), drop=(x, 0.68, z), wave=0.06, turns=1.1, out=0.12, n=6, wide=(0.07, 0.115, 0.095, 0.055, 0.010), thick=(0.04, 0.070, 0.060, 0.04, 0.010)))
L += [([(x0, 1.02, 0.22), (x1, 1.06, 0.36), (x2, 0.93, 0.44), (x3, y3, 0.40)], [0.05, 0.070, 0.055, 0.010], [0.035, 0.050, 0.040, 0.010]) for x0, x1, x2, x3, y3 in ((0.04, -0.04, -0.13, -0.20, 0.74), (0.02, -0.12, -0.24, -0.31, 0.66), (0.0, -0.20, -0.33, -0.38, 0.52), (0.08, 0.15, 0.24, 0.29, 0.72), (0.10, 0.24, 0.34, 0.37, 0.56))]
p.add(hair(head, L, 0x4A2A2E, tris=640, k=0.008)); p.add(beard(head, 0x3A2024, full=0.8, long=0.03, tris=230))

low = trousers(fig, 0x4A3440, "leather", loose=0.009, top=0.735, tris=480, crease=0.003); p.add(low)
p.add(belt(fig, 0x8A4A2A, y=0.722, wide=0.016, tris=140), belt(fig, 0x9A5630, y=0.690, wide=0.017, tilt=(-0.028, 0.016), over=0.015, name="gunbelt", tris=150))
sun = fuse(ball((0, 0, 0), (0.017, 0.017, 0.007)), plate(outline(star(0.030, 0.018, 10)), 0.006, 0.001)); p.add(Part(buckle(fig, sun, 0.722, on=low.field), "gold", GOLD, 100, "buckle", 0.0028, fine=1.4, paint=lambda t: draw(t, step(0.016, 0.012, np.linalg.norm(t.p - (sun_at := t.p.mean(0)), axis=1)), SUN, 1)))
for i in (0, 1): p.add(boot(fig, i, 0x7A3E2A, t=0.60, tris=300, paint=lambda t, i=i: draw(t, line(fig.limb_of("leg", i, t.p)[0] - 0.625, 0.008), FIRE, 1)))

# the coat's right sleeve is torn off: there's the machine
def trim(t):
    q = fig.chest_of(t.p); draw(t, line(np.abs(q[:, 0]) - 0.085 + (q[:, 1] - 0.76) * 0.05, 0.0085) * (q[:, 2] > 0) * (q[:, 1] < 0.98), FIRE, 1); u, _ = fig.limb_of("arm", 0, t.p); draw(t, np.maximum(line(u - 0.86, 0.016), line(u - 0.20, 0.010)) * (q[:, 0] > 0.12), FIRE, 1)
p.add(jacket(fig, COAT, low=0.745, high=0.995, open=0.080, spread=0.85, sleeves=(0.90, 0.20), loose=0.016, thick=0.011, collar=0.036, tris=560, paint=trim))
def edge(t): a, b = tails.field.uv(t.p).T; draw(t, np.maximum(step(0.93, 0.955, a), line(np.minimum(b, 1 - b) - 0.020, 0.016)), FIRE, 1); draw(t, step(0.30, 1.0, a) * 0.6, 0xC8502A)
tails = skirts(fig, COAT, top_=0.752, length=0.50, spread=0.15, back=0.24, gap=62, wind=(0.10, 0.05, -0.06), tris=460, paint=edge, on=low.field, start=0.018, ragged=0.25); p.add(tails)
for k in (0, 1): p.add(Part(fuse(*[ball(fig.shoulder[k] + v(*(fig.chest @ v((1 - 2 * k) * (0.010 + 0.016 * n), 0.030 - 0.020 * n, 0))), (0.056 - 0.004 * n, 0.026, 0.056 - 0.003 * n)) for n in range(3)], k=0.003), "metal", 0x9A7A6A if k else 0x8A4A30, 120, f"pad{k}", paint=lambda t: None))

# the right arm: rods, rings and two drums that turn with light
a, b, c = fig.shoulder[1], fig.elbow[1], fig.wrist[1]; U = lambda t: a + (b - a) * t; W = lambda t: b + (c - b) * t
arm = fuse(rod(U(0.05), U(1), 0.030, 0.026), ball(b, 0.036), rod(W(0), W(0.92), 0.027, 0.022), k=0.006); steel = fuse(*[move(ring((0, 0, 0), r, 0.0085), q, frame(d, (0.1, 0.2, 1))) for q, r, d in ((U(0.28), 0.040, b - a), (U(0.86), 0.034, b - a), (W(0.16), 0.036, c - b), (W(0.88), 0.032, c - b))], k=0.002)
p.add(Part(arm, "metal", 0x6A5A72, 200, "arm"), Part(steel, "metal", 0xC8A890, 260, "rings", 0.0034))
def drum(t): q = fig.limb_of("arm", 1, t.p); draw(t, step(0.35, 0.60, np.abs(((q[1] / 45) % 1) - 0.5) * 2), SUN, 1)
p.add(Part(fuse(rod(U(0.40), U(0.74), 0.045), k=0), "metal", 0x8A3A20, 90, "drum1", paint=drum), Part(fuse(rod(W(0.32), W(0.74), 0.042), k=0), "metal", 0x8A3A20, 90, "drum2", paint=drum))
left, _ = fig.hand(0, (0.10, -1, 0.12), (-1, 0, 0), "fist", 1.05); right, g = fig.hand(1, (-0.42, -0.10, 1), (0.95, -0.1, 0.40), "trigger", 1.15)
p.add(Part(left, "leather", 0x5A3428, 170, "hand0", 0.0030, fine=1.2), Part(right, "metal", 0xB89A8A, 190, "hand1", 0.0030, fine=1.2))
gun = revolver(size=2.35, long=1.25, fat=1.35, metal=0xC0A690, core=SUN, gold=GOLD, grip=0x6A3020, tris=(230, 72, 50)); p.add(gun(g.place, "1"))
