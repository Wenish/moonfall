"""Cherry Dynamite: pink twin tails, a cropped bomber, a pack of glowing charges, and a grenade launcher too big for her, held in both hands."""
from people import *

PINK, HOT, YEL, RED = 0xFF4A98, 0xFF8A3A, 0xFFD84A, 0xE02848
fig = Figure("f", hips=(0.012, -0.010, 0), hip=(-6, -12), sway=8, turn=16, lean=2, look=(-7, -14, -8), hands=((0.110, 0.800, 0.235), (-0.215, 0.755, 0.095)), elbows=((1, -0.5, -0.2), (-1, -0.2, -0.7)), feet=((0.150, -0.030), (-0.135, 0.075)), toes=(32, -16), knees=((0.4, 0, 1), (-0.3, 0, 1)), heel=0.012)
PERSON = p = Person(fig); head = Head(fig, skin=0xF4C4A8, eyes=0x48C8F0, brows=0xB03468, lip=0xE04070, shadow=0xE06AA0, wide=1.03, jaw=0.88, cheek=1.12, nose=0.90, eye=1.24, smile=0.9, freckles=0.5, brow_shape=(0.5, 0.0)); p.add(head.part(tris=820))
L = [l for k in (1, -1) for l in tail(at=(0.34 * k, 0.86, -0.20), end=(0.72 * k, -0.15, -0.18), wide=0.15, up=0.20, count=6, seed=3 + k)]
p.add(pulled(head, 0xFF5FA8, locks=L + fringe("bangs"), tips=0xFFC24A, tris=1050, sway=lambda x, y, z: 0.40 * smooth(0.10, 0.20, np.abs(x)), phase=0.3))
for k in (1, -1): p.add(Part(head.put(ball((0.345 * k, 0.89, -0.21), (0.050, 0.070, 0.070))), "neon", YEL, 40, f"tie{k}", glow=1))
p.add(bare(fig, head, arms=(0, 0), tris=240)); p.add(top(fig, 0x2E2030, "cloth", low=0.835, high=0.955, neck=(0.045, 0.020), loose=0.006, tris=200, paint=lambda t: draw(t, line(fig.chest_of(t.p)[:, 1] - 0.842, 0.005), YEL, 1)))
def bomber(t):
    q = fig.chest_of(t.p); draw(t, step(0.845, 0.838, q[:, 1]) * (np.abs(q[:, 0]) < 0.14), 0x3A2234); piping(fig, YEL, 0.058)(t); bands(fig, 0x3A2234, "arm", (0.88,), 0.040, 0)(t); bands(fig, YEL, "arm", (0.80,), 0.010)(t)
