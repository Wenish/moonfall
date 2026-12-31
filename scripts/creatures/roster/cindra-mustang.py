"""Chrome Mustang, a war horse built in a workshop: hard plates of rust and black steel over pistons, a face like a blade, a mane that burns. Nobody rides it."""
from people import *

HOT, SUN, WHITE, RUST, STEEL, DARK = 0xFF4A1C, 0xFFB02C, 0xFFE8A8, 0x84301F, 0x5A4E52, 0x2C2328
PERSON = p = Person(rim="cindra", side=-1); both_ = (1, -1); YAW = 42

def swing(person, yaw, look):
    """Turns the finished thing around y, with its paint, its hair and how it sways. `look` is where the portraits look."""
    m = turn(0, yaw, 0)
    for q in person.parts:
        q.field = move(q.field, by=m)
        if q.paint:
            def painted(t, old=q.paint): a, b = t.p, t.n; t.p, t.n = a @ m, b @ m; old(t); t.p, t.n = a, b
            q.paint = painted
        if q.sway: q.sway = lambda x, y, z, old=q.sway: old(*(np.stack([x, y, z], 1) @ m).T)
    person.figure = type("Look", (), {"hat": lambda self, _: m @ v(*look)})()

def hull(points, wide=0.0):
    """The hard-edged body around points. With `wide` each is there on both sides."""
    from scipy.spatial import ConvexHull
    q = np.array([(k * x, y, z) for x, y, z in points for k in both_] if wide else points, float); e = np.unique(np.round(ConvexHull(q).equations, 5), axis=0).astype(F)
    return Field(lambda a: (a @ e[:, :3].T + e[:, 3]).max(1).astype(F), v(*q.min(0)) - 0.002, v(*q.max(0)) + 0.002)

def beam(a, b, one, two, side=(1, 0, 0), cut_=0.55):
    """A plate-like piece from one place to another: (half width, half depth) at both ends, with cut corners."""
    a, b = np.array(a, float), np.array(b, float); d = unit(b - a); s = unit(np.array(side) - d * (np.array(side) @ d)); t = np.cross(d, s); pts = []
    for c, (w, h) in ((a, one), (b, two)): pts += [c + s * x * w + t * y * h for x, y in ((1, cut_), (1, -cut_), (-1, cut_), (-1, -cut_), (cut_, 1), (-cut_, 1), (cut_, -1), (-cut_, -1))]
    return hull(pts)

# the frame: a dark barrel with a furnace behind its ribs
def ribs(t):
    x, y, z = t.p.T; draw(t, (np.abs((((z + y * 0.35) / 0.052) % 1) - 0.5) < 0.17) * (z > -0.150) * (z < 0.090) * (y > 0.665) * (y < 0.775) * (np.abs(x) > 0.05), HOT, 1); draw(t, (np.abs((((z + y * 0.35) / 0.052) % 1) - 0.5) < 0.05) * (z > -0.150) * (z < 0.090) * (y > 0.690) * (y < 0.755) * (np.abs(x) > 0.05), WHITE, 1)
