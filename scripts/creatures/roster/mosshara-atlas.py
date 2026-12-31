"""Atlas, who laid the railways between the moons and tore them up again: a giant with long braids and lit tattoos, a shoulder of rail steel and the hammer that drove the spikes."""
from people import *

ACID, STEEL, VEST, DARK, BRASS = 0xB4FF3E, 0x4C5E44, 0x465428, 0x1C211A, 0x8A6A34
fig = Figure("m", muscle=1.62, heavy=1.30, tall=1.0, hips=(-0.016, -0.012, 0), hip=(5, 12), sway=-5, turn=-14, lean=3, look=(4, 14, -4), shoulders=1.10, neck=1.02, hands=((0.300, 0.700, 0.130), (-0.180, 0.905, 0.190)), elbows=((1, 0.1, -0.6), (-0.9, -0.9, 0.1)), feet=((0.170, 0.080), (-0.165, -0.050)), toes=(24, -34), knees=((0.3, 0, 1), (-0.4, 0, 1)))
PERSON = p = Person(fig, rim="mosshara", side=1); SKIN = 0x8A5638
head = Head(fig, skin=SKIN, eyes=0xC8F060, brows=0x140E0E, lip=0x70403A, glow_eyes=0.35, brow_shape=(0, 0.9), stubble=0.5, wide=1.07, jaw=1.38, chin=1.55, cheek=1.0, nose=1.42, bridge=1.4, lips=1.15, open=0.58, eye=0.85, marks=lambda t, q: draw(t, np.maximum(line(np.abs(q[:, 0]) - 0.235, 0.0065) * (q[:, 1] > 0.24) * (q[:, 1] < 0.37), line(q[:, 0], 0.0065) * (q[:, 1] > 0.68) * (q[:, 1] < 0.80)) * (q[:, 2] > 0), ACID, 1)); p.add(head.part(tris=840))
plait = lambda pts, w=0.095: braid(pts, wide=w, taper=0.75)
L = plait([(0.30, 0.86, -0.10), (0.47, 0.52, -0.02), (0.50, 0.10, 0.10), (0.42, -0.36, 0.34)]) + plait([(-0.30, 0.86, -0.10), (-0.47, 0.52, -0.06), (-0.50, 0.10, 0.02), (-0.46, -0.30, 0.22)]) + plait([(0.20, 0.82, -0.40), (0.34, 0.40, -0.56), (0.42, -0.10, -0.56), (0.46, -0.55, -0.46)]) + plait([(-0.20, 0.82, -0.40), (-0.32, 0.40, -0.56), (-0.36, -0.10, -0.58), (-0.34, -0.55, -0.52)]) + plait([(0.0, 0.84, -0.46), (0.02, 0.40, -0.62), (0.03, -0.12, -0.66), (0.02, -0.65, -0.60)])
p.add(pulled(head, 0x241C1C, top=0.075, front=0.04, side=0.03, back=0.05, many=9, groove=0.030, wild=0.05, tris=1050, locks=L, sway=lambda x, y, z: 0.25 * smooth(fig.chin[1] + 0.05, fig.chin[1] - 0.14, y)), beard(head, 0x1C1414, full=1.25, long=0.24, tris=300))
def tattoo(t):
    for i in (0, 1):
        u, a = fig.limb_of("arm", i, t.p); far = np.linalg.norm(t.p - fig.shoulder[i], axis=1); on = (np.abs(t.p[:, 0] - fig.at_chest(v(0, 0.9, 0))[0]) > 0.10) * (u > 0.04) * (u < 0.97)
        k = np.abs(((a / 60) % 1) - 0.5) * 2; draw(t, on * np.maximum.reduce([line(u - 0.15 - 0.045 * k, 0.0065), line(u - 0.20 - 0.045 * k, 0.0065), line(u - 0.36, 0.006), line(u - 0.42 + 0.03 * k, 0.0065), line(u - 0.56 - 0.03 * k, 0.006)]), ACID, 1)
    q = fig.chest_of(t.p); x, y = np.abs(q[:, 0]), q[:, 1]; draw(t, np.maximum.reduce([line(y - 0.955 + x * 0.60, 0.0028) * (x < 0.075), line(y - 0.975 + x * 0.60, 0.0022) * (x > 0.012) * (x < 0.085), step(0.0085, 0.0060, x + np.abs(y - 0.937))]) * (q[:, 2] > 0.01), ACID, 1)
