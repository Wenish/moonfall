"""General Cross, who left the army and took his rifle along: a tailored sand-white coat over dark green armor, one golden shoulder, silver in his hair, the stars of his rank as light."""
from people import *

AMBER, COAT, GOLD, ARMOR, DARK, LINING = 0xFFB43A, 0x98917C, 0xA87830, 0x2F5238, 0x1E2620, 0x24502E
fig = Figure("m", muscle=1.10, hips=(0.020, -0.012, 0), hip=(-6, -14), sway=6, turn=18, lean=-2, look=(3, -20, 3), shoulders=1.06, hands=((0.218, 0.712, 0.020), (-0.285, 0.690, 0.160)), elbows=((1, 0.05, -0.55), (-0.8, -0.5, -0.7)), feet=((0.125, -0.045), (-0.135, 0.085)), toes=(32, -16), knees=((0.3, 0, 1), (-0.22, 0, 1)))
PERSON = p = Person(fig, rim="mosshara", side=1)
head = Head(fig, skin=0xB98464, eyes=0xC9A24A, brows=0x2A2422, lip=0x8A5648, old=0.75, brow_shape=(0.1, 0.8), stubble=0.35, jaw=1.16, chin=1.45, cheek=1.12, nose=1.22, bridge=1.25, open=0.56, wide=0.99, marks=lambda t, q: draw(t, line(q[:, 0] + 0.215 + (q[:, 1] - 0.3) * 0.35, 0.0055) * (q[:, 1] > 0.20) * (q[:, 1] < 0.40) * (q[:, 2] > 0), 0xDDB09A)); p.add(head.part(tris=860))
def silver(t):
    x, y, z = head.inside(t.p).T; n = noise(np.stack([x * 9, y * 3, z * 2], 1), 4); draw(t, np.maximum(step(0.30, 0.35, np.abs(x)) * step(0.80, 0.66, y - z * 0.25) * step(0.42, 0.56, n) * 0.9, line(x - 0.10 - z * 0.12, 0.020) * (y > 0.8) * 0.8), 0xA8A8B0)
back_ = [([(x * 0.6, 1.03, 0.30), (x * 0.9, 1.10, 0.06), (x * 1.05, 0.92, -0.36), (x * 0.95, 0.58, -0.54), (x * 0.9, 0.20 + 0.05 * (n % 2), -0.50)], [0.05, 0.10, 0.11, 0.10, 0.010], [0.03, 0.05, 0.05, 0.045, 0.010]) for n, x in enumerate((-0.27, -0.09, 0.10, 0.27))]
p.add(short(head, 0x342C30, top=0.13, front=0.11, side=0.03, back=0.08, wild=0.25, many=7, groove=0.026, nape=0.20, tris=560, locks=back_, paint=silver), beard(head, 0x4A4242, full=0.50, long=0.02, tris=220, tips=0xA09C9C))
# armor under the coat
p.add(top(fig, DARK, "cloth", low=0.72, high=1.02, loose=0.006, tris=240), Part(fig.throat, "cloth", 0x18201A, 60, "neck"))
p.add(plating(fig, [(0, 0.972), (0.040, 0.990), (0.088, 0.960), (0.092, 0.880), (0.055, 0.835), (0, 0.822)], ARMOR, loose=0.008, thick=0.014, ridge=0.012, tris=170, name="chest"), plating(fig, [(0, 0.812), (0.058, 0.826), (0.066, 0.770), (0, 0.748)], ARMOR, loose=0.006, thick=0.010, ridge=0.006, tris=80, name="belly"))
p.add(cargo(fig, 0x22342A, to=0.80, pockets=False, crease=0.007, tris=560))
for i in (0, 1): p.add(combat(fig, i, 0x26221E, t=0.60, chunky=1.1, plate=ARMOR, laces=0x3A3A34), guard(fig, "leg", i, 0.44, 0.565, 0xA87830 if i == 0 else ARMOR, span=62, loose=0.014, ridge=0.014, tris=70, mat="gold" if i == 0 else "suit"))
p.add(belt(fig, 0x2C241C, y=0.722, wide=0.019, tris=140, on=grow(fig.trunk, 0.012)), Part(buckle(fig, plate(outline([(-0.030, 0.018), (0.030, 0.018), (0.024, -0.018), (-0.024, -0.018)]), 0.012, 0.002), 0.722, on=grow(fig.trunk, 0.024)), "gold", GOLD, 40, "buckle", 0.0030), pouch(fig, -42, 0.700, 0x3A3226, (0.042, 0.052, 0.028), on=grow(fig.trunk, 0.020)))
# the coat: closed at the waist, sharp at the collar
def seams(t): q = fig.chest_of(t.p); draw(t, line(np.abs(q[:, 0]) - 0.092, 0.0035) * (q[:, 2] > 0) * (q[:, 1] < 0.95), 0x5A5444)
p.add(jacket(fig, COAT, "leather", low=0.735, high=0.988, open=0.072, spread=1.12, sleeves=(0.90, 0.90), loose=0.022, thick=0.012, collar=0, tris=560, crease=0.006, cuff=0.010, paint=paints(seams, piping(fig, GOLD, 0.079, wide=0.005, glow=0))), collar(fig, COAT, high=0.074, flare=0.026, gap=36, y=0.985, thick=0.011, paint=lambda t: None, trim=GOLD, glow=0))
def edge(t):
    a, b = tails.field.uv(t.p).T; inner = np.sum((t.p - fig.hips - v(0, 0.7, 0)) * t.n * [1, 0, 1], 1) < 0; draw(t, inner * 1.0, LINING); draw(t, step(0.050, 0.035, np.minimum(b, 1 - b)) * (a > 0.03), GOLD); draw(t, line(a - 0.955, 0.010), AMBER, 1)
