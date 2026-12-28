"""Eclipse Censer: a brass-ribbed violet incense burner that turns sacrifice into energy and cards."""
from kit.anatomy import *

def build(c):
    c.slant = 0.4
    VIOLET = [(0, 0x220E48), (0.5, 0x6234B8), (1, 0xAE84FF)]
    GOLD = [(0, 0x9E6828), (0.6, 0xF4C258), (1, 0xFFF2B8)]
    c.add("foot", turned([(0.26, 0.0), (0.28, 0.05), (0.14, 0.12), (0.10, 0.22)], color=GOLD, sides=9), mat="metal", rough=0.02)
    c.add("vessel", turned([(0.12, 0.22), (0.34, 0.36), (0.38, 0.50), (0.30, 0.66), (0.18, 0.78), (0.08, 0.86)], color=VIOLET, sides=10), mat="metal", rough=0.03)
    c.add("band", turned([(0.37, 0.46), (0.42, 0.50), (0.37, 0.54)], color=GOLD, sides=10), turned([(0.12, 0.84), (0.16, 0.88), (0.06, 0.96)], color=GOLD, sides=9), mat="metal", rough=0.01)
    c.add("vents", [ball((np.sin(a) * 0.30, 0.60, np.cos(a) * 0.30), 0.058, [(0, 0xA854FF), (0.6, 0xE8B8FF), (1, 0xFFFFFF)], n=7) for a in np.arange(6) * TAU / 6 + 0.3], mat="glow", glow=0.70, rough=0)
    c.add("chains", [block([(np.sin(a) * 0.38, 0.52, np.cos(a) * 0.38, 0.014), (np.sin(a) * 0.20, 0.84, np.cos(a) * 0.20, 0.014), (0, 1.12, 0, 0.016)], GOLD, sides=5) for a in np.arange(3) * TAU / 3 + 0.5], mat="metal", rough=0.02)
    c.add("smoke", [ball((x, y, z), (r, r * 1.15, r), [(0, 0x8A58E8), (0.6, 0xD4B0FF), (1, 0xF8F0FF)], n=8) for x, y, z, r in ((0.0, 0.98, 0.06, 0.075), (0.10, 1.12, 0.04, 0.090), (-0.06, 1.24, 0.02, 0.078), (0.06, 1.34, 0.0, 0.058))], mat="glow", glow=0.42, rough=0.05)
