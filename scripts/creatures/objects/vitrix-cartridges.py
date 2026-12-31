"""Energy Cartridges: glass and steel, each with a small storm inside, on a belt that has seen some deserts."""
from people import *

ICE, SNOW = 0x4AE4FF, 0xE0FBFF
PERSON = p = Person(rim="vitrix"); HEIGHT = 1.8
curve = [(-0.66, 0.44), (-0.34, 0.30), (0.0, 0.26), (0.34, 0.30), (0.66, 0.44)]; belt_ = strand([(x, y, -0.10 + 0.5 * abs(x) ** 2 * -0.4) for x, y in curve], 0.115, 0.022, out=[(0, 0.10, 1)] * 5, steps=24, tip=0.1)
p.add(Part(belt_, "leather", 0x35405E, 300, "belt", 0.0046, paint=lambda t: draw(t, step(0.45, 0.65, np.abs(((t.p[:, 0] / 0.030) % 1) - 0.5) * 2) * step(0.005, 0.003, np.abs(np.abs(t.p[:, 1] - 0.26 - 0.40 * t.p[:, 0] ** 2) - 0.095)), 0x9AC4E8)))
for n, x in enumerate((-0.48, -0.24, 0.0, 0.24, 0.48)):
    y = 0.26 + 0.40 * x * x + (0.10 if n == 2 else 0) + (0.05 if n in (1, 3) else 0); s = Spot((x, y, 0.045), (x * 0.45, 1, 0.10), (0, -0.10, 1)); R = 0.082
    def storm(t, s=s, n=n): q = (t.p - s.at) @ s.m; a = np.arctan2(q[:, 0], q[:, 2]); w = np.sin(a * 2 + q[:, 1] * 26 + n * 2 + noise(q * 16, n) * 5); t.color[:] = mix(np.tile(rgb(0x1A4AA8), (len(t.p), 1)), rgb(ICE), step(-0.3, 0.6, w)); draw(t, step(0.70, 0.95, w), SNOW, 1); t.glow[:] = 0.45 + 0.5 * step(-0.2, 0.8, w)
    p.add(Part(s(lathe([(0, 0.02), (R * 0.86, 0.02), (R * 0.86, 0.36), (R * 0.70, 0.42), (0, 0.42)], 0.008)), "neon", ICE, 200, f"glass{n}", 0.0042, glow=0.8, paint=storm))
    p.add(Part(s(fuse(lathe([(0, -0.075), (R * 0.95, -0.075), (R, -0.05), (R, 0.045), (R * 0.90, 0.06), (0, 0.06)], 0.006), lathe([(0, 0.37), (R * 0.96, 0.37), (R * 0.90, 0.42), (R * 0.55, 0.475), (0, 0.475)], 0.006), *[rod((R * 0.93 * math.sin(a), 0.03, R * 0.93 * math.cos(a)), (R * 0.93 * math.sin(a), 0.40, R * 0.93 * math.cos(a)), 0.0095) for a in (0.95, 2.6, 4.2, 5.33)], k=0.002)), "metal", 0xA8BCE0, 260, f"cage{n}", 0.0040, paint=lambda t, s=s: draw(t, line(((t.p - s.at) @ s.m)[:, 1] + 0.012, 0.010), ICE, 1)))
    p.add(Part(s(fuse(move(ring((0, 0, 0), R + 0.010, 0.017, flat=2.2), (0, 0.02, 0)), k=0)), "leather", 0x232B44, 90, f"loop{n}", 0.0044))
for n, (x, y) in enumerate(((-0.30, 0.98), (0.10, 1.12), (0.42, 0.98))): p.add(glow_line([(x, y, 0.05), (x + 0.04, y + 0.06, 0.05), (x - 0.01, y + 0.09, 0.05), (x + 0.05, y + 0.17, 0.05)], 0.009, ICE, f"arc{n}", tris=40))
