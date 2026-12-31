"""The Peacemaker: the best gun on the frontier. Polished steel, gold that was engraved by hand, and a small sun in each of its six chambers."""
from people import *

GOLD, SUN, RED = 0xF0B850, 0xFFC45A, 0xFF4A2A
PERSON = p = Person(rim="cindra"); HEIGHT = 1.8
up, out = (0.30, 0.94, 0.08), (-0.90, 0.32, 0.30); at = Spot((0.26, 0.28, 0), up, out)
def engraved(t, x, y, z, mat):
    if mat != "dark": k = np.abs(np.sin(z * 300 + np.sin(y * 260) * 1.6) * np.cos(y * 240 - z * 60)); draw(t, step(0.14, 0.05, k) * (np.abs(x) > 0.010) * (z > -0.01) * 0.9, GOLD)
it = gun("revolver", metal=0xB8AEBE, body=0x5A2430, dark=0x2A1218, core=SUN, trim=GOLD, size=5.0, fat=1.35, tris=1.8, paint=engraved); p.add(it(at))
# the suns from its chambers, on their way around the barrel
axis = unit(v(*out)); side = unit(np.cross(axis, (0, 1, 0))); high = np.cross(side, axis); mid = at.on(0, 0.32, 0.52)
turned_ = frame(axis, high); p.add(Part(move(ring((0, 0, 0), 0.330, 0.0060), mid, turned_), "neon", GOLD, 200, "orbit", 0.0042, glow=1, ink=0, hidden=False))
for n in range(6):
    a = 2 * np.pi * n / 6 + 0.35; c = mid + (side * np.cos(a) + high * np.sin(a)) * 0.330; p.add(Part(ball(c, 0.044), "neon", SUN, 90, f"sun{n}", 0.0036, glow=1, paint=lambda t, c=c: draw(t, step(0.45, 0.75, noise(t.p * 34, 5)), RED, 1)), Part(move(ring((0, 0, 0), 0.058, 0.0075), c, turned_), "gold", GOLD, 70, f"setting{n}", 0.0034))
m = at.on(*it.muzzle); w = np.array(axis, float); p.add(burst(m + w * 0.04, 0.17, SUN, n=11, seed=2))
