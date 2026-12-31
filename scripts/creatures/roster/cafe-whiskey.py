"""Whiskey, the Saloon Automaton: built as a guard, reprogrammed for the bar, and he forgot neither. Worn copper plates, a vest, a mustache like a blade, a tank of the good stuff in his chest. Two more arms on his back do the pouring."""
from people import *

AMBER, MINT, COPPER, IRON, STEEL, DARK, VEST = 0xFFB23E, 0x4CF0C8, 0x8A4E30, 0x3E3640, 0x6E6672, 0x18141C, 0x2A1E26
fig = Figure("m", muscle=1.15, tall=1.02, shoulders=1.16, hips=(-0.012, 0.010, 0), hip=(3, 8), sway=-1, turn=-8, look=(-6, -6, -3),
             hands=((0.300, 0.870, 0.235), (-0.300, 0.655, 0.100)), elbows=((1, -0.7, -0.4), (-1, -0.2, -0.7)), feet=((0.130, 0.060), (-0.115, -0.050)), toes=(22, -24), knees=((0.3, 0, 1), (-0.2, 0, 1)))
PERSON = p = Person(fig, rim="cafe", side=-1); HEIGHT = 1.5; SHOT = 0.50; TURN = 0.08; WIDE = 1.08
worn = lambda t, much=0.6: draw(t, step(0.60, 0.68, noise(t.p * [34, 16, 34], 3)) * step(0.45, 0.6, noise(t.p * 90, 5)) * much, DARK)

# the head: plates with sharp edges, lenses deep under a brow, a grille, and the mustache
head = Head(fig, skin=0x2A2430, jaw=1.1); H = lambda pts: head.put(hull(pts, True)); q_ = lambda t: head.inside(t.p)
p.add(Part(fuse(H([(0.20, 1.02, 0.02), (0.31, 0.82, 0.28), (0.38, 0.62, -0.05), (0.35, 0.72, -0.36), (0.20, 1.00, -0.26), (0.32, 0.42, 0.24), (0.24, 0.20, -0.30), (0.34, 0.34, 0.0), (0.12, 0.60, 0.36)]), k=0), "metal", IRON, 130, "skull", 0.0032))
p.add(Part(H([(0.0, 0.60, 0.52), (0.05, 0.72, 0.48), (0.30, 0.80, 0.30), (0.385, 0.64, 0.22), (0.36, 0.58, 0.28), (0.10, 0.575, 0.47), (0.20, 0.92, 0.20)]), "suit", COPPER, 90, "brow", 0.0030, fine=1.4, paint=lambda t: worn(t, 0.4)))
p.add(Part(fuse(*[H_ for k in (1, -1) for H_ in [head.put(rod((k * 0.165, 0.485, 0.28), (k * 0.172, 0.480, 0.385), 0.098))]]), "metal", STEEL, 100, "sockets", 0.0030))
p.add(Part(fuse(*[head.put(rod((k * 0.165, 0.485, 0.30), (k * 0.176, 0.480, 0.440), 0.078)) for k in (1, -1)]), "neon", AMBER, 70, "lenses", 0.0026, glow=1, paint=lambda t: (draw(t, line(np.hypot(np.abs(q_(t)[:, 0]) - 0.172, q_(t)[:, 1] - 0.480) - 0.050, 0.010), 0x7A3A10, 0.2), draw(t, step(0.028, 0.018, np.hypot(np.abs(q_(t)[:, 0]) - 0.172, q_(t)[:, 1] - 0.480)), 0xFFFFFF, 1))))
p.add(Part(fuse(H([(0.09, -0.04, 0.36), (0.13, 0.30, 0.42), (0.24, 0.05, 0.16), (0.31, 0.32, 0.18), (0.27, 0.36, -0.05), (0.17, 0.02, 0.0), (0.20, 0.10, 0.32)]), H([(0.03, 0.42, 0.48), (0.05, 0.28, 0.50), (0.08, 0.28, 0.40), (0.04, 0.56, 0.40)]), k=0), "suit", COPPER, 130, "jaw", 0.0030, fine=1.5, paint=lambda t: (worn(t, 0.4), draw(t, (np.abs(((q_(t)[:, 0] / 0.052) % 1) - 0.5) < 0.20) * (q_(t)[:, 1] > 0.02) * (q_(t)[:, 1] < 0.17) * (np.abs(q_(t)[:, 0]) < 0.135) * (q_(t)[:, 2] > 0.2), AMBER, 0.9))))
p.add(Part(fuse(*[head.put(strand([(0, 0.265, 0.49), (k * 0.14, 0.225, 0.50), (k * 0.29, 0.175, 0.37), (k * 0.43, 0.285, 0.22)], [0.045, 0.062, 0.046, 0.006], [0.030, 0.034, 0.026, 0.006], out=[(0, 0, 1)] * 4, steps=12)) for k in (1, -1)], k=0), "metal", 0x9A92A0, 150, "mustache", 0.0028, fine=1.4))
p.add(Part(fuse(*[head.put(move(rod((0, 0, 0), (k * 0.07, 0, 0), 0.105), (k * 0.36, 0.48, -0.06))) for k in (1, -1)], k=0), "metal", STEEL, 70, "bolts", 0.0032, paint=lambda t: draw(t, line(np.hypot(q_(t)[:, 1] - 0.48, q_(t)[:, 2] + 0.06) - 0.055, 0.012) * (np.abs(q_(t)[:, 0]) > 0.40), AMBER, 1)))
p.add(hat(head, 0x2B2026, brim=0.62, crown=0.34, tilt=(3, 0, -6), curl=0.12, dip=0.05, at=0.800, band=COPPER, rim=AMBER, tris=360))
neck = [strand([fig.at_chest(v(x * 1.2, 0.975, z - 0.01)), head.at(x * 5, 0.02, z * 5)], [0.012, 0.011], steps=5) for x, z in ((0.030, 0.012), (-0.030, 0.012), (0.018, -0.030), (-0.018, -0.030))]; p.add(Part(fuse(*neck, k=0), "metal", STEEL, 90, "neck", 0.0034))

