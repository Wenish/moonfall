"""Shadow Chime: a gilded crescent wind-chime that tolls whenever a creature falls."""
from kit.anatomy import *

def build(c):
    c.slant = 0.4
    GOLD = [(0, 0x9C6828), (0.6, 0xF4C258), (1, 0xFFF2B8)]
    VIOLET = [(0, 0x2A1454), (0.5, 0x7648C8), (1, 0xC8A8FF)]
    c.add("crescent", block([(np.cos(a) * 0.34, 0.88 + np.sin(a) * 0.26, 0, 0.055 * (0.4 + 0.6 * np.sin((a + 0.3) / 2.2))) for a in np.linspace(-0.2, 3.34, 14)], GOLD, up=(0, 0, 1), sides=7), mat="metal", rough=0.01)
    c.add("loop", block([(np.cos(a) * 0.075, 1.22 + np.sin(a) * 0.075, 0, 0.018) for a in np.linspace(0, TAU, 11)], GOLD, up=(0, 0, 1), sides=5), mat="metal", rough=0.01)
    for i, (x, top, bot) in enumerate(((-0.22, 0.82, 0.24), (0.0, 0.90, 0.14), (0.22, 0.82, 0.28))):
        c.add(f"string {i}", block([(x, top, 0, 0.010), (x, bot + 0.46, 0, 0.010)], GOLD, up=(0, 0, 1), sides=4), mat="metal", rough=0.02)
        c.add(f"pipe {i}", turned([(0.055, bot), (0.058, bot + 0.46), (0.040, bot + 0.48)], (x, 0, 0), color=VIOLET, sides=8), mat="metal", rough=0.02)
        c.add(f"cap {i}", turned([(0.062, bot + 0.44), (0.065, bot + 0.47), (0.045, bot + 0.49)], (x, 0, 0), color=GOLD, sides=8), mat="metal", rough=0.01)
    c.add("clapper", [crystal((0, 0.08, 0.05), (np.sin(a) * 0.14, 0.08 + np.cos(a) * 0.14, 0.05), 0.032, [(0, 0xD8A8FF), (1, 0xFFF8D8)], sides=4, seed=i) for i, a in enumerate(np.arange(4) * TAU / 4)], mat="glow", glow=0.70, rough=0)
    c.add("motes", [ball((x, y, 0.14), 0.036, 0xC898FF, n=6) for x, y in ((-0.36, 0.56), (0.38, 0.62), (-0.30, 0.26), (0.34, 0.34))], mat="glow", glow=0.60, rough=0)
