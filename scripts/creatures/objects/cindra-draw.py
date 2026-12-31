"""Draw!: the holster is still swinging, and the gun is already up. What's between them is only light."""
from people import *

SUN, HOT = 0xFFB44A, 0xFF5A2A
PERSON = p = Person(rim="cindra"); HEIGHT = 1.8
fig = Figure("m", hands=((0.3, 0.6, 0), (-0.42, 0.98, 0.20)), elbows=((1, -0.4, 0), (-1, 0, 0)))
# muzzle up to the left, the arm comes from the right below
aim = unit(v(-0.90, 0.36, 0.24)); up = unit(np.cross(np.cross(aim, (0, 1, 0)), aim)); hand, gr = fig.hand(1, unit(aim * 0.55 - up * 0.45), (-0.10, 0.10, 1.0), "trigger", 4.0); place = np.array([0.10, 0.92, 0.10]); shift = place - gr.at
p.add(gun("heavy", metal=0xA49AA0, body=0x342430, core=HOT, trim=0xD0482A, size=3.7, fat=1.25)(Spot(place, up, aim)))
wrist = fig.wrist[1] + shift; b = wrist + v(0.36, -0.20, -0.12); p.add(Part(move(hand, shift), "leather", 0x3A2C38, 460, "hand", 0.0038, stroke=0.8), Part(rod(wrist, b, 0.076, 0.108), "leather", 0xA84A30, 180, "sleeve", 0.0046, paint=lambda t: draw(t, line(((t.p - wrist) @ unit(b - wrist)) - 0.17, 0.012), SUN, 0.9)), Part(move(ring((0, 0, 0), 0.084, 0.014), wrist + (b - wrist) * 0.12, frame(unit(b - wrist), (0, 0, 1))), "neon", SUN, 90, "cuff", 0.0040, glow=1))
# the empty holster on its belt
flat = outline([(-0.115, 0.17), (0.115, 0.17), (0.125, 0.05), (0.075, -0.24), (0.0, -0.29), (-0.075, -0.24), (-0.125, 0.05)][::-1]); at = v(-0.30, 0.34, 0.0); m = turn(0, 18, -20); inv = lambda t: (t.p - at) @ m
p.add(Part(cut(move(plate(flat, 0.115, 0.030), at, m), move(box((0, 0.13, 0), (0.17, 0.20, 0.07), 0.02), at, m)), "leather", 0x8A3C2A, 300, "holster", 0.0046, paint=lambda t: (lambda e: (draw(t, line(e + 0.022, 0.0045) * (np.abs(((inv(t)[:, 1] / 0.030) % 1) - 0.5) < 0.32), SUN, 0.8), draw(t, line(inv(t)[:, 1] - 0.09, 0.012) * (e < -0.01), HOT, 1)))(flat(inv(t)[:, 0].astype(F), inv(t)[:, 1].astype(F)))))
p.add(Part(strand([(-0.72, 0.62, -0.06), (-0.44, 0.545, -0.05), (-0.10, 0.50, -0.05), (0.26, 0.54, -0.08)], [0.050] * 4, [0.018] * 4, out=[(0, 0, 1)] * 4, steps=16), "leather", 0x5A2A22, 200, "belt", 0.0046, paint=lambda t: draw(t, (np.abs(((t.p[:, 0] / 0.075) % 1) - 0.5) < 0.22) * step(0.030, 0.024, np.abs(t.p[:, 1] - 0.50 - 0.42 * (t.p[:, 0] + 0.10) ** 2 * 0.8)), SUN, 0.95)))
# the way it took
for n, (r, c) in enumerate(((0.0, SUN), (0.055, HOT), (0.11, HOT))): p.add(glow_line([(-0.27 + r, 0.50 + r * 0.2, 0.10), (-0.13 + r, 0.66, 0.12), (0.0 + r * 0.8, 0.78, 0.10)], 0.014 - 0.003 * n, c, f"way{n}", ends=(0.1, 1), tris=50))