p.add(Part(fuse(hull([(0.045, 0.840, 0.200), (0.045, 0.835, -0.330), (0.108, 0.770, 0.160), (0.104, 0.770, -0.300), (0.100, 0.660, 0.180), (0.092, 0.690, -0.280), (0.045, 0.600, 0.200), (0.040, 0.640, -0.220), (0.050, 0.720, -0.420), (0.055, 0.760, 0.300)], 1)), "metal", 0x40363C, 220, "barrel", 0.0042, paint=ribs))
def worn(t, much=0.75): draw(t, step(0.60, 0.68, noise(t.p * [30, 14, 30], 3)) * step(0.45, 0.6, noise(t.p * 90, 5)) * much * 0.45, DARK)
def chest(t): x, y, z = t.p.T; worn(t); draw(t, line(y - 0.760 + (z - 0.20) * 0.5, 0.0050) * (np.abs(x) > 0.105), 0x140C10)
p.add(Part(fuse(*[hull([(k * x, y, z) for x, y, z in ((0.048, 0.885, 0.215), (0.060, 0.880, 0.080), (0.140, 0.810, 0.220), (0.146, 0.800, 0.110), (0.158, 0.700, 0.230), (0.150, 0.660, 0.130), (0.120, 0.590, 0.235), (0.060, 0.600, 0.180), (0.060, 0.800, 0.300), (0.100, 0.650, 0.300))]) for k in both_]), "suit", RUST, 170, "shoulders", 0.0040, paint=chest, fine=1.2))
p.add(Part(hull([(0.0, 0.860, 0.330), (0.052, 0.850, 0.290), (0.080, 0.760, 0.310), (0.0, 0.740, 0.385), (0.060, 0.640, 0.300), (0.0, 0.600, 0.310), (0.040, 0.700, 0.200)], 1), "suit", DARK, 80, "prow", 0.0040, paint=lambda t: draw(t, np.maximum(step(0.018, 0.012, np.abs(t.p[:, 0]) + np.abs(t.p[:, 1] - 0.755) * 0.40) * (t.p[:, 2] > 0.3), 0), SUN, 1)))
def rump(t): x, y, z = t.p.T; worn(t); draw(t, line(y - 0.800 - (z + 0.30) * 0.7, 0.0050) * (np.abs(x) > 0.10), 0x140C10); draw(t, (np.abs((((z + y) / 0.034) % 1) - 0.5) < 0.24) * (y < 0.690) * (y > 0.640) * (np.abs(x) > 0.12), 0xB88A50)
p.add(Part(fuse(*[hull([(k * x, y, z) for x, y, z in ((0.040, 0.905, -0.230), (0.040, 0.890, -0.360), (0.036, 0.780, -0.450), (0.120, 0.850, -0.220), (0.128, 0.830, -0.350), (0.162, 0.720, -0.260), (0.158, 0.700, -0.360), (0.100, 0.700, -0.430), (0.130, 0.610, -0.230), (0.120, 0.610, -0.350), (0.070, 0.720, -0.170))]) for k in both_]), "suit", RUST, 170, "haunches", 0.0040, paint=rump, fine=1.2))
p.add(Part(fuse(hull([(0.050, 0.885, 0.120), (0.100, 0.830, 0.090), (0.070, 0.872, -0.020), (0.108, 0.808, -0.010), (0.050, 0.840, 0.050)], 1), hull([(0.046, 0.888, -0.030), (0.100, 0.826, -0.040), (0.050, 0.902, -0.200), (0.104, 0.830, -0.190), (0.050, 0.840, -0.100)], 1)), "suit", STEEL, 100, "spine", 0.0040, paint=lambda t: draw(t, line(np.abs(t.p[:, 0]) - 0.020, 0.0045) * (t.n[:, 1] > 0.5), HOT, 1)))

# the neck: a dark column, and lames that overlap like the tail of a lobster
N = [np.array(q) for q in ((0.0, 0.830, 0.215), (0.0, 0.955, 0.300), (0.0, 1.075, 0.352), (0.0, 1.170, 0.395))]; at_neck = lambda u: (lambda i, w: N[i] * (1 - w) + N[i + 1] * w)(min(int(u * 3), 2), u * 3 - min(int(u * 3), 2))
p.add(Part(strand(N, [0.062, 0.054, 0.046, 0.040], [0.108, 0.100, 0.086, 0.060], out=[(0, -0.35, 0.93)] * 4, steps=16), "metal", 0x40363C, 130, "neck", paint=lambda t: draw(t, (np.abs(((t.p[:, 1] / 0.030) % 1) - 0.5) < 0.12) * 1.0, 0x0C080C)))
for n, u in enumerate((0.05, 0.31, 0.57, 0.81)):
    c, e = at_neck(u), at_neck(min(u + 0.30, 1)); d = unit(e - c); o = unit(np.cross((1, 0, 0), d)); o = o if o[2] > 0 else -o; w = 0.098 - 0.014 * n; h = 0.140 - 0.019 * n
    L = [c + v(k * x, 0, 0) + o * z for k in both_ for x, z in ((w, h * 0.15), (w * 0.92, -h * 0.65), (w * 0.35, -h * 1.02), (w * 0.45, h * 0.98))] + [e + v(k * x, 0, 0) + o * z for k in both_ for x, z in ((w * 0.72, h * 0.10), (w * 0.66, -h * 0.55), (w * 0.25, -h * 0.80), (w * 0.28, h * 0.70))]
    p.add(Part(hull(L), "suit", (RUST, DARK, RUST, DARK)[n], 74, f"lame{n}", 0.0038, paint=lambda t, c=c, d=d, n=n: (worn(t, 0.75 if n % 2 == 0 else 0), draw(t, line((t.p - c) @ d - 0.012, 0.0045), 0x140C10 if n % 2 == 0 else HOT, n % 2))))

