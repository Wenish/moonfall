"""Six-Shooter Mk. IV: a heavy revolver from the assembly line, its drum swung open, six lit rounds on their way in."""
from people import *

SUN, HOT = 0xFFA23A, 0xFF5A2A
PERSON = p = Person(rim="cindra"); HEIGHT = 1.8
up, out = (0.28, 0.94, 0.05), (-0.93, 0.26, 0.26); at = Spot((0.24, 0.34, 0), up, out); it = gun("revolver", metal=0x8A7A80, body=0x3A2A32, core=HOT, trim=0xB0402A, size=4.7, fat=1.35, tris=1.6); p.add(it(at))
rng = np.random.default_rng(3)
for n in range(6):
    a = np.radians(20 + 46 * n); c = np.array([0.02, 0.60, 0.16]) + np.array([np.cos(a) * 0.52, np.sin(a) * 0.40, 0.05 * np.sin(a * 2)]); d = np.array([-np.sin(a), np.cos(a), 0.25]); d /= np.linalg.norm(d)
    p.add(Part(rod(c - d * 0.050, c + d * 0.018, 0.026), "gold", 0xD89040, 60, f"case{n}", 0.0034), Part(rod(c + d * 0.018, c + d * 0.068, 0.0245, 0.007), "neon", SUN, 50, f"round{n}", 0.0034, glow=1), glow_line([c - d * 0.07, c - d * 0.17 - np.array([np.cos(a), np.sin(a), 0]) * 0.015], 0.012, HOT, f"trail{n}", ends=(1, 0.1), tris=30))