tails = skirts(fig, COAT, top_=0.745, length=0.60, spread=0.20, back=0.20, gap=41, wind=(-0.045, 0.03, -0.04), tris=560, paint=edge, on=grow(fig.body, 0.014), start=0.018, wave=0.030, sway=0.34); p.add(tails)
# one golden shoulder, a cord from it to the chest
p.add(pauldron(fig, 0, GOLD, 1.06, layers=3, up=1.25, mat="gold", tris=120, out=0.002), pauldron(fig, 1, 0x4A5A48, 0.80, layers=1, up=0.8, tris=80))
J = grow(fig.trunk, 0.026)
for n, dip in enumerate((0.0, 0.030)): p.add(strap(fig, [fig.at_chest(v(0.150, 0.985, 0.03)), fig.at_chest(v(0.120, 0.915 - dip, 0.11)), fig.at_chest(v(0.070, 0.900 - dip, 0.12)), fig.at_chest(v(0.050, 0.955, 0.11))], 0.0042, 0.0042, GOLD, mat="gold", on=J, over=0.004, tris=70, name=f"cord{n}", steps=20))
# ribbons and a medal on the other side
for n, c in enumerate((0x9A3A2A, 0xB48A34, 0x4A8A4A)): p.add(Part(buckle(fig, box((0, 0, 0), (0.017, 0.011, 0.007), 0.0015), 0.948, -0.110 + n * 0.0185, 0.0, on=J, chest=True), "suit", c, 20, f"ribbon{n}", 0.0028, line=0.5))
p.add(Part(buckle(fig, plate(outline(star(0.0135, 0.007, 4)), 0.006, 0.001), 0.924, -0.092, 0.0, on=J, chest=True), "gold", 0xC89038, 40, "medal", 0.0024, line=0.5))
for i in (0, 1): p.add(guard(fig, "arm", i, 0.60, 0.88, ARMOR, face=12, span=84, taper=(0.9, 0.7), point=(0.04, 0), loose=0.024, thick=0.009, ridge=0.012, trim=AMBER if i == 0 else None))
h, _ = fig.hand(0, (-0.45, -0.25, 0.85), (-0.9, 0.1, -0.45), "fist", 1.08); p.add(Part(h, "leather", DARK, 170, "hand0", 0.0030, fine=1.2, line=0.7))
p.add(hold(fig, 1, gun("sniper", metal=0x5C5E50, body=0x26302A, dark=0x3A2A1C, core=AMBER, size=1.02, trim=GOLD), (-0.17, 0.93, 0.26), (0.1, 0.35, -1), glove=DARK, size=1.08)[0])
# the star of a general, light over his chest, and the three pips of his rank over the golden shoulder
hover = dict(sway=lambda x, y, z: np.full(len(x), 0.16, np.float32), mode=1); c_ = fig.at_chest(v(0.0, 0.900, 0.150))
p.add(Part(move(plate(outline(star(0.030, 0.011, 4)), 0.007, 0.001), c_, fig.chest), "neon", AMBER, 50, "star", 0.0026, glow=1, line=0.4, **hover))
for n in range(3): p.add(Part(move(plate(outline([(0, 0.026), (0.011, 0), (0, -0.026), (-0.011, 0)]), 0.006, 0.001), fig.shoulder[0] + v(0.030 + 0.036 * n, 0.150 - 0.020 * n, 0.0), fig.chest), "neon", AMBER, 30, f"pip{n}", 0.0026, glow=1, line=0.4, phase=0.2 * n, **hover))