# the body: iron, with joints that show, and the tank behind bars
def joints(t):
    for i in (0, 1):
        for limb, at in (("arm", (0.08, 0.47, 0.52, 0.57, 0.90)),):
            u = fig.limb_of(limb, i, t.p); u = u[0] if isinstance(u, tuple) else u
            for a in at: draw(t, line(u - a, 0.008) if np.ndim(u) == 1 else 0, DARK)
    worn(t, 0.5)
p.add(suit(fig, IRON, "metal", low=0.70, arms=(0.92, 0.92), tris=640, high=0.985, crease=0.0, neck=False, paint=lambda t: worn(t, 0.5)))
glass = [(0, 0.930), (0.052, 0.930), (0.066, 0.905), (0.066, 0.835), (0.050, 0.812), (0, 0.812)]
def tank(t):
    c = fig.chest_of(t.p); x, y = c[:, 0], c[:, 1]; top_ = 0.892 + 0.005 * np.sin(x * 75); k = step(0.0020, -0.0020, y - top_); n = noise(np.stack([x * 60, y * 60, x * 0], 1), 4); t.color[:] = mix(np.tile(rgb(0x2A1410), (len(x), 1)), mix(np.tile(rgb(0xD86018), (len(x), 1)), rgb(0xFFD070), step(0.815, 0.892, y)), k); t.glow[:] = 0.25 + 0.7 * k
    draw(t, line(y - top_, 0.0025), 0xFFF4D0, 1); draw(t, k * step(0.72, 0.76, n), 0xFFF4D0, 1)
p.add(plating(fig, glass, AMBER, loose=0.012, thick=0.006, tris=110, name="tank", mat="neon", paint=tank))
bars = [strand([fig.at_chest(v(x, 0.945, 0.120)), fig.at_chest(v(x * 1.05, 0.87, 0.140)), fig.at_chest(v(x, 0.800, 0.118))], [0.0060] * 3, [0.0050] * 3, steps=6) for x in (-0.036, 0, 0.036)]; p.add(Part(fuse(*bars, k=0), "metal", COPPER, 100, "bars", 0.0028))
p.add(jacket(fig, VEST, "leather", low=0.755, high=0.985, open=0.150, spread=0.55, sleeves=(0, 0), loose=0.020, thick=0.012, collar=0, tris=330, paint=piping(fig, AMBER, 0.150, wide=0.004), crease=0.005))
p.add(collar(fig, VEST, high=0.056, flare=0.034, gap=40, trim=AMBER, tris=110))
for i in (0, 1): p.add(pauldron(fig, i, COPPER, size=1.0, layers=2, tris=90, trim=AMBER if i else None)); p.add(guard(fig, "arm", i, 0.60, 0.93, COPPER, face=70, span=165, loose=0.008, thick=0.010, tris=100, paint=worn))
p.add(cargo(fig, 0x2A2530, loose=0.012, top=0.735, to=0.80, tris=400, pockets=False, knees=COPPER)); p.add(belt(fig, 0x4A2E26, y=0.722, wide=0.020, tris=120))
for i in (0, 1): p.add(combat(fig, i, 0x1F1A22, t=0.72, plate=COPPER, tris=320))
# a leather apron over one leg
grid = np.array([[fig.at_hip(v(x * (1 + 0.25 * u), 0.725 - 0.34 * u, 0.110 + 0.055 * u - 1.6 * x * x + 0.008 * math.sin(x * 60))) for x in np.linspace(-0.085, 0.085, 7)] for u in np.linspace(0, 1, 6)]); apron = sheet(grid, 0.010)
def hem(t): a, b = apron.uv(t.p).T; draw(t, step(0.93, 0.95, a), AMBER, 1); draw(t, line(np.minimum(b, 1 - b) - 0.10, 0.018) * (np.abs(((a * 13) % 1) - 0.5) < 0.3), COPPER)
p.add(Part(apron, "leather", 0x5A2E24, 190, "apron", 0.0042, thin=0.007, paint=hem, sway=lambda x, y, z: 0.2 * np.clip((0.72 - y) / 0.4, 0, 1), phase=0.3))

