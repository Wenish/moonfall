"""Bounty Collected: a machine hand, open, and the price of somebody's head on its way into it."""
from people import *

PINK, VIOLET, ICE, GOLD = 0xFF4FC0, 0xA06CFF, 0x7CE8FF, 0xFFC46A
PERSON = p = Person(rim="nocthra"); HEIGHT = 1.8
fig = Figure("m", hands=((0.30, 0.66, 0.0), (-0.3, 0.6, 0))); hand, g = fig.hand(0, (-0.86, 0.10, 0.40), (0.05, 0.96, 0.20), "claw", 5.0); shift = np.array([0.06, 0.30, 0.08]) - g.at; wrist = fig.wrist[0] + shift
def joints(t): q = np.linalg.norm(t.p - wrist, axis=1); draw(t, step(0.30, 0.55, np.abs(((q / 0.075) % 1) - 0.5) * 2) * 0.85 * (q > 0.16), 0x16121E); draw(t, line(((q / 0.075) % 1) - 0.5, 0.05) * (q > 0.16), PINK, 1); draw(t, line(q - 0.10, 0.008), PINK, 1)
b = wrist + v(0.40, -0.10, -0.12); p.add(Part(move(hand, shift), "metal", 0x8A84A4, 640, "hand", 0.0040, paint=joints, stroke=0.8), Part(rod(wrist + (b - wrist) * 0.06, b, 0.088, 0.125), "suit", 0x2A2438, 200, "arm", 0.0050, paint=lambda t: draw(t, line((((t.p - wrist) @ unit(b - wrist)) / 0.10 % 1) - 0.5, 0.06), VIOLET, 1)), Part(move(ring((0, 0, 0), 0.098, 0.020), wrist + (b - wrist) * 0.14, frame(unit(b - wrist), (0, 1, 0))), "gold", GOLD, 120, "cuff", 0.0044))
def chip(at, up, r, n, color):
    s = Spot(at, up, (0.2, 0.1, 1)); flat = lambda q: np.hypot(q[:, 0], q[:, 2])
    def f(t): q = ((t.p - s.at) @ s.m) / r; a = np.arctan2(q[:, 0], q[:, 2]); d = flat(q); draw(t, line(d - 0.70, 0.05) * (np.abs(q[:, 1]) > 0.10), 0xFFFFFF, 1); draw(t, (np.abs(((a / 6.2832 * 6) % 1) - 0.5) < 0.16) * (d > 0.76), 0xFFFFFF, 0.9); draw(t, step(0.05, -0.02, outline(star(0.46, 0.20))(q[:, 0].astype(F), -q[:, 2].astype(F))) * (np.abs(q[:, 1]) > 0.10), 0xFFFFFF, 1)
    p.add(Part(s(lathe([(0, -0.13 * r), (r * 0.95, -0.13 * r), (r, -0.09 * r), (r, 0.09 * r), (r * 0.95, 0.13 * r), (0, 0.13 * r)], 0.004)), "neon", color, 150, f"chip{n}", 0.0040, glow=0.85, paint=f))
rng = np.random.default_rng(9)
for n, (x, y, z, r) in enumerate(((-0.10, 0.46, 0.14, 0.120), (0.02, 0.62, 0.06, 0.115), (-0.24, 0.70, 0.16, 0.110), (-0.06, 0.86, 0.08, 0.110), (0.16, 0.96, 0.02, 0.095), (-0.18, 1.08, 0.05, 0.090), (0.04, 1.22, 0.0, 0.080))): chip((x, y, z), (rng.uniform(-0.6, 0.6), rng.uniform(0.35, 0.9), 0.75), r, n, (PINK, VIOLET, GOLD, PINK, VIOLET, GOLD, PINK)[n])
for n, x in enumerate((-0.32, 0.26, 0.10, -0.14)): p.add(glow_line([(x, 1.30 - 0.06 * n, -0.05), (x, 1.02 - 0.05 * n, -0.05), (x * 0.9, 0.78, -0.05)], 0.008, (VIOLET, PINK)[n % 2], f"rain{n}", ends=(0.1, 1), tris=30))
