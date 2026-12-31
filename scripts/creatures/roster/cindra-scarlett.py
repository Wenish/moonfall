"""Scarlett Vayne, Queen of the Rebels: a wide black hat with a burning rim, crimson hair down to her waist, half a coat over armor, a torn cape of light and two heavy revolvers."""
from people import *

HOT, SUN, COAT, LINING, STEEL, DARK, SKIN = 0xFF3A2A, 0xFFA03A, 0x40262E, 0xA01E30, 0x544A50, 0x241C22, 0xDCA488
fig = Figure("f", muscle=1.06, hips=(-0.024, -0.002, 0), hip=(7, 12), sway=-8, turn=-16, lean=-3, look=(1, 14, -5), heel=0.026, bust=0.92, shoulders=1.03, tall=1.0,
             hands=((0.360, 0.930, 0.120), (-0.335, 0.640, 0.115)), elbows=((0.8, -1, -0.1), (-1, 0.1, -0.5)), feet=((0.150, 0.080), (-0.090, -0.040)), toes=(28, -22), knees=((0.35, 0, 1), (-0.15, 0, 1)))
PERSON = p = Person(fig, rim="cindra", side=-1)
def soft(t, q):
    """No beard of shadow on a woman's jaw: the dark side of her cheeks and chin keeps some of her skin's color."""
    x, y, z = np.abs(q[:, 0]), q[:, 1], q[:, 2]; m = step(0.44, 0.36, y) * step(-0.05, 0.06, z) * (1 - np.exp(-((x / 0.115) ** 4 + ((y - 0.176) / 0.050) ** 4))) * (1 - np.exp(-((x / 0.060) ** 4 + ((y - 0.300) / 0.045) ** 4))); t.color[:] = mix(t.color, np.maximum(t.color, rgb(SKIN) * [0.80, 0.58, 0.54]), m * 0.85)
head = Head(fig, skin=SKIN, eyes=0x58C890, brows=0x4A1418, lip=0xA01C2C, shadow=0x7A3A3E, smile=0.55, brow_shape=(0.5, 0.7), old=0.12, wide=0.97, jaw=0.94, chin=0.94, cheek=1.34, nose=0.94, bridge=0.88, lips=1.02, eye=0.98, tilt=0.024, open=0.66, wing=1.0, marks=soft); p.add(head.part(tris=860))

# hair: few broad pieces, the wind takes them to her right
def lock(*pts, wide=0.10): n = len(pts); w = np.interp(np.linspace(0, 1, n), [0, 0.3, 0.7, 1], [0.6, 1.1, 1.0, 0.06]) * wide; return (list(pts), list(w), list(w * 0.42 + 0.003))
L = [lock((0.10, 0.96, 0.22), (0.27, 0.86, 0.33), (0.375, 0.62, 0.30), (0.395, 0.30, 0.26), (0.46, -0.02, 0.32), (0.40, -0.36, 0.40), (0.47, -0.70, 0.34), wide=0.085),
     lock((-0.02, 0.97, 0.26), (-0.20, 0.90, 0.36), (-0.350, 0.68, 0.33), (-0.400, 0.34, 0.24), (-0.52, 0.05, 0.30), (-0.50, -0.26, 0.42), (-0.68, -0.52, 0.42), wide=0.090),
     lock((0.18, 0.92, -0.05), (0.42, 0.66, -0.04), (0.47, 0.25, -0.06), (0.60, -0.15, -0.02), (0.58, -0.55, 0.05), (0.72, -0.95, -0.02), wide=0.115),
     lock((-0.18, 0.92, -0.05), (-0.42, 0.66, -0.04), (-0.50, 0.25, -0.08), (-0.72, -0.10, -0.08), (-0.84, -0.50, -0.02), (-1.12, -0.80, -0.10), wide=0.120),
     lock((0.14, 0.92, -0.25), (0.32, 0.62, -0.40), (0.36, 0.15, -0.46), (0.40, -0.40, -0.52), (0.30, -0.95, -0.56), (0.36, -1.35, -0.70), wide=0.130),
     lock((-0.14, 0.92, -0.25), (-0.32, 0.62, -0.40), (-0.42, 0.15, -0.46), (-0.60, -0.35, -0.52), (-0.72, -0.85, -0.56), (-1.02, -1.20, -0.70), wide=0.135),
     lock((0, 0.92, -0.30), (0.02, 0.62, -0.50), (-0.02, 0.10, -0.54), (-0.08, -0.45, -0.62), (-0.22, -1.00, -0.66), (-0.40, -1.50, -0.84), wide=0.135)]