# the head: a wedge of plates, brows over slits of light
Y0, Z0, B_ = 1.205, 0.432, 1.18; H = lambda x, a, b: (x * B_, Y0 + (b * 0.50 - a * 0.86) * B_, Z0 + (a * 0.52 + b * 0.86) * B_)
skull = hull([H(k * x, a, b) for k in both_ for x, a, b in ((0.034, -0.040, 0.030), (0.052, 0.000, -0.060), (0.058, 0.070, 0.020), (0.054, 0.095, -0.055), (0.030, 0.050, 0.066), (0.036, 0.140, 0.030), (0.034, 0.150, -0.030))])
nose = hull([H(k * x, a, b) for k in both_ for x, a, b in ((0.022, 0.060, 0.064), (0.038, 0.110, 0.020), (0.034, 0.130, -0.030), (0.022, 0.255, 0.034), (0.034, 0.262, 0.006), (0.030, 0.285, -0.016), (0.018, 0.290, 0.016), (0.026, 0.250, -0.036))])
jaw = hull([H(k * x, a, b) for k in both_ for x, a, b in ((0.040, 0.050, -0.070), (0.036, 0.110, -0.078), (0.020, 0.235, -0.060), (0.018, 0.250, -0.042), (0.036, 0.100, -0.030), (0.030, 0.020, -0.050))])
def local(t): y, z = (t.p[:, 1] - Y0) / B_, (t.p[:, 2] - Z0) / B_; return np.abs(t.p[:, 0]) / B_, z * 0.52 - y * 0.86, y * 0.50 + z * 0.86
def face(t): x, a, b = local(t); draw(t, line(x - 0.010 - (a < 0.06) * 0.004, 0.0028) * (a > -0.02) * (a < 0.20) * (b > 0.03), HOT, 1); draw(t, (np.hypot(a - 0.262, (b - 0.008) * 1.5) < 0.0100) * (x > 0.020), HOT, 1); draw(t, line(a - 0.200, 0.0024), 0x0C080C)
p.add(Part(fuse(skull, nose), "suit", RUST, 200, "head", 0.0030, paint=face, fine=1.8), Part(jaw, "metal", STEEL, 70, "jaw", 0.0032, fine=1.3))
p.add(Part(fuse(*[hull([H(k * x, a, b) for x, a, b in ((0.050, -0.030, 0.010), (0.066, 0.030, 0.038), (0.050, 0.125, 0.040), (0.036, 0.020, 0.062), (0.058, 0.060, 0.014), (0.044, 0.130, 0.032))]) for k in both_], *[hull([H(k * x, a, b) for x, a, b in ((0.050, 0.010, -0.075), (0.068, 0.030, -0.030), (0.066, 0.085, -0.040), (0.048, 0.110, -0.075), (0.050, 0.050, -0.010), (0.040, 0.050, -0.085))]) for k in both_]), "suit", DARK, 130, "brows", 0.0030, paint=lambda t: draw(t, (np.abs(np.hypot(local(t)[1] - 0.055, local(t)[2] + 0.045) - 0.016) < 0.0035) * (local(t)[0] > 0.055), SUN, 1)))
p.add(Part(fuse(*[hull([H(k * x, a, b) for x, a, b in ((0.050, 0.050, 0.014), (0.064, 0.078, 0.016), (0.050, 0.122, 0.024), (0.052, 0.082, 0.002), (0.040, 0.080, 0.010))]) for k in both_]), "neon", SUN, 40, "eyes", 0.0024, glow=1, line=0.5, paint=lambda t: draw(t, line(local(t)[1] - 0.080, 0.007), WHITE, 1)))
p.add(Part(fuse(*[hull([H(k * x, a, b) for x, a, b in ((0.018, -0.010, 0.024), (0.050, 0.000, -0.010), (0.030, -0.020, -0.030), (0.052, -0.070, 0.010), (0.036, -0.145, -0.030), (0.032, -0.060, 0.026))]) for k in both_]), "suit", RUST, 50, "ears", 0.0030))

