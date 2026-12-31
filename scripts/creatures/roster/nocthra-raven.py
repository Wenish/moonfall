"""Raven Lux, an assassin in black: an asymmetric cropped jacket over a fitted suit with armor, light in her short hair, one silenced pistol raised, one low."""
from people import *

ICE, SUIT, PLATE, JACKET = 0x5CF0FF, 0x3A3260, 0x232030, 0x7A3A9C
fig = Figure("f", muscle=1.08, hips=(0.022, -0.012, 0), hip=(-7, -14), sway=8, turn=22, lean=2, look=(4, -20, 5), heel=0.0, bust=0.92, shoulders=1.04, hands=((0.250, 0.610, 0.030), (-0.215, 0.905, 0.120)), elbows=((1, 0, -0.8), (-1, -0.9, -0.1)), feet=((0.095, -0.040), (-0.125, 0.085)), toes=(30, -16), knees=((0.3, 0, 1), (-0.2, 0, 1)))
PERSON = p = Person(fig, rim="nocthra", side=-1)
head = Head(fig, skin=0x9C6248, eyes=0x6CF4FF, brows=0x14101A, lip=0x7A3440, glow_eyes=0.3, jaw=1.02, cheek=1.25, open=0.68, brow_shape=(0, 0.7), marks=lambda t, q: draw(t, line(q[:, 0] - 0.150, 0.0065) * (q[:, 1] > 0.20) * (q[:, 1] < 0.36) * (q[:, 2] > 0), ICE, 1)); p.add(head.part(tris=840))
L = [([(-0.10, 1.03, 0.10), (0.06, 1.09, 0.33), (0.25, 0.92, 0.44), (0.365, 0.62, 0.36), (0.375, 0.26, 0.30)], [0.05, 0.10, 0.11, 0.085, 0.006], [0.03, 0.045, 0.04, 0.03, 0.006]), ([(-0.10, 1.03, 0.02), (0.14, 1.08, 0.22), (0.36, 0.82, 0.26), (0.44, 0.45, 0.18), (0.41, 0.08, 0.20)], [0.05, 0.11, 0.12, 0.10, 0.006], [0.03, 0.05, 0.045, 0.035, 0.006]), ([(-0.08, 1.04, 0.14), (-0.02, 1.08, 0.38), (0.10, 0.94, 0.47), (0.20, 0.72, 0.44)], [0.04, 0.07, 0.06, 0.005], [0.03, 0.04, 0.03, 0.005]), ([(0.05, 1.0, -0.20), (0.36, 0.85, -0.18), (0.47, 0.50, -0.10), (0.45, 0.12, 0.02)], [0.06, 0.12, 0.12, 0.006], [0.04, 0.05, 0.045, 0.006]), ([(0.05, 0.98, -0.32), (0.25, 0.75, -0.50), (0.31, 0.45, -0.50), (0.32, 0.10, -0.34)], [0.07, 0.12, 0.12, 0.006], [0.04, 0.05, 0.045, 0.006])]
p.add(short(head, 0x2E2840, top=0.09, front=0.05, side=0.015, back=0.045, flow="left", wild=0.15, many=6, groove=0.016, nape=0.24, tris=560, locks=L))
S = lambda pts: strand([head.at(*q) for q in pts], np.array([0.004, 0.012, 0.013, 0.003]) * fig.size, np.array([0.004, 0.010, 0.010, 0.003]) * fig.size, steps=14)
p.add(Part(fuse(S([(0.10, 1.075, 0.33), (0.30, 0.90, 0.445), (0.405, 0.60, 0.375), (0.395, 0.30, 0.325)]), S([(0.20, 1.075, 0.20), (0.42, 0.80, 0.27), (0.485, 0.45, 0.20), (0.43, 0.12, 0.215)])), "neon", ICE, 120, "strands", 0.0028, glow=1, line=0.4))
p.add(suit(fig, SUIT, "suit", low=0.72, arms=(0.93, 0.93), tris=900, high=1.03, crease=0.0030))
p.add(plating(fig, [(0, 0.955), (0.052, 0.965), (0.074, 0.905), (0.060, 0.835), (0, 0.815)], PLATE, loose=0.005, thick=0.008, ridge=0.006, tris=130, name="chest"), plating(fig, [(0, 0.800), (0.045, 0.812), (0.036, 0.765), (0, 0.748)], PLATE, loose=0.005, thick=0.006, tris=60, name="belly", trim=ICE))
p.add(jacket(fig, JACKET, "leather", low=0.860, high=0.985, open=0.075, spread=0.75, sleeves=(0.55, 0.30), loose=0.018, thick=0.010, collar=0, tris=460, crease=0.006), collar(fig, JACKET, high=0.075, flare=0.034, gap=38, trim=ICE))
p.add(guard(fig, "arm", 1, 0.02, 0.24, PLATE, face=10, span=88, taper=(0.9, 0.5), point=(0.0, 0.05), loose=0.024, thick=0.009, ridge=0.014, trim=ICE), guard(fig, "arm", 0, 0.60, 0.88, PLATE, face=20, span=80, point=(0.04, 0.0), loose=0.010))
p.add(belt(fig, 0x1B1A24, y=0.712, wide=0.014, tris=130, over=0.010, tilt=(0.012, 0)), pouch(fig, 78, 0.700, 0x2A2836), pouch(fig, 118, 0.704, 0x2A2836), pouch(fig, -120, 0.706, 0x2A2836, (0.05, 0.04, 0.026)), holster(fig, 1, 0x1B1A24, 0.20, 1.0, trim=ICE, tris=80))
for i in (0, 1): p.add(combat(fig, i, 0x262431, t=0.70, plate=PLATE, accent=ICE if i == 1 else None))
p.add(guard(fig, "leg", 0, 0.10, 0.36, PLATE, face=30, span=62, taper=(0.9, 0.5), point=(0, 0.05), loose=0.008, thick=0.008, ridge=0.010), guard(fig, "leg", 1, 0.43, 0.56, PLATE, span=60, loose=0.008, ridge=0.012))


def silenced(place, tag):
    inv = undo(place, 1.12); return gun("pistol", metal=0x4C4E64, body=0x20202C, core=ICE, size=1.12)(place, tag) + [Part(place(rod((0, 0.060, 0.135), (0, 0.060, 0.255), 0.0155), size=1.12), "metal", 0x3A3B4C, 70, f"silencer{tag}", 0.0030, line=0.7, paint=lambda t: draw(t, line(((inv(t.p)[:, 2]) / 0.024) % 1 - 0.5, 0.08) * (inv(t.p)[:, 2] > 0.16) * (inv(t.p)[:, 2] < 0.235), ICE, 1))]


p.add(hold(fig, 1, silenced, (0.10, 0.93, 0.36), (0.1, -0.3, -1))[0], hold(fig, 0, silenced, (0.30, -0.85, 0.42), (0.2, 0.4, 1))[0])