HAT = hat(head, 0x2A1E24, brim=0.66, crown=0.27, tilt=(-19, 6, -8), curl=0.045, dip=0.015, at=0.80, dent=0.05, band=0x1C1418, rim=HOT, tris=400); p.add(HAT)
locks = hair(head, L, 0xC02632, tris=880, tips=0xE8502C, k=0.006, sway=lambda x, y, z: 0.30 * smooth(1.00, 0.72, y), phase=0.2); locks.field = cut(locks.field, HAT.place(half((0, -0.012, 0), (0, -1, 0))), k=0.004); p.add(locks)  # nothing comes through the brim

# under the coat: armor over a short top, her waist free, high trousers
p.add(bare(fig, head, arms=(0, 0.60), low=0.735, tris=360))
p.add(top(fig, 0x4A1820, "leather", low=0.842, high=0.958, neck=(0.050, 0.026), loose=0.006, tris=230))
p.add(plating(fig, [(0, 0.900), (0.034, 0.918), (0.074, 0.948), (0.090, 0.900), (0.066, 0.846), (0, 0.832)], STEEL, loose=0.010, thick=0.008, ridge=0.006, tris=150, name="chest", trim=HOT))
p.add(trousers(fig, 0x35222A, "leather", loose=0.007, top=0.768, to=0.70, tris=420, crease=0.005, paint=stripe(fig, LINING, "leg", 12, 9, 0.04, 0.44, glow=0, sides=(1,))), guard(fig, "leg", 0, 0.12, 0.40, STEEL, face=35, span=62, taper=(0.9, 0.5), point=(0, 0.05), loose=0.010, thick=0.009, ridge=0.012, trim=HOT))
p.add(belt(fig, 0x4A2226, y=0.740, wide=0.013, tris=120), belt(fig, 0x5A2A24, y=0.698, wide=0.014, tilt=(0.030, 0.010), over=0.013, name="gunbelt", tris=130), pouch(fig, 30, 0.684, 0x4A2622), pouch(fig, -66, 0.712, 0x4A2622), holster(fig, 1, 0x3A2024, 0.20, 1.0, trim=SUN, tris=80))
p.add(Part(buckle(fig, plate(outline([(0, 0.024), (0.018, 0.0), (0, -0.024), (-0.018, 0.0)]), 0.010, 0.002), 0.740, on=grow(fig.trunk, 0.012)), "neon", SUN, 40, "buckle", 0.0028, glow=1))
for i in (0, 1): p.add(combat(fig, i, 0x2E2024, t=0.56, plate=STEEL if i else 0x6A2228, tris=430))
p.add(guard(fig, "leg", 1, 0.42, 0.55, STEEL, span=60, loose=0.014, ridge=0.012))

# half a coat: a sleeve and a wall of steel on her left, on her right a glove up to the elbow
p.add(jacket(fig, COAT, "leather", low=0.752, high=0.985, open=0.078, spread=0.80, sleeves=(0.88, 0), loose=0.015, thick=0.010, collar=0, tris=460, crease=0.006, cuff=0.006, paint=piping(fig, HOT, 0.073, wide=0.0035)), collar(fig, COAT, high=0.070, flare=0.040, gap=46, y=0.974, trim=HOT))
p.add(pauldron(fig, 0, STEEL, 1.22, layers=3, trim=HOT, up=1.45), guard(fig, "arm", 0, 0.58, 0.88, STEEL, face=12, span=88, taper=(1, 0.7), point=(0.05, 0), loose=0.020, thick=0.009, trim=HOT))
p.add(sleeve(fig, 1, DARK, t0=0.46, t1=0.96, loose=0.007, cuff=0.004, tris=150, name="glove"), guard(fig, "arm", 1, 0.60, 0.88, 0x6A2228, face=10, span=70, loose=0.013))
def tails(points, length, color, name, wind=(0, 0, 0), out=0.12, thick=0.007, rows=6, start=0.018, tris=300, paint=None, sway=0.35, phase=0.3, y=0.755):
    """Coat tails around the hips between two angles, each place as long as `length` says."""
    from kit.mesh import gradient
    a = np.radians(points); body = grow(fig.body, 0.010); q = np.array([fig.at_hip(v(math.sin(k) * 0.15, y, math.cos(k) * 0.13)) for k in a], F)
    for _ in range(6): q = q - gradient(body, q, 0.004) * (body(q) - F(start))[:, None]
    l = np.interp(np.linspace(0, 1, len(a)), np.linspace(0, 1, len(length)), length); g = [[q[j] + v(0, -l[j] * t, 0) + v(math.sin(k), 0, math.cos(k)) * (out * t ** 0.8 + 0.014 * math.sin(j * 2.2) * t) + v(*wind) * t ** 1.5 for j, k in enumerate(a)] for t in np.linspace(0, 1, rows)]
    y0 = float(q[:, 1].mean()); return Part(sheet(np.array(g), thick), "leather", color, tris, name, 0.0040, thin=thick * 0.68, sway=lambda x, y, z: sway * np.clip((y0 - y) / max(length), 0, 1) ** 1.6, phase=phase, paint=paint)
