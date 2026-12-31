"""Standard Plasma Pistol: what every crew on the frontier is handed, worn at the edges, its core glowing through the slots."""
from people import *

SUN = 0xFF7A2E
PERSON = p = Person(rim="cindra"); HEIGHT = 1.8
at = Spot((0.20, 0.40, 0), (0.20, 0.96, 0.02), (-0.94, 0.20, 0.30)); it = gun("pistol", metal=0x7A666A, body=0x2C2430, core=SUN, trim=0xC24A2C, size=5.6, fat=1.35, tris=1.6); p.add(it(at))
m = at.on(*it.muzzle); w = np.array([-0.94, 0.20, 0.30]); p.add(burst(m + w * 0.05, 0.16, 0xFFB04A, n=9, seed=4), glow_line([m + w * 0.02, m + w * 0.20], 0.026, SUN, "bolt", ends=(1.0, 0.2)))
# its magazine floats under it, half full
mag = Spot((0.34, 0.06, 0.05), (0.12, 0.99, 0), (-0.96, 0.10, 0.25)); p.add(Part(mag(box((0, 0.03, 0), (0.075, 0.150, 0.105), 0.010)), "suit", 0x2C2430, 90, "magazine", 0.0036, paint=lambda t: draw(t, step(0.45, 0.62, np.abs(((t.p[:, 1] / 0.030) % 1) - 0.5) * 2) * (t.p[:, 1] < 0.14) * (np.abs(((t.p - mag.at) @ mag.m)[:, 2]) < 0.034), SUN, 1)))