p.add(jacket(fig, RED, "silk", low=0.818, high=0.985, open=0.056, spread=1.15, sleeves=(0.92, 0.92), loose=0.020, thick=0.012, collar=0.022, tris=560, paint=bomber, crease=0.004))
p.add(trousers(fig, 0x3A2A40, "suit", loose=0.004, top=0.70, to=0.68, tris=380, paint=paints(stripe(fig, PINK), bands(fig, PINK, "leg", (0.36,), 0.008))))
def shorts(t): q = fig.hips_of(t.p); draw(t, line(np.abs(q[:, 0]) - 0.070, 0.002) * (q[:, 2] > 0), 0xE8B060)
p.add(trousers(fig, 0x4A6AA8, "denim", loose=0.012, top=0.735, to=0.13, tris=280, paint=shorts, name="shorts", crease=0.003))
p.add(belt(fig, 0x8A3040, y=0.722, wide=0.013, tris=120, over=0.014), Part(buckle(fig, fuse(ball((0.012, -0.004, 0), 0.013), ball((-0.012, -0.007, 0), 0.013), rod((0.012, 0.004, 0), (0.002, 0.026, 0), 0.0025), rod((-0.012, 0.003, 0), (0.002, 0.026, 0), 0.0025), k=0.001), 0.722, out=0.024), "neon", 0xFF3050, 90, "cherries", 0.0026, glow=0.9))
for i in (0, 1): p.add(boot(fig, i, 0x4A2A3C, t=0.68, tris=290, loose=0.014, toe=0.9, paint=paints(bands(fig, PINK, "leg", (0.70, 0.80), 0.010))))
# the pack
back = lambda *q: fig.at_chest(v(*q)); m = fig.chest
p.add(Part(move(box((0, 0, 0), (0.150, 0.170, 0.070), 0.016), back(0, 0.885, -0.115), m), "leather", 0x6A2438, 110, "pack"))
for n, (x, y) in enumerate(((-0.055, 0.985), (0.0, 1.005), (0.055, 0.985), (-0.095, 0.90), (0.095, 0.90))): p.add(Part(fuse(rod(back(x, y - 0.05, -0.125), back(x, y + 0.045, -0.125), 0.020), k=0), "neon", (HOT, YEL, HOT, PINK, PINK)[n], 60, f"charge{n}", glow=0.95, paint=lambda t: draw(t, step(0.5, 0.7, np.abs(((t.p[:, 1] * 26) % 1) - 0.5) * 2), RED)))
# the launcher, across her
left, g0 = fig.hand(0, (-0.75, 0.15, 0.55), (-0.2, 0.7, -0.5), "fist", 1.12); right, g1 = fig.hand(1, (0.30, -0.15, 1), (0.95, 0.1, -0.2), "trigger", 1.12)
p.add(Part(left, "leather", 0x3A2234, 160, "hand0", 0.0030), Part(right, "leather", 0x3A2234, 170, "hand1", 0.0030))
way = unit(g0.at - g1.at + v(0, -0.02, 0.05)); place = floating(g1.at, (0.15, 1, -0.2), way)
tube = fuse(rod((0, 0.055, -0.03), (0, 0.055, 0.30), 0.036), move(ring((0, 0, 0), 0.034, 0.011), (0, 0.055, 0.30), turn(90, 0, 0)), box((0, 0.045, -0.06), (0.040, 0.055, 0.080), 0.010), strand([(0, 0.02, 0), (0, -0.045, -0.018)], [0.013, 0.013], [0.010, 0.010], steps=4), k=0.004); inv = undo(place, 1.0)
def stickers(t):
    x, y, z = inv(t.p).T; a = np.arctan2(x, y - 0.055); draw(t, step(0.030, 0.026, np.hypot(x, y - 0.055)) * (z > 0.295), YEL, 1)
    for n, (s, u, c) in enumerate(((0.06, 1.0, YEL), (0.12, 2.0, 0x48C8F0), (0.18, 0.7, 0xFFFFFF), (0.24, 1.8, PINK), (0.09, -1.4, PINK), (0.16, -2.2, YEL), (0.23, -1.2, 0x48C8F0))): d = np.hypot(z - s, (np.angle(np.exp(1j * (a - u)))) * 0.036); an = np.arctan2(z - s, a - u); draw(t, step(0.0170, 0.0150, d * (1.15 + 0.22 * np.cos(an * (5 if n % 2 else 3)))), c)
p.add(Part(place(tube), "metal", 0xC03A58, 330, "launcher", 0.0036, paint=stickers, fine=1.5))
dr = move(lathe([(0, -0.035), (0.044, -0.035), (0.048, -0.02), (0.048, 0.02), (0.044, 0.035), (0, 0.035)], 0.004), (0, 0.012, 0.075), turn(90, 0, 0))
def shells(t): x, y, z = inv(t.p).T; a = np.arctan2(x, y - 0.012); draw(t, step(0.45, 0.65, np.abs(((a * 6 / 6.2832) % 1) - 0.5) * 2) * (np.abs(z - 0.075) < 0.026), HOT, 1)
p.add(Part(place(dr), "metal", 0x4A2A40, 110, "drum", 0.0036, paint=shells))
