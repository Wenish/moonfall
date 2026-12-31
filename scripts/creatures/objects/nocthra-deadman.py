"""Dead Man's Hand: five cards as tall as a door, a skull on each, burning in colors that no fire has."""
from people import *

PINK, VIOLET, ICE, GOLD, DARK = 0xFF4FC0, 0xA06CFF, 0x7CE8FF, 0xFFC46A, 0x171128
PERSON = p = Person(rim="nocthra"); HEIGHT = 1.8; WIDE = 1.2
W, H = 0.185, 0.275; card = [(-W + 0.03, -H), (W - 0.03, -H), (W, -H + 0.03), (W, H - 0.03), (W - 0.03, H), (-W + 0.03, H), (-W, H - 0.03), (-W, -H + 0.03)]; pip = {"spade": lambda x, y: np.minimum(np.maximum(np.abs(x) + np.abs(y) * 0.8 - 0.030, -y - 0.012), np.minimum(np.hypot(np.abs(x) - 0.014, y + 0.008) - 0.016, np.maximum(np.abs(x) - 0.005, np.abs(y + 0.022) - 0.016))), "diamond": lambda x, y: np.abs(x) * 1.3 + np.abs(y) - 0.032}
for n in range(5):
    u = n - 2; a = math.radians(-u * 17); at = np.array([math.sin(-a) * 0.86, -0.18 + math.cos(a) * 0.98, 0.10 - 0.035 * abs(u) + 0.03 * u]); lit = (ICE, PINK, GOLD, PINK, VIOLET)[n]; kind = pip["spade" if n % 2 == 0 else "diamond"]
    def face(t, x, y, d, lit=lit, kind=kind, n=n):
        f = t.n[:, 2] > 0.3; draw(t, line(d + 0.016, 0.0050), lit, 1); fl = noise(np.stack([x * 16 + n * 7, y * 10 - 1, x * 0], 1), 5) * 0.16 + noise(np.stack([x * 34, y * 18, x * 0 + n], 1), 2) * 0.07; body = np.hypot(x / 0.125, np.maximum(-(y + 0.02) / 0.13, (y + 0.02) / 0.235)) - 1 + fl * 1.6 - 0.10; k = step(0.06, -0.10, body) * (d < -0.03) * f
        draw(t, k, mix(np.tile(rgb(lit), (len(x), 1)), rgb(DARK), step(-0.10, -0.55, body)), 0.95); draw(t, step(0.45, 0.55, skull_on(x, y + 0.025, 0.088)) * f, 0xFFFFFF, 1); draw(t, step(0.45, 0.55, 1 - skull_on(x, y + 0.025, 0.088)) * (np.hypot(x / 0.07, (y + 0.035) / 0.085) < 1) * f, 0x0A0614, 0.01)
        for sx in (1, -1): draw(t, step(0.003, -0.002, kind((x + sx * 0.140) * 1.0, (y - sx * 0.215) * sx)) * f, lit, 1)
    p.add(sheet_of(card, at, (-6, 0, math.degrees(a)), DARK, f"card{n}", thick=0.020, mat="suit", paint=face, tris=220, size=1.28, voxel=0.0040))
# chips on the way down
rng = np.random.default_rng(7)
for n, (x, y, z, r) in enumerate(((-0.52, 0.24, 0.24, 0.085), (0.50, 0.20, 0.26, 0.090), (-0.18, 0.12, 0.34, 0.095), (0.18, 0.28, 0.36, 0.080), (0.02, 0.02, 0.30, 0.085), (0.68, 0.50, 0.1, 0.065), (-0.70, 0.52, 0.1, 0.065))):
    s = Spot((x, y, z), (rng.uniform(-0.6, 0.6), rng.uniform(0.35, 0.9), 0.70), (0.2, 0.1, 1)); c = (PINK, 0x5A34B8, GOLD)[n % 3]
    def f(t, s=s, r=r): q = ((t.p - s.at) @ s.m) / r; d = np.hypot(q[:, 0], q[:, 2]); a = np.arctan2(q[:, 0], q[:, 2]); draw(t, line(d - 0.66, 0.05) + (np.abs(((a / 6.2832 * 6) % 1) - 0.5) < 0.17) * (d > 0.74), 0xFFF4FF, 0.9); draw(t, step(0.05, -0.02, np.abs(q[:, 0]) * 1.2 + np.abs(q[:, 2]) - 0.36), 0xFFF4FF, 0.9)
    p.add(Part(s(lathe([(0, -0.16 * r), (r * 0.94, -0.16 * r), (r, -0.11 * r), (r, 0.11 * r), (r * 0.94, 0.16 * r), (0, 0.16 * r)], 0.004)), "suit", c, 140, f"chip{n}", 0.0038, paint=f))
