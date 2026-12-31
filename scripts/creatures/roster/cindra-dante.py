"""Dante Wildfire, a racer: low over the bars of a hover bike of black plates and burning cracks, sleeves rolled up over his tattoos, one leg a machine."""
from people import *

SUN, HOT, WHITE, RUST, STEEL, DARK, JACKET, SKIN = 0xFFB030, 0xFF5420, 0xFFE8A8, 0x8A3020, 0x5C5054, 0x2C2228, 0x3E2C32, 0xB87A54
YAW = 40; both_ = (1, -1)
fig = Figure("m", muscle=1.14, hips=(0, -0.030, -0.185), hip=(0, 0), lean=33, turn=-8, sway=2, look=(3, -30, -5), hands=((0.195, 0.690, 0.245), (-0.195, 0.690, 0.245)), elbows=((1, 0.15, -0.1), (-1, 0.15, -0.1)), feet=((0.165, -0.130), (-0.165, -0.130)), lift=(0.180, 0.180), toes=(10, -10), knees=((0.42, 0.45, 1), (-0.42, 0.45, 1)))
PERSON = p = Person(fig, rim="cindra", side=-1)

def swing(person, yaw, look):
    """Turns the finished thing around y, with its paint, its hair and how it sways. `look` is where the portraits look."""
    m = turn(0, yaw, 0)
    for q in person.parts:
        q.field = move(q.field, by=m)
        if q.paint:
            def painted(t, old=q.paint): a, b = t.p, t.n; t.p, t.n = a @ m, b @ m; old(t); t.p, t.n = a, b
            q.paint = painted
        if q.sway: q.sway = lambda x, y, z, old=q.sway: old(*(np.stack([x, y, z], 1) @ m).T)
        if q.guide is not None: q.guide.at, q.guide.way = q.guide.at @ m.T, q.guide.way @ m.T
    person.figure = type("Look", (), {"hat": lambda self, _: m @ v(*look)})()

def hull(points, wide=0.0):
    """The hard-edged body around points. With `wide` each is there on both sides."""
    from scipy.spatial import ConvexHull
    q = np.array([(k * x, y, z) for x, y, z in points for k in both_] if wide else points, float); e = np.unique(np.round(ConvexHull(q).equations, 5), axis=0).astype(F)
    return Field(lambda a: (a @ e[:, :3].T + e[:, 3]).max(1).astype(F), v(*q.min(0)) - 0.002, v(*q.max(0)) + 0.002)

head = Head(fig, skin=SKIN, eyes=0xA8683A, brows=0x1C1014, lip=0x96584C, brow_shape=(0.2, 1.0), smile=0.7, stubble=0.55, wide=0.99, jaw=1.14, chin=1.28, cheek=1.05, nose=1.06, bridge=1.20, eye=0.92, open=0.60, tilt=0.010, marks=lambda t, q: (draw(t, line(q[:, 1] - 0.565 - (q[:, 0] + 0.16) * 0.8, 0.0065) * (np.abs(q[:, 0] + 0.17) < 0.030) * (q[:, 2] > 0), SKIN), draw(t, step(0.020, 0.014, np.hypot(q[:, 1] - 0.355, q[:, 2] + 0.045)) * (np.abs(q[:, 0]) > 0.33), SUN))); p.add(head.part(tris=780))
def lock(*pts, wide=0.10): n = len(pts); w = np.interp(np.linspace(0, 1, n), [0, 0.35, 0.7, 1], [0.6, 1.1, 0.95, 0.06]) * wide; return (list(pts), list(w), list(w * 0.42 + 0.003))
L = [lock((x * 0.5, 1.00, 0.24), (x * 0.9, 1.13 + u, 0.12), (x * 1.15, 1.10 + u, -0.20), (x * 1.3, 0.94 + u, -0.52), (x * 1.5, 0.86 + u * 2, -0.78), wide=0.115) for x, u in ((-0.20, -0.02), (-0.02, 0.05), (0.18, -0.01))] + [lock((0.02, 1.02, 0.22), (-0.10, 1.10, 0.34), (-0.24, 0.98, 0.40), (-0.33, 0.76, 0.35), wide=0.080), lock((-0.10, 0.98, -0.30), (-0.16, 0.82, -0.50), (-0.18, 0.62, -0.60), (-0.20, 0.46, -0.72), wide=0.115), lock((0.10, 0.98, -0.30), (0.14, 0.82, -0.50), (0.14, 0.60, -0.62), (0.12, 0.40, -0.70), wide=0.115)]
def fade(t): q = head.inside(t.p); draw(t, step(0.24, 0.30, np.abs(q[:, 0])) * step(0.84, 0.74, q[:, 1]) * 0.60, 0x6E4638)
p.add(short(head, 0x32222A, top=0.10, front=0.08, side=0.016, back=0.05, flow="back", wild=0.4, many=6, groove=0.018, nape=0.26, locks=L, tips=0x7A3428, tris=560, paint=fade, sway=lambda x, y, z: 0.20 * smooth(-0.02, -0.14, z - fig.chin[2])))

