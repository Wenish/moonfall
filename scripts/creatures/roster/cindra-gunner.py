"""The Frontier Gunner, a rebel soldier: worn rust-red jacket, chest rig, a red cloth at her neck, braided dark hair, a compact plasma carbine in both hands."""
from people import *

RED, COAT, RIG, PANTS = 0xFF5A32, 0x8A3A2A, 0x2A2A32, 0x3E3A40
CARBINE = gun("smg", metal=0x5E5C62, body=0x2A2A32, core=RED, size=1.18)
fig, arms_ = two_hands(dict(sex="f", muscle=1.12, hips=(0.016, -0.014, 0), hip=(-5, -12), sway=5, turn=-18, lean=5, look=(3, 20, -4), bust=0.90, shoulders=1.05, hands=((0.2, 0.8, 0.2), (-0.150, 0.735, 0.125)), elbows=((1, -0.8, -0.2), (-1, -0.2, -0.7)), feet=((0.115, 0.060), (-0.125, -0.060)), toes=(16, -34), knees=((0.2, 0, 1), (-0.35, 0, 1))), 1, CARBINE, (0.80, 0.30, 0.52), glove=0x3A2E2A)
PERSON = p = Person(fig, rim="cindra", side=1); p.add(arms_)
head = Head(fig, skin=0xC78A66, eyes=0xC98A3A, brows=0x2A1A16, lip=0x9A4E44, cheek=1.15, open=0.70, brow_shape=(0, 0.6), freckles=0.5, marks=lambda t, q: draw(t, (line(q[:, 1] - 0.335 - q[:, 0] * 0.12, 0.012) + line(q[:, 1] - 0.295 - q[:, 0] * 0.12, 0.008)) * (q[:, 0] < -0.12) * (q[:, 0] > -0.29) * (q[:, 2] > 0), 0xC83A24)); p.add(head.part(tris=820))
p.add(short(head, 0x4A2E28, top=0.10, front=0.08, side=0.05, back=0.08, wild=0.30, many=9, groove=0.024, nape=0.20, line=-0.02, tris=620, locks=braid([(0.22, 0.52, -0.44), (0.36, 0.30, -0.36), (0.42, 0.0, -0.08), (0.38, -0.34, 0.26), (0.34, -0.80, 0.42)], wide=0.100) + fringe("right", low=0.62, wide=1.25)))
p.add(top(fig, 0x1E1E26, "cloth", low=0.735, high=0.985, tris=260)); p.add(cargo(fig, PANTS, knees=0x4A4A54, to=0.80))
p.add(jacket(fig, COAT, "cloth", low=0.755, high=0.985, open=0.052, spread=0.8, sleeves=(0.74, 0.74), loose=0.017, thick=0.010, collar=0, cuff=0.007, tris=560, crease=0.008), collar(fig, COAT, "cloth", high=0.050, flare=0.040, gap=44), cowl(fig, 0x3A343C, high=0.036, thick=0.016, tris=260))
J = grow(fig.trunk, 0.018); p.add(plating(fig, [(0, 0.935), (0.066, 0.940), (0.074, 0.880), (0.070, 0.812), (0, 0.806)], RIG, on=J, loose=0.004, thick=0.012, mat="cloth", tris=130, name="rig", paint=lambda t: draw(t, line(fig.chest_of(t.p)[:, 1] - 0.905, 0.003), 0x0A0A10)))
for x, w in ((-0.046, 0.034), (0.0, 0.034), (0.046, 0.034)): p.add(pouch(fig, math.degrees(math.atan2(x / 0.22, 1)) if x else 0, 0.842, 0x34333C, (w, 0.058, 0.024), on=grow(fig.trunk, 0.032), chest=True, name=f"mag{x}", trim=RED if x > 0 else None))
for k in (1, -1): p.add(strap(fig, [fig.at_chest(v(k * 0.052, 0.930, 0.10)), fig.at_chest(v(k * 0.062, 1.0, 0.02)), fig.at_chest(v(k * 0.055, 0.93, -0.10))], 0.012, 0.005, RIG, on=J, tris=70, name=f"strap{k}"))
p.add(guard(fig, "arm", 0, 0.03, 0.25, 0x5E5A60, face=5, span=80, taper=(0.9, 0.7), loose=0.026, thick=0.009, ridge=0.008, trim=RED), guard(fig, "arm", 1, 0.60, 0.86, 0x3A3A44, face=10, span=75, loose=0.016))
p.add(belt(fig, 0x201C1E, y=0.716, wide=0.015, on=grow(fig.trunk, 0.016), tris=130), pouch(fig, 95, 0.705, 0x3A332E, (0.045, 0.05, 0.03)), pouch(fig, -80, 0.705, 0x3A332E, (0.05, 0.05, 0.03)), pack(fig, 0x3E3C36, (0.140, 0.170, 0.070), on=J, trim=RED, mat="cloth"))
for i in (0, 1): p.add(combat(fig, i, 0x3E2E28, t=0.78))
