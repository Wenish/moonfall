"""Warning Shot: a helmet, and a bolt that took off its fin. The next one won't miss."""
from people import *

ICE, SNOW = 0x4AE4FF, 0xC8F6FF
PERSON = p = Person(rim="vitrix"); HEIGHT = 1.8
fig = Figure("m", look=(4, -26, 6)); head = Head(fig, skin=0x9C6A50, jaw=1.15)
S = 3.6; c = fig.hat((0, 0.5, 0)); put = lambda parts, tag="": shifted(parts, np.array([-0.02, 0.60, 0]) - np.asarray(c) * S, None, S, tag)
p.add(put([helmet(head, 0x4A6AA8, trim=0xC8D4E8, slit=ICE, kind="closed", fin=False, tris=520), cowl(fig, 0x24345E, high=0.05, tris=260)]))
# the bolt passes just over it, from right to left
a, b = np.array([0.66, 1.16, 0.30]), np.array([-0.64, 1.02, 0.36]); q = lambda k: a + (b - a) * k
p.add(glow_line([q(0), q(0.3), q(0.7), q(0.94)], 0.030, ICE, "bolt", ends=(0.1, 1.0), tris=140), Part(fuse(rod(q(0.80), q(1.0), 0.036, 0.008), k=0), "neon", SNOW, 80, "tip", 0.0036, glow=1))
hit = q(0.52); p.add(burst(hit - (0, 0.02, 0), 0.20, 0x7CEBFF, n=11, seed=8))
rng = np.random.default_rng(5); p.add(bits([hit + (rng.uniform(-0.05, 0.36), rng.uniform(-0.05, 0.20), rng.uniform(-0.1, 0.1)) for _ in range(9)], 0.026, "metal", 0x9AB4DC, "splinters"))