# tattoos from the elbows to the gloves, a racing jacket with armor on it, open at the chest
def ink(t):
    for i in both_:
        n = 0 if i > 0 else 1; u, a = fig.limb_of("arm", n, t.p); on = (t.p[:, 0] * i > 0.10) * (u > 0.42) * (u < 0.96); w = a / 360; draw(t, on * np.maximum(line(((u * 8 + 0.8 * np.abs(((w * 4) % 1) - 0.5)) % 1) - 0.5, 0.15), line(((w * 4) % 1) - 0.5, 0.05)), 0x3A2028); draw(t, on * line(u - 0.90, 0.008), HOT, 0.9)
p.add(bare(fig, head, arms=(1.0, 1.0), low=0.76, tris=400, paint=ink, fine=1.3), top(fig, 0x241C20, "cloth", low=0.725, high=0.925, loose=0.007, tris=160, crease=0.004))
def race(t):
    q = fig.chest_of(t.p); x, y, z = q.T; draw(t, line(np.abs(x) - 0.112, 0.010) * (z > 0) * (y < 0.94), 0xB8A08A); draw(t, line(np.abs(np.abs(x) - 0.026 - np.maximum(y - 0.86, 0) * 0.25), 0.006) * (z < 0) * (y > 0.77), HOT, 1)
p.add(jacket(fig, JACKET, "leather", low=0.752, high=0.990, open=0.058, spread=1.15, sleeves=(0.43, 0.43), loose=0.018, thick=0.012, collar=0, cuff=0.012, tris=480, crease=0.006, paint=race), collar(fig, JACKET, high=0.056, flare=0.030, gap=50, trim=SUN, tris=120))
p.add(pauldron(fig, 1, RUST, 1.05, layers=2, trim=SUN, up=1.0), pauldron(fig, 0, STEEL, 0.92, layers=1, up=0.9), plating(fig, [(0, 0.985), (0.060, 0.975), (0.072, 0.900), (0.040, 0.835), (0, 0.820)], RUST, front=False, on=grow(fig.trunk, 0.026), loose=0.004, thick=0.018, ridge=0.012, tris=110, name="hump", trim=SUN))
low = trousers(fig, 0x36262C, "leather", loose=0.010, top=0.735, to=0.80, tris=360, crease=0.006); low.field = cut(low.field, both(grow(fig.leg[1], 0.035), fig.slice("leg", 1, 0.12, 1.0))); p.add(low, belt(fig, 0x4A2A20, y=0.722, wide=0.016, tris=120))
p.add(guard(fig, "leg", 0, 0.40, 0.62, RUST, face=70, span=66, taper=(0.7, 0.5), loose=0.014, thick=0.011, ridge=0.014, trim=SUN), combat(fig, 0, 0x3A2826, t=0.70, chunky=1.2, plate=STEEL, tris=390))
# the leg he lost
a, b, c = fig.hipjoint[1], fig.knee[1], fig.ankle[1]; U = lambda t: v(*(a + (b - a) * t)); X = lambda t: v(*(b + (c - b) * t)); hip_way = unit(np.cross(unit(b - a), unit(c - b)))
p.add(Part(fuse(rod(U(0.12), U(1), 0.036, 0.026), rod(X(0), X(1), 0.024, 0.020), *[rod(U(0.24) + v(*(hip_way * 0.040 * k)), U(0.98) + v(*(hip_way * 0.034 * k)), 0.0125) for k in both_], *[move(ring((0, 0, 0), r, 0.0105), q, frame(d, (0.1, 0.2, 1))) for q, r, d in ((U(0.20), 0.062, b - a), (X(0.86), 0.030, c - b))], k=0.003), "metal", 0x4A4046, 220, "steel", 0.0038))
def knee(t): r = np.linalg.norm((t.p - b) - ((t.p - b) @ hip_way)[:, None] * hip_way, axis=1); draw(t, line(r - 0.024, 0.006), SUN, 1)
p.add(Part(move(lathe([(0, -0.044), (0.036, -0.044), (0.048, -0.030), (0.048, 0.030), (0.036, 0.044), (0, 0.044)], 0.003), b, frame(hip_way, (0, 0, 1))), "metal", RUST, 110, "knee", 0.0036, paint=knee), guard(fig, "leg", 1, 0.16, 0.42, STEEL, face=60, span=74, taper=(0.9, 0.6), loose=0.004, thick=0.010, ridge=0.012, trim=HOT), guard(fig, "leg", 1, 0.58, 0.90, RUST, face=70, span=88, taper=(1, 0.8), loose=0.004, thick=0.010, ridge=0.012), combat(fig, 1, 0x3A2E30, "metal", t=0.90, chunky=1.2, tris=330))

