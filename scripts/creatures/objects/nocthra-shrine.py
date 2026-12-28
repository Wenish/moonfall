"""Hollow Reliquary: a dark shrine arch holding a quiet eclipse that saps enemies on moons."""
from kit.anatomy import *

def build(c):
    c.slant = 0.4
    STONE = [(0, 0x1A0E38), (0.5, 0x4E2C96), (1, 0x9B72E8)]
    GOLD = [(0, 0x9E6A28), (0.6, 0xF6C45A), (1, 0xFFF2B8)]
    c.add("plinth", stone([(0.44, 0.0), (0.48, 0.07), (0.40, 0.14)], (0, 0.0, 0), color=STONE, cuts=16, seed=7), mat="ceramic", rough=0.04)
    c.add("arch", block([(-0.30, 0.10, 0, 0.068), (-0.32, 0.56, 0, 0.062), (-0.22, 0.90, 0, 0.058), (0.0, 1.10, 0, 0.055), (0.22, 0.90, 0, 0.058), (0.32, 0.56, 0, 0.062), (0.30, 0.10, 0, 0.068)], STONE, up=(0, 0, 1), sides=7), mat="ceramic", rough=0.03)
    c.add("inlay", block([(-0.24, 0.14, 0.04, 0.020), (-0.26, 0.56, 0.04, 0.018), (-0.18, 0.86, 0.04, 0.018), (0.0, 1.02, 0.04, 0.018), (0.18, 0.86, 0.04, 0.018), (0.26, 0.56, 0.04, 0.018), (0.24, 0.14, 0.04, 0.020)], GOLD, up=(0, 0, 1), sides=5), mat="metal", rough=0.01)
    c.add("corona", block([(np.cos(a) * 0.20, 0.58 + np.sin(a) * 0.20, -0.02, 0.032) for a in np.linspace(0, TAU, 17)], [(0, 0xA864FF), (0.5, 0xF0C0FF), (1, 0xFFF8D8)], up=(0, 0, 1), sides=6), mat="glow", glow=0.80, rough=0)
    c.add("eclipse", ball((0, 0.58, 0.02), 0.165, [(0, 0x0A0518), (0.8, 0x1E1038), (1, 0x3A1E68)], n=10), mat="ceramic", rough=0)
    c.add("crest", [crystal((0, 1.14, 0), (np.sin(a) * 0.12, 1.14 + np.cos(a) * 0.14, 0), 0.030, GOLD, sides=4, seed=i) for i, a in enumerate(np.arange(4) * TAU / 4)], mat="glow", glow=0.65, rough=0)
    c.add("wisps", [ball((x, y, 0.14), 0.040, 0xC898FF, n=6) for x, y in ((-0.40, 0.72), (0.40, 0.74), (-0.36, 0.34), (0.36, 0.32))], mat="glow", glow=0.55, rough=0)
