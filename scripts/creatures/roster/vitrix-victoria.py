"""Victoria Steele, sheriff: a high blonde ponytail, a fitted uniform under a long white coat, the double-barrelled shotgun resting on her shoulder."""
from people import *

ICE, GOLD, NAVY, WHITE = 0x46D8FF, 0xF0C060, 0x2A3E78, 0xE4E6F0
fig = Figure("f", tall=1.0, hips=(-0.014, 0, 0), hip=(5, 8), sway=-6, turn=-8, look=(-8, 8, 3), heel=0.03, hands=((0.215, 0.905, 0.170), (-0.215, 0.700, 0.000)), elbows=((1, -0.9, -0.1), (-1, 0.05, -1)), feet=((0.120, 0.060), (-0.100, -0.020)), toes=(20, -26), knees=((0.35, 0, 1), (-0.25, 0, 1)))
PERSON = p = Person(fig); head = Head(fig, skin=0xF0C0A0, eyes=0x4A90F0, brows=0x9A7040, lip=0xC04858, shadow=0x5A78B0, jaw=0.96, chin=1.02, cheek=1.10, nose=0.95, brow_shape=(0.2, 0.9), smile=0.1); p.add(head.part(tris=820))
p.add(pulled(head, 0xE8BC62, locks=tail(at=(0, 0.92, -0.42), end=(-0.20, -0.55, -0.70), wide=0.17, up=0.20, count=7) + fringe("right", 0.62, 0.9), tips=0xFFE8B0, tris=900, sway=lambda x, y, z: 0.35 * smooth(-0.02, -0.12, z)))
p.add(Part(head.put(move(ring((0, 0, 0), 0.075, 0.030), (0, 0.95, -0.43), turn(60, 0, 0))), "neon", ICE, 60, "tie", glow=1))
def uniform(t):
    q = fig.chest_of(t.p); x, y, z = q.T; draw(t, step(0.052, 0.046, np.abs(x)) * (z > 0) * (y > 0.76), 0x3E5AA8); draw(t, line(np.abs(x) - 0.050, 0.004) * (z > 0) * (y > 0.75), GOLD); draw(t, step(0.0060, 0.0040, np.hypot(np.abs(x) - 0.030, ((y - 0.78) % 0.040) - 0.020)) * (z > 0) * (y > 0.78) * (y < 0.97), GOLD); stripe(fig, ICE)(t)
p.add(suit(fig, NAVY, "suit", low=0.66, arms=(0, 0), tris=720, paint=uniform))
star_ = buckle(fig, badge(0.022, 6, 0.007), 0.935, x=0.056, chest=True, on=grow(fig.trunk, 0.020)); p.add(Part(star_, "gold", GOLD, 90, "badge", 0.0026, fine=1.6))
trim = paints(piping(fig, GOLD, 0.074, wide=0.006, glow=0), bands(fig, ICE, "arm", (0.86,), 0.014), bands(fig, GOLD, "arm", (0.80,), 0.008, 0))
p.add(jacket(fig, WHITE, "cloth", low=0.750, high=0.990, open=0.074, spread=0.95, sleeves=(0.92, 0.92), loose=0.014, thick=0.010, collar=0.034, tris=520, paint=trim, crease=0.0018))
tails = skirts(fig, WHITE, "cloth", top_=0.760, length=0.52, spread=0.13, back=0.20, gap=66, wind=(-0.08, 0.03, -0.05), tris=440, start=0.020, paint=edges(lambda: tails.field, ICE, 0.028, 0.035)); p.add(tails)
p.add(belt(fig, 0x24305A, y=0.728, wide=0.014, tris=120, over=0.008), Part(buckle(fig, box((0, 0, 0), (0.044, 0.034, 0.008), 0.004), 0.728, out=0.012), "gold", GOLD, 50, "buckle"))
for i in (0, 1): p.add(boot(fig, i, 0xD8DCEA, t=0.56, tris=290, paint=bands(fig, ICE, "leg", (0.585,), 0.008)))
hold, g = fig.hand(0, (0.15, 0.5, 0.9), (-0.9, 0.35, 0.1), "trigger", 1.12); rest, _ = fig.hand(1, (0.3, -0.75, 0.5), (0.9, 0.2, -0.3), "relaxed", 1.1)
p.add(Part(hold, "leather", 0x24305A, 180, "hand0", 0.0028, fine=1.2), Part(rest, "leather", 0x24305A, 150, "hand1", 0.0030))
gun = rifle(size=1.35, long=1.10, metal=0xC4CEE4, body=0x34488A, core=ICE, scope=False, double=True, gold=GOLD, fat=1.35, tris=(190, 130, 0))
p.add(gun(floating(g.at, (0.30, 0.45, 0.85), (0.22, 0.85, -0.50))))
