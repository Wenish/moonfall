"""Saloon Brawl: a steel-knuckled fist, a bottle that was in the way, and everything else in the air."""
from people import *

PINK, VIOLET, ICE, ACID = 0xFF4FC0, 0xA06CFF, 0x7CE8FF, 0x9CFF5A
PERSON = p = Person(rim="nocthra"); HEIGHT = 1.8
fig = Figure("m", hands=((0.30, 0.66, 0.0), (-0.3, 0.6, 0))); way = unit(v(0.80, 0.30, 0.42)); palm = (0.25, -0.88, 0.2); hand, g = fig.hand(1, way, palm, "fist", 5.2); shift = np.array([0.06, 0.62, 0.12]) - g.at; wrist = fig.wrist[1] + shift; b = wrist - way * 0.50 + v(0.02, -0.03, -0.05)
p.add(Part(move(hand, shift), "leather", 0x2A2434, 640, "hand", 0.0042, stroke=0.8), Part(rod(wrist - way * 0.02, b, 0.090, 0.135), "leather", 0x6A3A8A, 240, "sleeve", 0.0052, paint=lambda t: draw(t, line(((t.p - wrist) @ way) + 0.16, 0.014) + line(((t.p - wrist) @ way) + 0.22, 0.008), PINK, 1)))
k = np.asarray(g.up, float); n_ = np.asarray(g.out, float); c = np.asarray(g.at) + shift + n_ * 0.075 - np.asarray(g.palm) * 0.02; m = np.stack([-k, np.cross(n_, -k), n_], 1).astype(F)
if np.linalg.det(m) < 0: m[:, 1] *= -1
p.add(Part(move(fuse(box((0, 0, 0), (0.24, 0.10, 0.06), 0.014), *[move(plate(outline([(-0.026, -0.036), (0.026, -0.036), (0.030, 0.0), (0.026, 0.036), (-0.026, 0.036), (-0.030, 0.0)]), 0.10, 0.010), (x, 0, 0.03)) for x in (-0.09, -0.03, 0.03, 0.09)], k=0.004), c, m), "metal", 0xB0A8CC, 300, "knuckles", 0.0042, paint=lambda t: draw(t, line(((t.p - c) @ m)[:, 1], 0.007) * (((t.p - c) @ m)[:, 2] > 0.02), PINK, 1)))
hit = c + way * 0.16; p.add(burst(hit, 0.40, 0xFFB0F0, n=13, seed=6, thin=0.045))
# the bottle, in two halves, and what was in it
def bottle(at, up, half_, tag): s = Spot(at, up, (0, 0, 1)); f = lathe([(0, -0.20), (0.078, -0.20), (0.082, 0.02), (0.070, 0.07), (0.030, 0.12), (0.028, 0.21), (0.036, 0.215), (0.036, 0.245), (0, 0.245)], 0.008); jag = free(lambda x, y, z: (y - 0.0 - 0.030 * np.sin(np.arctan2(x, z) * 5)) * half_, v(-0.2, -0.3, -0.2), v(0.2, 0.3, 0.2)); p.add(Part(s(both(f, jag)), "holo", 0x5AE0C8, 200, f"bottle{tag}", 0.0040, glow=0.35, paint=lambda t: draw(t, line(((t.p - s.at) @ s.m)[:, 1] + 0.12, 0.030), 0xF0E8FF, 0.6)))
bottle(hit + (0.12, 0.36, -0.02), (0.55, 0.82, 0.1), -1, "a"); bottle(hit + (0.14, -0.28, 0.02), (-0.5, 0.86, 0.2), 1, "b")
rng = np.random.default_rng(2); p.add(bits([hit + (rng.uniform(-0.1, 0.34), rng.uniform(-0.30, 0.36), rng.uniform(-0.05, 0.2)) for _ in range(12)], 0.022, "holo", 0x7CF0DC, "glass", glow=0.5), Part(fuse(*[ball(hit + (rng.uniform(0.0, 0.36), rng.uniform(-0.24, 0.32), rng.uniform(0, 0.2)), 0.012 + 0.016 * rng.random()) for _ in range(11)], k=0.01), "neon", ACID, 160, "drink", 0.0040, glow=0.9))
# a stool flies too
s = Spot((-0.42, 1.10, -0.20), (0.5, 0.8, 0.3), (0.2, 0, 1)); p.add(Part(s(lathe([(0, 0.0), (0.150, 0.0), (0.160, 0.03), (0.140, 0.055), (0, 0.055)], 0.008)), "leather", 0x8A3A7A, 150, "seat", 0.0046), Part(s(fuse(*[rod((0.09 * math.cos(a), 0.0, 0.09 * math.sin(a)), (0.15 * math.cos(a), -0.30, 0.15 * math.sin(a)), 0.013) for a in (0.4, 2.0, 3.5, 5.1)], move(ring((0, 0, 0), 0.122, 0.009), (0, -0.17, 0)), k=0.004)), "metal", 0x9A92BC, 220, "legs", 0.0044))
