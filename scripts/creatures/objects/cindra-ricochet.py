"""Ricochet: one shot, three walls. A bolt that knows its angles."""
from people import *

SUN, HOT = 0xFFC45A, 0xFF5A2A
PERSON = p = Person(rim="cindra"); HEIGHT = 1.8
path = [np.array(q, float) for q in ((-0.62, 0.20, 0.10), (-0.10, 1.02, 0.06), (0.26, 0.28, 0.02), (0.60, 0.98, 0.10))]
for n, (at, look_) in enumerate(((path[1], (0.0, 0.0, 180)), (path[2], (0, 0, 0)))):
    s = 1 if n == 0 else -1; m = turn(12 * s, 0, (-8, 12)[n]); flat = [(-0.24, 0.0), (-0.20, 0.10 * s), (0.17, 0.12 * s), (0.25, 0.03 * s), (0.20, -0.004 * s), (-0.20, -0.006 * s)]; flat = flat if s > 0 else flat[::-1]
    inv = lambda t, at=at, m=m: (t.p - at) @ m
    def steel(t, inv=inv, s=s): x, y, z = inv(t).T; r = np.hypot(x, z - 0.05); draw(t, step(0.13, 0.02, r) * (np.abs(y) < 0.03), HOT, 0.9); draw(t, step(0.018, 0.012, np.abs(np.abs(x) - 0.15) + np.abs(y - 0.055 * s) * 0.6), 0x1A1218); draw(t, line(y - 0.085 * s, 0.006), 0xE0A03A)
    p.add(Part(move(plate(outline(flat), 0.26, 0.012), at, m), "metal", 0x8A6A64, 170, f"wall{n}", 0.0046, paint=steel))
for n in range(3): p.add(glow_line([path[n] + (path[n + 1] - path[n]) * k for k in (0.02, 0.3, 0.7, 0.98)], 0.017 + 0.004 * n, (HOT, 0xFF8A3A, SUN)[n], f"track{n}", tris=90))
p.add(burst(path[1] - (0, 0.02, -0.06), 0.24, HOT, "hit0", n=11, seed=2), burst(path[2] + (0, 0.02, 0.08), 0.22, 0xFF8A3A, "hit1", n=11, seed=5))
d = (path[3] - path[2]) / np.linalg.norm(path[3] - path[2]); p.add(Part(fuse(rod(path[3] - d * 0.10, path[3] + d * 0.02, 0.040), rod(path[3] + d * 0.02, path[3] + d * 0.12, 0.040, 0.006), k=0.004), "neon", 0xFFE6A8, 110, "round", 0.0036, glow=1), Part(move(ring((0, 0, 0), 0.044, 0.010), path[3] - d * 0.055, frame(d, (0, 0, 1))), "gold", 0xE09A44, 70, "band", 0.0034))
rng = np.random.default_rng(6); p.add(bits([path[1] + rng.uniform(-0.2, 0.2, 3) - (0, 0.16, -0.1) for _ in range(6)] + [path[2] + rng.uniform(-0.2, 0.2, 3) + (0, 0.16, 0.1) for _ in range(6)], 0.016, "metal", 0xC89A80, "splinters"))
