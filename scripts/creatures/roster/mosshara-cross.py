"""Alexander Cross, High Marshal: upright in a white coat with tails, the rifle at rest on his shoulder, the star of his office glowing over his palm."""
from people import *

LAW, GOLD, WHITE, DEEP = 0x5AF08A, 0xF0BC58, 0xE6E4DC, 0x2E5A4A
fig = Figure("m", muscle=1.02, hips=(0.014, 0, 0), hip=(-4, -6), sway=4, turn=6, lean=-3, look=(-9, -6, 2),
             hands=((0.325, 0.850, 0.235), (-0.215, 0.850, 0.185)), elbows=((1, -0.6, -0.5), (-1, -0.8, -0.1)), feet=((0.105, -0.030), (-0.125, 0.060)), toes=(22, -26), knees=((0.2, 0, 1), (-0.3, 0, 1)))
PERSON = p = Person(fig); head = Head(fig, skin=0xDEA684, eyes=0x6AE0A0, brows=0x5A5660, lip=0xA0605A, brow_shape=(-0.3, 0.8), smile=0.0, old=0.75, jaw=1.20, cheek=0.95); p.add(head.part(tris=860))
p.add(Part(fuse(fig.throat, k=0), "skin", head.c["skin"], 90, "neck"))
def silver(t): q = head.inside(t.p); draw(t, step(0.62, 0.40, q[:, 1]) * step(0.26, 0.33, np.abs(q[:, 0])) * 0.75 + 0.55 * line(np.abs(q[:, 0] - 0.10) - 0.0, 0.035) * (q[:, 1] > 0.85), 0xC8CCD8)
p.add(short(head, 0x453E4C, top=0.10, front=0.15, side=0.030, back=0.07, wild=0.35, many=8, tris=520, paint=silver)); p.add(beard(head, 0x6A6472, full=0.62, long=0.0, tris=220, tips=0xC8CCD8))

low = trousers(fig, DEEP, "cloth", loose=0.009, top=0.745, tris=420, paint=lambda t: [draw(t, line(fig.limb_of("leg", i, t.p)[1] - 8, 7) * ((t.p[:, 0] - fig.hips[0]) * (1 - 2 * i) > 0), GOLD) for i in (0, 1)]); p.add(low)
def tunic(t):
    q = fig.chest_of(t.p); x, y, z = q.T; front = z > 0; draw(t, line(x - 0.030, 0.0030) * front, GOLD); draw(t, step(0.0072, 0.0050, np.hypot(np.abs(x) - 0.030, (y - 0.772) % 0.044 - 0.022)) * front * (y < 0.96), GOLD)
p.add(top(fig, DEEP, "cloth", low=0.735, high=1.020, loose=0.008, tris=300, paint=tunic, name="tunic"))
def trim(t):
    q = fig.chest_of(t.p); x, y, z = q.T; draw(t, line(np.abs(x) - 0.070 - (0.90 - y) * 0.06, 0.0075) * (z > 0) * (y < 0.985), GOLD)
    for i in (0, 1): u, _ = fig.limb_of("arm", i, t.p); on = x * (1 - 2 * i) > 0.14; draw(t, step(0.77, 0.785, u) * on, DEEP); draw(t, line(u - 0.775, 0.010) * on, LAW, 1)
p.add(jacket(fig, WHITE, "cloth", low=0.745, high=1.000, open=0.066, spread=0.95, sleeves=(0.90, 0.90), loose=0.018, thick=0.011, collar=0.040, tris=540, paint=trim, cuff=0.007))
def edge(t): a, b = tails.field.uv(t.p).T; draw(t, np.maximum(step(0.925, 0.940, a), step(0.045, 0.036, np.minimum(b, 1 - b))), GOLD); draw(t, np.maximum(line(a - 0.900, 0.008), 0), LAW, 1)
tails = skirts(fig, WHITE, "cloth", top_=0.760, length=0.560, spread=0.10, back=0.20, gap=48, wind=(-0.05, 0.03, -0.04), tris=440, paint=edge, on=low.field, start=0.020); p.add(tails)
p.add(belt(fig, 0x6A4A34, y=0.752, wide=0.017, over=0.026, tris=150)); p.add(Part(buckle(fig, box((0, 0, 0), (0.050, 0.040, 0.010), 0.004), 0.752, on=grow(low.field, 0.018)), "gold", GOLD, 50, "buckle", 0.0030))
for i in (0, 1): p.add(boot(fig, i, 0xD8D4CC, "metal", t=0.57, loose=0.012, tris=300, paint=lambda t, i=i: (draw(t, line((fig.limb_of("leg", i, t.p)[0] * 9) % 1 - 0.5, 0.05), 0x7A7884), draw(t, line(fig.limb_of("leg", i, t.p)[0] - 0.595, 0.009), GOLD))))
# shoulders of gold, in layers
for i, k in ((0, 1), (1, -1)): p.add(Part(move(fuse(*[ball((k * (0.006 + 0.017 * n), 0.022 - 0.022 * n, 0), (0.062 - 0.003 * n, 0.024, 0.060 - 0.003 * n)) for n in range(3)], k=0.002), fig.shoulder[i] + v(k * 0.008, 0.012, 0), fig.chest), "gold", GOLD, 170, f"pad{i}", 0.0036))
p.add(strap(fig, [fig.at_chest(v(x, y, z)) for x, y, z in ((0.10, 0.99, 0.02), (0.045, 0.915, 0.14), (-0.035, 0.830, 0.14), (-0.095, 0.765, 0.05))], 0.0125, 0.005, 0x6A4A34, over=0.034, tris=80))
p.add(Part(buckle(fig, badge(0.023, 5, 0.008), 0.915, 0.074, 0.030, on=fig.trunk), "gold", GOLD, 100, "star", 0.0026, fine=1.3))

left, g0 = fig.hand(0, (0.25, 0.15, 1), (-0.1, 1, 0), "open", 1.1); right, g1 = fig.hand(1, (0.10, 0.15, 1), (0.9, 0, -0.1), "fist", 1.1); p.add(Part(left, "cloth", 0xF0EEE6, 190, "hand0", 0.0030, fine=1.2), Part(right, "cloth", 0xF0EEE6, 180, "hand1", 0.0030, fine=1.2))
# the rifle leans on his right shoulder
way = v(-0.20, 0.93, -0.50); gun = rifle(size=1.42, long=1.12, metal=0xE8DCC0, body=0x3E7A62, core=LAW, gold=GOLD, tris=(170, 90, 56)); p.add(gun(floating(g1.at - v(0, 0.012, 0), (0.25, 0.45, 0.86), way), "0"))
# his office, over the open hand
at = g0.at + v(0.0, 0.135, 0.02); m = turn(-10, 12, 0); p.add(Part(move(fuse(badge(0.062, 5, 0.010), move(ring((0, 0, 0), 0.074, 0.0042), (0, 0, 0), turn(90, 0, 0)), k=0.001), at, m), "neon", LAW, 190, "law", 0.0034, glow=1, line=0.4, mode=1, phase=0.4, sway=lambda x, y, z: np.full(len(x), 0.22, np.float32), paint=lambda t: draw(t, step(0.020, 0.016, np.linalg.norm(t.p - at, axis=1)), 0xE8FFE8, 1)))
