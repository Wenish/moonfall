"""Nova Furnace: a roaring domed forge that feeds on recycled Power."""
from kit.anatomy import *

def build(c):
    c.slant = 0.4
    IRON = [(0, 0x241424), (0.5, 0x5A2C34), (1, 0xA85848)]
    GOLD = [(0, 0xB86A28), (0.6, 0xFFC050), (1, 0xFFF0A8)]
    c.add("hearth", turned([(0.44, 0.0), (0.48, 0.08), (0.44, 0.14)], color=IRON, sides=10), mat="metal", rough=0.04)
    c.add("dome", turned([(0.42, 0.12), (0.45, 0.42), (0.38, 0.68), (0.24, 0.84), (0.14, 0.90)], color=IRON, sides=10), mat="metal", rough=0.03)
    c.add("chimney", turned([(0.15, 0.86), (0.16, 1.06), (0.22, 1.12), (0.20, 1.18), (0.12, 1.16)], color=IRON, sides=9), mat="metal", rough=0.03)
    c.add("bands", [turned([(r, y), (r + 0.03, y + 0.03), (r, y + 0.06)], color=GOLD, sides=10) for y, r in ((0.14, 0.43), (0.56, 0.42), (1.08, 0.21))], mat="metal", rough=0.01)
    c.add("firebox", ball((0, 0.36, 0.30), (0.24, 0.22, 0.16), [(0, 0xFF4818), (0.5, 0xFFB038), (1, 0xFFF8D0)], n=9), mat="glow", glow=0.65, rough=0)
    c.add("grate", [block([(x, 0.18, 0.43, 0.020), (x, 0.54, 0.41, 0.020)], GOLD, up=(0, 0, 1), sides=5) for x in (-0.12, -0.04, 0.04, 0.12)], block([(np.sin(a) * 0.24, 0.36 + np.cos(a) * 0.22, 0.40, 0.028) for a in np.linspace(-1.4, 1.4, 9)], GOLD, up=(0, 0, 1), sides=6), mat="metal", rough=0.02)
    c.add("plume", block([(0.0, 1.14, 0.0, 0.12), (0.04, 1.28, -0.02, 0.10), (-0.02, 1.42, 0.0, 0.015)], [(0, 0xFF6A28), (0.6, 0xFFD060), (1, 0xFFF8D0)], sides=7), mat="glow", glow=0.55, rough=0)
    c.add("sparks", [crystal((x, y, z), (x * 1.1, y + 0.09, z), 0.030, 0xFFF4B8, sides=4, seed=i) for i, (x, y, z) in enumerate(((-0.36, 0.92, 0.22), (0.38, 0.86, 0.18), (0.20, 1.32, 0.12), (-0.22, 1.26, 0.08)))], mat="glow", glow=0.75, rough=0)