# legs: a plated thigh, a hub, a thin bone with pistons behind a shin guard, a hoof of steel that burns below
def leg(n, k, a, b, c, d, e, front):
    x = lambda q, s=0.0: np.array([k * (q[0] + s), q[1], q[2]]); t0 = (0.050, 0.074) if front else (0.056, 0.092)
    p.add(Part(beam(x(a) + (x(a) - x(b)) * 0.02, x(b), t0, (0.036, 0.042)), "suit", RUST, 70, f"thigh{n}", 0.0038, paint=lambda t: (worn(t))))
    hub = lambda q, r, w: move(lathe([(0, -w), (r * 0.8, -w), (r, -w * 0.5), (r, w * 0.5), (r * 0.8, w), (0, w)], 0.003), v(*x(q)), turn(0, 0, 90))
    p.add(Part(fuse(hub(b, 0.043, 0.044), hub(c, 0.029, 0.032), rod(x(b), x(c), 0.0190, 0.0160), rod(x(b) + [0, 0, -0.028], x(c) + [0, 0, -0.024], 0.0090), rod(x(c), x(d), 0.0190), k=0.002), "metal", 0x4C4246, 170, f"bone{n}", 0.0036, paint=lambda t: draw(t, line(np.hypot(t.p[:, 1] - b[1], t.p[:, 2] - b[2]) - 0.022, 0.006) * (np.linalg.norm(t.p - x(b), axis=1) < 0.060), SUN, 1)))
    f = unit(np.cross((1, 0, 0), x(c) - x(b))); f = f if f[2] > 0 else -f; g = lambda t, o, w: [x(b) + (x(c) - x(b)) * t + f * o + [s * w, 0, 0] for s in both_]
    p.add(Part(hull(g(-0.10, 0.046, 0.014) + g(0.10, 0.044, 0.034) + g(0.10, 0.012, 0.038) + g(0.55, 0.036, 0.024) + g(0.92, 0.026, 0.012) + g(0.80, 0.010, 0.024) + g(0.0, 0.060, 0.004)), "suit", (STEEL, DARK, STEEL, STEEL)[n], 60, f"shin{n}", 0.0036, paint=lambda t: draw(t, line((t.p - x(b)) @ f - 0.030, 0.0030) * (np.abs(t.p[:, 0] - k * b[0]) > 0.012), HOT, 1)))
    w = unit(x(e) - x(d)); s = np.array([1.0, 0, 0]); u = unit(np.cross(s, w)); u = u if u[2] > 0 else -u; o = x(e); P = lambda y, z, wide: [o - w * y + u * z + s * i * wide for i in both_]
    p.add(Part(hull(P(0.044, 0.030, 0.026) + P(0.044, -0.028, 0.026) + P(-0.042, 0.066, 0.026) + P(-0.042, 0.020, 0.048) + P(-0.042, -0.048, 0.036) + P(-0.020, 0.066, 0.022) + P(-0.010, -0.044, 0.036)), "metal", STEEL, 70, f"hoof{n}", 0.0034, paint=lambda t: (draw(t, step(0.012, 0.020, (t.p - o) @ w), SUN, 1), draw(t, line((t.p - o) @ w - 0.012, 0.004), HOT, 1))))