def lined(which):
    def f(t):
        a, b = which().field.uv(t.p).T; inner = np.sum((t.p - fig.hips - v(0, 0.7, 0)) * t.n * [1, 0, 1], 1) < 0; draw(t, inner * 1.0, LINING); draw(t, step(0.962, 0.980, a), HOT, 1)
    return f
T = tails(np.linspace(52, 262, 13), (0.40, 0.62, 0.58, 0.66, 0.50, 0.44), COAT, "tails", wind=(-0.02, 0.02, -0.12), tris=480, paint=lined(lambda: T)); p.add(T)

# the cape is a hologram from her right shoulder, and it's coming apart
rng = np.random.default_rng(3); g = []; N = 11; torn = rng.uniform(0.0, 1.0, N)
for t in np.linspace(0, 1, 8):
    row = []
    for j, u in enumerate(np.linspace(0, 1, N)):
        a = fig.at_chest(v(-0.150 + 0.190 * u, 0.988 - 0.020 * (1 - u), -0.030 - 0.062 * math.sin(math.pi * min(u * 0.8 + 0.2, 1)))); l = 0.62 - 0.26 * torn[j] + 0.16 * (1 - u); row.append(a + v(-0.42 * (1 - 0.55 * u) * t ** 1.2, -l * t ** 0.92, -0.17 * t ** 0.7 + 0.026 * math.sin(j * 1.7 + 0.5) * (0.3 + t)))
    g.append(row)
def holo(t):
    a, b = veil.field.uv(t.p).T; rows = step(0.55, 0.30, np.abs(((a * 22) % 1) - 0.5) * 2); edge = np.maximum(step(0.955, 0.980, a), step(0.030, 0.014, np.minimum(b, 1 - b))); hole = step(0.60, 0.66, noise(np.stack([a * 9, b * 7, a * 0], 1), 5)) * step(0.35, 0.8, a)
    c = mix(np.tile(rgb(0x5A1026), (len(a), 1)), rgb(0xE02A34), np.clip(a * 0.55 + rows * 0.30, 0, 1)); c = mix(c, rgb(0x2A0A18), hole * 0.8); t.color[:] = mix(c * (0.65 + 0.5 * t.light[:, None]), rgb(0xFF8A4A), edge); t.glow[:] = np.clip(edge + (0.22 + 0.35 * rows * a) * (1 - hole), 0, 1)
veil = Part(sheet(np.array(g), 0.006), "silk", 0xB01A34, 460, "cape", 0.0040, thin=0.0040, paint=holo, sway=lambda x, y, z: 0.6 * smooth(1.0, 0.35, y) ** 1.4, phase=0.6); p.add(veil)

# two revolvers, one raised, one low
IRON = gun("revolver", metal=0x4A4046, body=0x33262C, dark=0x5A1C22, core=SUN, size=1.55, trim=0xC08A4A)
p.add(hold(fig, 0, IRON, (0.30, 0.90, 0.30), (-0.2, -0.1, -1), glove=0x3A2226)[0], hold(fig, 1, IRON, (-0.38, -0.66, 0.62), (-0.2, 0.6, 0.6), glove=0x3A2226)[0])
# lit cartridges that circle around her
for n in range(7):
    a = 2 * math.pi * n / 7 + 0.35; at, y = v(math.sin(a) * 0.335, 0.905 + 0.030 * math.sin(3 * a), math.cos(a) * 0.335), turn(18, 0, 24) @ v(0, 1, 0); p.add(Part(rod(at - y * 0.016, at + y * 0.018, 0.0115, 0.0070), "neon", SUN, 22, f"shell{n}", 0.0026, glow=1, line=0.5, mode=0.5, phase=n / 7, sway=lambda x, y, z: np.full(len(x), 0.42, np.float32), paint=lambda t, at=at, y=y: draw(t, ((t.p - at) @ y) < -0.004, 0xB06A34)))