# left: a glass, held up. Right: what keeps the bar quiet
h, g = fig.hand(0, (0.10, 0.10, 1.0), (-1, 0, 0.1), "fist", 1.30); p.add(Part(h, "metal", 0x7A6E78, 230, "hand0", 0.0028, fine=1.2)); at = g.at + v(0, 0.018, 0)
p.add(Part(move(lathe([(0, -0.040), (0.030, -0.040), (0.036, 0.040), (0.031, 0.040), (0.027, -0.026), (0, -0.026)], 0.002), at), "suit", 0xB8C4D8, 110, "glass", 0.0028), Part(move(lathe([(0, -0.028), (0.026, -0.028), (0.0315, 0.024), (0, 0.024)], 0.002), at), "neon", AMBER, 50, "drink", 0.0028, glow=1, hidden=False))
p.add(hold(fig, 1, gun("shotgun", metal=0x5A5058, body=0x5A3022, core=AMBER, size=1.45), (-0.06, -0.80, 0.55), (0.05, 0.45, 0.85), glove=0x5A5058, size=1.25)[0])

# the arms on his back
def arm(n, a, b, c, way, color):
    a, b, c = (fig.at_chest(v(*q)) for q in (a, b, c)); p.add(Part(fuse(beam(a, b, (0.022, 0.030), (0.017, 0.022)), beam(b, c, (0.016, 0.022), (0.013, 0.016)), k=0), "suit", COPPER, 100, f"limb{n}", 0.0034, paint=lambda t: draw(t, line(((t.p @ unit(b - a)) / 0.05 % 1) - 0.5, 0.05), DARK)), Part(fuse(ball(a, 0.036), ball(b, 0.030), ball(c, 0.021), k=0), "metal", STEEL, 110, f"knob{n}", 0.0034, paint=lambda t: draw(t, line(np.linalg.norm(t.p - b, axis=1) - 0.0, 0.0), color)))
    way = unit(v(*way)); s = unit(np.cross(way, (0.1, 0.2, 1))); u = np.cross(s, way); p.add(Part(fuse(*[strand([c, c + way * 0.028 + d * 0.040, c + way * 0.066 + d * 0.026], [0.0100, 0.0095, 0.0045], steps=6) for d in (s, -s * 0.5 + u * 0.86, -s * 0.5 - u * 0.86)], k=0.002), "metal", STEEL, 110, f"claw{n}", 0.0030)); return c + way * 0.050
c = arm(0, (0.100, 0.900, -0.110), (0.350, 1.010, -0.120), (0.430, 1.130, 0.060), (0.0, 0.9, 0.4), MINT); m = turn(0, 0, -20); shaker = lathe([(0, -0.055), (0.027, -0.055), (0.035, 0.030), (0.034, 0.042), (0.026, 0.070), (0.012, 0.082), (0.011, 0.102), (0, 0.104)], 0.003)
p.add(Part(move(shaker, c, m), "metal", 0x8A8898, 130, "shaker", 0.0032, paint=lambda t: draw(t, line((t.p - c) @ (m @ v(0, 1, 0)) - 0.034, 0.006), MINT, 1)))
d = arm(1, (-0.100, 0.900, -0.110), (-0.360, 0.990, -0.110), (-0.420, 1.120, 0.080), (0.0, 0.9, 0.4), AMBER); mb = turn(20, 0, 34); bottle = lathe([(0, -0.075), (0.031, -0.075), (0.033, 0.015), (0.013, 0.050), (0.012, 0.092), (0, 0.094)], 0.003)
p.add(Part(move(bottle, d, mb), "neon", 0xE06A1C, 130, "bottle", 0.0032, glow=0.45, paint=lambda t: draw(t, np.abs((t.p - d) @ (mb @ v(0, 1, 0)) + 0.030) < 0.020, 0xF0DCC0, 0.1)))
