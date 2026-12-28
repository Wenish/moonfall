"""Lunar Orrery: a clockwork planetarium whose spinning moons chime whenever you react."""
from kit.anatomy import *

def build(c):
    c.slant = 0.4
    BLUE = [(0, 0x1E2A64), (0.5, 0x426CC4), (1, 0x8AC4FF)]
    GOLD = [(0, 0xA86E28), (0.6, 0xF8C658), (1, 0xFFF4C0)]
    c.add("pedestal", turned([(0.34, 0.0), (0.36, 0.07), (0.28, 0.14), (0.10, 0.22), (0.06, 0.58)], color=BLUE, sides=10), mat="metal", rough=0.03)
    c.add("collar", turned([(0.29, 0.12), (0.32, 0.15), (0.26, 0.18)], color=GOLD, sides=10), mat="metal", rough=0.01)
    c.add("sun", ball((0, 0.66, 0), 0.155, [(0, 0xF09A30), (0.5, 0xFFD868), (1, 0xFFFCE0)], n=10), mat="glow", glow=0.65, rough=0)
    orbit = lambda r, col, rot: block([(np.cos(a) * r, 0.66, np.sin(a) * r, 0.018) for a in np.linspace(0, TAU, 19)], col, up=(0, 1, 0), sides=6).turn(*rot, about=(0, 0.66, 0))
    c.add("orbits", orbit(0.32, [(0, 0x58B4FF), (1, 0xD8F8FF)], (0.28, 0, 0.22)), orbit(0.46, GOLD, (-0.25, 0.3, -0.22)), orbit(0.54, [(0, 0x70C8FF), (1, 0xE8FFFF)], (0.52, -0.4, 0.18)), mat="metal", rough=0.01)
    c.add("arm1", block([(0, 0.50, 0, 0.016), (0.30, 0.56, 0.12, 0.014), (0.30, 0.72, 0.12, 0.014)], GOLD, sides=5), block([(0, 0.42, 0, 0.016), (-0.42, 0.48, 0.16, 0.014), (-0.42, 0.60, 0.16, 0.014)], GOLD, sides=5), mat="metal", rough=0.01)
    c.add("moons", ball((0.30, 0.75, 0.12), 0.088, [(0, 0x3888E8), (0.6, 0x98E0FF), (1, 0xF0FFFF)], n=9), ball((-0.42, 0.62, 0.16), 0.074, [(0, 0x90A8FF), (0.6, 0xE0ECFF), (1, 0xFFFFFF)], n=8), ball((0.12, 0.94, -0.28), 0.064, [(0, 0xFFD070), (1, 0xFFF8D0)], n=8), mat="glow", glow=0.45, rough=0)
    c.add("stars", [crystal((x, y, 0.24), (x + 0.05, y + 0.06, 0.24), 0.022, 0xE8FAFF, sides=4, seed=i) for i, (x, y) in enumerate(((-0.36, 0.98), (0.44, 0.92), (0.0, 1.08)))], mat="glow", glow=0.75, rough=0)