F0 = ((0.092, 0.690, 0.205), (0.100, 0.420, 0.225), (0.100, 0.165, 0.205), (0.100, 0.108, 0.222), (0.100, 0.042, 0.232)); B0 = ((0.108, 0.700, -0.290), (0.114, 0.400, -0.400), (0.114, 0.175, -0.330), (0.114, 0.112, -0.312), (0.114, 0.042, -0.302)); B1 = ((0.108, 0.700, -0.290), (0.114, 0.415, -0.340), (0.114, 0.175, -0.225), (0.114, 0.112, -0.210), (0.114, 0.042, -0.200))
UP = ((0.092, 0.700, 0.215), (0.104, 0.655, 0.445), (0.104, 0.430, 0.400), (0.104, 0.372, 0.385), (0.104, 0.312, 0.355))
leg(0, 1, *F0, True); leg(1, -1, *UP, True); leg(2, 1, *B1, False); leg(3, -1, *B0, False)

# mane and tail burn like blades: molten at the root, red at the end
def flame(name, locks, roots, reach, tris, phase, much):
    root = np.array(roots, float); far = lambda q: np.min([np.linalg.norm(q - r, axis=1) for r in root], 0)
    def fire(t):
        u = np.clip(far(t.p) / reach + (noise(t.p * 26, 3) - 0.5) * 0.22, 0, 1); c = mix(np.tile(rgb(SUN), (len(u), 1)), rgb(0xFF7A20), step(0.10, 0.34, u)); c = mix(c, rgb(HOT), step(0.34, 0.60, u)); c = mix(c, rgb(0xB01A2A), step(0.66, 1.0, u)); t.color[:] = c; t.glow[:] = 0.92
    p.add(Part(fuse(*[strand(*a, steps=16, tip=0.6) for a in locks], k=0.006), "neon", SUN, tris, name, 0.0040, glow=0.9, paint=fire, phase=phase, line=0.7, sway=lambda x, y, z: much * np.clip(far(np.stack([x, y, z], 1)) / reach, 0, 1) ** 1.2))
M, roots = [], []
for n, u in enumerate(np.linspace(0.10, 1.0, 8)):
    a = at_neck(u) + np.array([0, 0.45, -0.89]) * np.interp(u, [0, 0.3, 0.7, 1], [0.120, 0.118, 0.090, 0.062]); s = (-1) ** n; l = 0.22 + 0.07 * (n % 3 == 1) + 0.05 * (n % 2); roots.append(a); M.append(([a + [0, -0.02, 0.03], a + [s * 0.012, 0.070, -0.050], a + [s * 0.030, 0.090, -0.52 * l], a + [s * 0.040, 0.060, -1.0 * l], a + [s * 0.030, 0.085, -1.32 * l]], [0.018, 0.044, 0.040, 0.024, 0.003], [0.014, 0.016, 0.014, 0.009, 0.003], [(1, 0.1, 0)] * 5))
flame("mane", M, roots, 0.32, 520, 0.1, 0.42)
T = np.array([0, 0.800, -0.430]); flame("tail", [([T + [0, 0, 0.03], T + [x * 0.3, 0.070, -0.080], T + [x * 0.8, 0.010, -0.180], T + [x, -0.150 - 0.03 * n, -0.220], T + [x * 1.4, -0.330 + 0.05 * n, -0.290 - 0.02 * n]], [0.022, 0.040, 0.050, 0.040, 0.003], [0.020, 0.024, 0.022, 0.018, 0.003], [(1, 0, 0)] * 5) for n, x in enumerate((0.0, 0.050, -0.055))], [T], 0.46, 260, 0.5, 0.50)
swing(p, YAW, (0, 1.10, 0.50))
HEIGHT = 1.40
TURN = -0.10
SHOT = 0.05
