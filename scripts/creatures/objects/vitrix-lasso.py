"""Plasma Lasso: a grip of steel and leather, and a loop of light that has already found somebody."""
from people import *

ICE, SNOW = 0x4AE4FF, 0xE4FCFF
PERSON = p = Person(rim="vitrix"); HEIGHT = 1.8
s = Spot((-0.36, 0.14, 0.05), (0.50, 0.86, 0.10), (0.2, -0.15, 1)); inv = lambda t: (t.p - s.at) @ s.m
def grip(t): y = inv(t)[:, 1]; draw(t, step(0.35, 0.6, np.abs(((y / 0.045 + np.arctan2(inv(t)[:, 0], inv(t)[:, 2]) / 6.28) % 1) - 0.5) * 2) * (y > -0.05) * (y < 0.21), 0x10182E)
p.add(Part(s(lathe([(0, -0.08), (0.058, -0.08), (0.050, 0.08), (0.056, 0.22), (0, 0.22)], 0.010)), "leather", 0x4A5C8C, 200, "grip", 0.0040, paint=grip))
p.add(Part(s(fuse(lathe([(0, -0.15), (0.050, -0.15), (0.072, -0.125), (0.072, -0.085), (0, -0.085)], 0.006), lathe([(0, 0.21), (0.078, 0.21), (0.092, 0.235), (0.080, 0.285), (0.050, 0.345), (0, 0.345)], 0.006), box((0.072, 0.17, 0), (0.030, 0.10, 0.040), 0.006), k=0.002)), "metal", 0xB4C4E4, 220, "steel", 0.0040, paint=lambda t: draw(t, line(inv(t)[:, 1] - 0.262, 0.009) + line(inv(t)[:, 1] + 0.105, 0.009), ICE, 1)))
for k in (0, 1, 2): a = 2.1 * k; p.add(Part(s(plate(outline([(0.045, 0.30), (0.085, 0.33), (0.060, 0.45), (0.030, 0.41)]), 0.020, 0.003).__class__(lambda q, a=a, f=plate(outline([(0.045, 0.30), (0.085, 0.33), (0.060, 0.45), (0.030, 0.41)]), 0.020, 0.003): f(q @ turn(0, math.degrees(a), 0)), v(-0.1, 0.28, -0.1), v(0.1, 0.46, 0.1))), "metal", 0x8094C0, 40, f"claw{k}", 0.0038))
top_ = s.on(0, 0.40, 0); p.add(Part(ball(top_, 0.042), "neon", SNOW, 80, "core", 0.0038, glow=1))
# the rope: up, once around in a large loop, and back into its own knot
loop = [np.array([0.16 + math.cos(a) * 0.40, 0.80 + math.sin(a) * 0.30, 0.10 * math.sin(a * 1.0 + 0.8)]) for a in np.linspace(math.radians(215), math.radians(215 + 352), 15)]
def plasma(t): n = np.sin(t.p @ np.array([31.0, 23.0, 17.0]) + noise(t.p * 18, 2) * 6); draw(t, step(0.35, 0.85, n), SNOW, 1); draw(t, step(-0.6, -0.95, n), 0x2A86E8, 0.9)
p.add(Part(strand([top_, (top_ + loop[0]) / 2 + (-0.02, 0.05, 0.03), *loop], 0.0215, steps=90), "neon", ICE, 620, "rope", 0.0044, glow=1, hidden=False, paint=plasma), Part(ball(loop[0], 0.046), "metal", 0xB4C4E4, 90, "knot", 0.0040, paint=lambda t: draw(t, line(np.linalg.norm(t.p - loop[0], axis=1) * 0 + (t.p - loop[0])[:, 0], 0.010), ICE, 1)))
for n in range(5): a = 0.5 + 1.25 * n; c = np.array([0.16 + math.cos(a) * 0.40, 0.80 + math.sin(a) * 0.30, 0.0]); d = np.array([math.cos(a), math.sin(a), 0]); p.add(glow_line([c + d * 0.05, c + d * 0.10 + (d[1] * 0.03, -d[0] * 0.03, 0), c + d * 0.17], 0.010, ICE, f"arc{n}", ends=(1, 0.1), tris=30))