# the bike: a blade of black plates, no wheels, two plates of fire under it
def cracks(t):
    x, y, z = t.p.T; d = line(y - 0.470 - z * 0.30, 0.0055) * (z > -0.02); d = np.maximum(d, line(y - 0.545 - z * 0.12, 0.0050) * (z < -0.16)); draw(t, d * (np.abs(x) > 0.03), HOT, 1); draw(t, step(0.012, 0.0, np.abs(np.abs(x) - 0.040)) * (t.n[:, 1] > 0.5) * (z > 0.0) * (z < 0.30) * 0.9, RUST)
body = hull([(0.030, 0.470, 0.640), (0.050, 0.700, 0.330), (0.062, 0.680, 0.080), (0.080, 0.560, 0.300), (0.084, 0.590, 0.040), (0.070, 0.560, -0.080), (0.060, 0.380, 0.340), (0.066, 0.360, -0.040)], 1)
seat = hull([(0.060, 0.600, 0.000), (0.075, 0.560, -0.060), (0.066, 0.574, -0.320), (0.050, 0.600, -0.360), (0.050, 0.440, -0.300), (0.056, 0.420, 0.000)], 1); tail_ = hull([(0.056, 0.610, -0.300), (0.030, 0.780, -0.640), (0.012, 0.800, -0.700), (0.060, 0.540, -0.360), (0.040, 0.640, -0.600), (0.050, 0.470, -0.300)], 1)
p.add(Part(fuse(body, seat, tail_, k=0.0), "suit", DARK, 260, "body", 0.0042, paint=cracks))
def fair(t): x, y, z = t.p.T; draw(t, line(y - 0.500 - z * 0.42, 0.0070) * (z > 0.02), SUN, 1); draw(t, (np.abs((((z - y * 0.6) / 0.050) % 1) - 0.5) < 0.24) * (z < 0.10) * (z > -0.05) * (y < 0.56) * 1.0, 0xC09A70)
p.add(Part(fuse(*[hull([(k * 0.086, 0.655, 0.280), (k * 0.030, 0.485, 0.655), (k * 0.118, 0.575, 0.180), (k * 0.112, 0.500, 0.380), (k * 0.126, 0.480, 0.060), (k * 0.110, 0.420, 0.240), (k * 0.050, 0.400, 0.480), (k * 0.050, 0.600, 0.100), (k * 0.105, 0.590, -0.040), (k * 0.050, 0.450, -0.020), (k * 0.085, 0.430, 0.020)]) for k in both_]), "suit", RUST, 200, "fairing", 0.0040, paint=fair, fine=1.2))
CORE = v(0, 0.325, -0.030)
def works(t): x, y, z = t.p.T; draw(t, line(((y * 30) % 1) - 0.5, 0.15) * (np.abs(z + 0.030) > 0.082), 0x120C10); r = np.hypot(y - CORE[1], z - CORE[2]); an = np.arctan2(y - CORE[1], z - CORE[2]); s = np.abs(x) > 0.085; draw(t, (r < 0.066) * s * 1.0, 0x181014); draw(t, (r < 0.058) * (r > 0.020) * (np.abs(((an / 6.2832 * 7 + r * 9) % 1) - 0.5) < 0.24) * s, SUN, 1); draw(t, (r < 0.015) * s * 1.0, WHITE, 1)
p.add(Part(fuse(hull([(0.090, 0.430, 0.100), (0.098, 0.400, -0.180), (0.098, 0.260, 0.120), (0.092, 0.220, -0.140), (0.060, 0.190, 0.060), (0.060, 0.190, -0.080), (0.070, 0.440, -0.220)], 1), move(lathe([(0, -0.112), (0.072, -0.112), (0.080, -0.100), (0.080, 0.100), (0.072, 0.112), (0, 0.112)], 0.003), CORE, turn(0, 0, 90)), k=0.0), "metal", 0x4C4246, 200, "engine", 0.0040, paint=works, fine=1.3))
def fork(t): x, y, z = t.p.T; draw(t, line(z - 0.505 + (y - 0.32) * 0.62, 0.0050) * (y > 0.20) * (np.abs(x) > 0.09), HOT, 1)
p.add(Part(fuse(*[hull([(k * a, y, z) for a in (0.078, 0.108) for y, z in ((0.560, 0.330), (0.520, 0.430), (0.260, 0.640), (0.170, 0.640), (0.170, 0.520), (0.330, 0.400))]) for k in both_]), "metal", STEEL, 130, "fork", 0.0038, paint=fork))
def lift_(t): draw(t, (t.n[:, 1] < -0.6) * 1.0, SUN, 1); draw(t, line(t.p[:, 1] - 0.120, 0.008), HOT, 1)
p.add(Part(fuse(hull([(0.096, 0.215, 0.520), (0.090, 0.205, 0.690), (0.060, 0.225, 0.760), (0.100, 0.120, 0.500), (0.086, 0.110, 0.680), (0.050, 0.120, 0.740), (0.070, 0.085, 0.540), (0.060, 0.085, 0.660)], 1), hull([(0.120, 0.215, -0.140), (0.130, 0.225, -0.420), (0.124, 0.120, -0.120), (0.130, 0.120, -0.400), (0.086, 0.085, -0.170), (0.086, 0.085, -0.360), (0.060, 0.300, -0.300)], 1)), "metal", 0x4C4246, 170, "plates", 0.0040, paint=lift_))
for n, (z, w, l) in enumerate(((0.600, 0.050, 0.060), (-0.265, 0.070, 0.085))): p.add(Part(fuse(*[strand([(x * w, 0.092, z + d), (x * w * 1.1, 0.055, z + d * 1.2), (x * w * 1.3, 0.010 + 0.012 * (j % 2), z + d * 1.5 - 0.02)], [0.024, 0.020, 0.003], [0.016, 0.013, 0.003], out=[(0, 0, 1)] * 3, steps=6) for j, (x, d) in enumerate(((-0.8, -l), (0.8, -l * 0.8), (0, 0), (-0.8, l * 0.8), (0.8, l)))], k=0.004), "neon", SUN, 110, f"push{n}", 0.0034, glow=1, line=0.4, mode=1, phase=0.4 * n, sway=lambda x, y, z: 0.25 * smooth(0.08, 0.02, y), paint=lambda t: draw(t, step(0.075, 0.030, t.p[:, 1]), HOT, 1)))
# bars, a screen of light, and a headlamp that is only a slit
p.add(Part(fuse(rod((0, 0.690, 0.285), (0, 0.735, 0.290), 0.020), *[rod((0, 0.735, 0.290), (k * 0.110, 0.742, 0.290), 0.0110) for k in both_], *[rod((k * 0.110, 0.742, 0.290), (k * 0.255, 0.732, 0.280), 0.0120) for k in both_], k=0.004), "metal", STEEL, 110, "bars", 0.0036)); p.add(Part(hull([(0.050, 0.690, 0.350), (0.070, 0.690, 0.330), (0.052, 0.790, 0.270), (0.040, 0.790, 0.262), (0.030, 0.660, 0.420)], 1), "metal", 0x20161C, 60, "screen", 0.0034, paint=lambda t: draw(t, line(t.p[:, 1] - 0.700 - np.abs(t.p[:, 0]) * 0.4, 0.0055) * (t.n[:, 2] > 0), SUN, 1)))
p.add(Part(fuse(*[hull([(k * x, y, z) for x, y, z in ((0.020, 0.520, 0.610), (0.064, 0.552, 0.510), (0.020, 0.500, 0.640), (0.066, 0.528, 0.530), (0.030, 0.510, 0.560))]) for k in both_]), "neon", WHITE, 50, "lamp", 0.0030, glow=1, line=0.5))
# exhausts as thick as a leg, with fire in them
for n, k in enumerate(both_):
    s, e = v(k * 0.120, 0.360, -0.180), v(k * 0.165, 0.470, -0.560); w = unit(e - s); m = frame(w, (0, 1, 0)); six = [(math.cos(g) * r, math.sin(g) * r) for r in (1,) for g in np.radians(np.arange(0, 360, 60))]
    loft = lambda t0, t1, r0, r1: hull([tuple(s + (e - s) * t + (m @ v(x * r, 0, y * r))) for t, r in ((t0, r0), (t1, r1)) for x, y in six]); inv = lambda t, s=s, m=m: (np.asarray(t.p, float) - s) @ m
    pipe = cut(fuse(loft(-0.10, 0.62, 0.040, 0.062), loft(0.62, 1.00, 0.074, 0.084), loft(0.30, 0.38, 0.066, 0.066)), rod(e - w * 0.060, e + w * 0.10, 0.060))
    p.add(Part(pipe, "metal", STEEL, 150, f"exhaust{n}", 0.0040, fine=1.2, paint=lambda t, inv=inv, long=float(np.linalg.norm(e - s)): (draw(t, (np.hypot(inv(t)[:, 0], inv(t)[:, 2]) < 0.063) * (inv(t)[:, 1] > long * 0.80), SUN, 1), draw(t, step(0.45, 1.0, inv(t)[:, 1] / long) * 0.55, 0x9A3A20), draw(t, (np.abs(((inv(t)[:, 1] / 0.030) % 1) - 0.5) < 0.13) * (inv(t)[:, 1] > long * 0.66) * (inv(t)[:, 1] < long * 0.92), HOT, 1))))
    fire = fuse(*[strand([e - w * 0.05 + v(dx, dy, 0) * 0.4, e + w * 0.05 + v(dx, dy, 0), e + w * l + v(dx, dy + 0.02, 0) * 1.4], [0.040, 0.036, 0.003], steps=9) for dx, dy, l in ((0, 0, 0.215), (0.026, 0.020, 0.125), (-0.024, -0.020, 0.150))], k=0.010)
    p.add(Part(fire, "neon", SUN, 80, f"flame{n}", glow=1, line=0.4, phase=0.4 * n, sway=lambda x, y, z: 0.35 * smooth(-0.56, -0.76, z), paint=lambda t, e=e, w=w: draw(t, step(0.03, 0.15, (t.p - e) @ w), HOT, 1)))
for i in (0, 1): f, g = fig.hand(i, (0.10 * (1 - 2 * i), -0.35, 1), (0, -1, -0.3), "fist", 1.10); p.add(Part(f, "leather", 0x2A2024, 170, f"hand{i}", 0.0030, line=0.7, fine=1.2))
swing(p, YAW, fig.hat((0, 0.5, 0)))
HEIGHT = 1.30
TURN = 0.0
SHOT = 0.12