p.add(bare(fig, head, arms=(1.0, 1.0), low=0.84, tris=800, paint=tattoo))
# the vest: thick, open at the neck, plates on it
p.add(top(fig, DARK, "cloth", low=0.72, high=0.872, loose=0.006, tris=180), jacket(fig, VEST, "leather", low=0.735, high=0.985, open=0.058, spread=1.55, sleeves=(0.04, 0.04), loose=0.020, thick=0.016, collar=0, tris=420, crease=0.007), collar(fig, VEST, high=0.052, flare=0.045, gap=58, y=0.990, thick=0.014))
J = grow(fig.trunk, 0.022); p.add(plating(fig, [(0.045, 0.935), (0.125, 0.950), (0.128, 0.875), (0.080, 0.835), (0.042, 0.850)], STEEL, on=J, loose=0.002, thick=0.013, ridge=0.0, mirrored=False, tris=90, name="breast0", trim=ACID), plating(fig, [(-0.050, 0.925), (-0.120, 0.935), (-0.118, 0.880), (-0.060, 0.860)], STEEL, on=J, loose=0.002, thick=0.011, mirrored=False, tris=70, name="breast1"), plating(fig, [(0, 0.975), (0.10, 0.970), (0.115, 0.890), (0.060, 0.810), (0, 0.800)], STEEL, front=False, on=J, loose=0.003, thick=0.014, tris=110, name="back"))
p.add(cargo(fig, 0x4A3822, knees=STEEL, to=0.80, pocket=0x3A2C1C, tris=600))
for i in (0, 1): p.add(combat(fig, i, 0x2A221A, t=0.66, chunky=1.40, plate=STEEL))
p.add(guard(fig, "leg", 1, 0.08, 0.38, STEEL, face=30, span=62, taper=(1, 0.6), point=(0, 0.05), loose=0.018, thick=0.012, ridge=0.012, tris=90, name="thigh", trim=ACID))
# a belt like a coupling
p.add(belt(fig, 0x2A2018, y=0.722, wide=0.030, thick=0.010, on=grow(fig.trunk, 0.018), tris=170)); at = grow(fig.trunk, 0.034)
p.add(Part(buckle(fig, fuse(cut(plate(outline(star(0.050, 0.041, 10)), 0.020, 0.002), rod((0, 0, 0.004), (0, 0, 0.1), 0.026)), k=0), 0.722, on=at), "metal", BRASS, 130, "gear", 0.0032), Part(buckle(fig, plate(outline([(0, 0.022), (0.019, 0.011), (0.019, -0.011), (0, -0.022), (-0.019, -0.011), (-0.019, 0.011)]), 0.012, 0.001), 0.722, on=at), "neon", ACID, 40, "core", 0.0028, glow=1))
for a in (52, -48, 82): p.add(pouch(fig, a, 0.712, 0x3A3022, (0.052, 0.066, 0.034), on=at))
# the shoulder of rail steel: two lengths of rail over the plates
p.add(pauldron(fig, 0, STEEL, 1.10, layers=2, up=1.05, tris=110))
rail = outline([(-0.020, -0.030), (0.020, -0.030), (0.020, -0.022), (0.006, -0.016), (0.006, 0.012), (0.014, 0.017), (0.014, 0.030), (-0.014, 0.030), (-0.014, 0.017), (-0.006, 0.012), (-0.006, -0.016), (-0.020, -0.022)]); out_ = fig.chest @ unit(v(1, 0.10, 0))
for n, (x, y, lean_, long) in enumerate(((0.022, 0.104, 0.20, 0.20), (0.094, 0.060, 0.85, 0.18))): p.add(Part(move(plate(rail, long, 0.002), fig.shoulder[0] + (fig.chest @ v(x, y, -0.030)), frame(fig.chest @ v(math.sin(lean_), math.cos(lean_), 0), fig.chest @ v(0, 0, 1)), 1.65), "metal", 0x545A4C, 110, f"rail{n}", 0.0032, paint=lambda t, x=x: draw(t, step(0.62, 0.72, np.abs(t.n @ (fig.chest @ v(0, 0, 1)))) * 0.85, 0x9A9478)))
# gauntlets
for i in (0, 1): p.add(guard(fig, "arm", i, 0.58, 0.95, STEEL, face=10, span=172, taper=(0.98, 0.98), loose=0.016, thick=0.013, ridge=0.008, tris=170, trim=None if i else ACID, paint=lambda t, i=i: draw(t, step(0.925, 0.930, fig.limb_of('arm', i, t.p)[0]), 0x20261E)), guard(fig, "arm", i, 0.66, 0.86, BRASS, face=20, span=50, loose=0.040, thick=0.008, tris=50, mat="metal", name=f"brace{i}"))
h0, _ = fig.hand(0, (0.15, -0.85, 0.5), (-1, -0.1, 0.1), "fist", 1.32); p.add(Part(h0, "leather", 0x2A2620, 190, "hand0", 0.0032, fine=1.1))
# the hammer over his right shoulder: a steel head in two halves with the light between them
way = unit(v(-0.62, 0.52, -0.42)); h1, g = fig.hand(1, np.cross(way, (0.3, 0.2, 1)), None, "fist", 1.32); p.add(Part(h1, "leather", 0x2A2620, 190, "hand1", 0.0032, fine=1.1))
side = unit(np.cross(way, v(0, 0, 1))); M = frame(way, np.cross(side, way)); O = g.at - way * 0.12; H = lambda f: move(f, O, M); inv = lambda q: (np.asarray(q, float) - O) @ M; Y = 0.53
p.add(Part(H(fuse(rod((0, -0.06, 0), (0, Y, 0), 0.0165), rod((0, -0.085, 0), (0, -0.055, 0), 0.024), rod((0, 0.27, 0), (0, 0.31, 0), 0.0235), k=0.002)), "metal", 0x4A4438, 130, "handle", 0.0036, paint=lambda t: draw(t, line((inv(t.p)[:, 1] / 0.030) % 1 - 0.5, 0.12) * (inv(t.p)[:, 1] < 0.24), 0x14100C)))
half_ = lambda k: plate(outline([(k * 0.022, 0.084), (k * 0.120, 0.098), (k * 0.150, 0.080), (k * 0.164, 0.090), (k * 0.206, 0.070), (k * 0.206, -0.070), (k * 0.164, -0.090), (k * 0.150, -0.080), (k * 0.120, -0.098), (k * 0.022, -0.084)]), 0.180, 0.010)
def steel(t):
    q = inv(t.p); x, y, z = np.abs(q[:, 0]), q[:, 1] - Y, np.abs(q[:, 2]); draw(t, line(x - 0.156, 0.0035), 0x101410); draw(t, line(np.maximum(np.abs(y) - 0.040, np.abs(x - 0.085) - 0.038), 0.0045) * (z > 0.080), ACID, 1); draw(t, step(0.050, 0.046, np.maximum(np.abs(y), z)) * (x > 0.200), ACID, 1)
for k in (1, -1): p.add(Part(H(move(half_(k), (0, Y, 0))), "metal", 0x4E5A48, 170, f"hammer{k}", 0.0040, paint=steel))
p.add(Part(H(box((0, Y, 0), (0.060, 0.120, 0.120), 0.006)), "neon", ACID, 60, "hammer-core", 0.0036, glow=1))
rng = np.random.default_rng(4)
for n in range(5):
    a = n * 1.256 + 0.4; q = O + M @ v(math.sin(a) * 0.255, Y + math.cos(a) * 0.155, 0.02 * (n % 3 - 1)); p.add(Part(move(plate(outline([(0, 0.026), (0.016, 0.004), (0.006, -0.022), (-0.014, -0.010)]), 0.014, 0.001), q, turn(*rng.uniform(-60, 60, 3))), "neon" if n % 2 else "metal", ACID if n % 2 else STEEL, 24, f"shard{n}", 0.0030, glow=n % 2, sway=lambda x, y, z: np.full(len(x), 0.30, np.float32), mode=1, phase=0.2 * n, line=0.5))
