"""Tide Beacon: a sea-glass lantern tower whose blue beam calls Tricks in cheaply."""
from kit.anatomy import *

def build(c):
    c.slant = 0.4
    STONE = [(0, 0x1E2E68), (0.5, 0x3E70C8), (1, 0x90C8FF)]
    GOLD = [(0, 0xB07630), (0.6, 0xF8C860), (1, 0xFFF4C0)]
    c.add("tower", turned([(0.34, 0.0), (0.36, 0.08), (0.28, 0.16), (0.23, 0.54), (0.28, 0.60), (0.24, 0.64)], color=STONE, sides=9), mat="ceramic", rough=0.03)
    c.add("trim", [turned([(r, y), (r + 0.03, y + 0.025), (r, y + 0.05)], color=GOLD, sides=9) for y, r in ((0.14, 0.28), (0.58, 0.27), (0.94, 0.25))], mat="metal", rough=0.01)
    c.add("glass", turned([(0.20, 0.62), (0.22, 0.78), (0.20, 0.94)], color=[(0, 0x5AB8FF), (0.5, 0xB8F4FF), (1, 0xF4FFFF)], sides=9), mat="jelly", glow=0.45, rough=0, finish=dict(edge=1.0))
    c.add("lamp", ball((0, 0.78, 0), 0.135, [(0, 0x80E0FF), (0.6, 0xD8FCFF), (1, 0xFFFFFF)], n=9), mat="glow", glow=0.75, rough=0)
    c.add("bars", [block([(np.sin(a) * 0.22, 0.62, np.cos(a) * 0.22, 0.018), (np.sin(a) * 0.22, 0.95, np.cos(a) * 0.22, 0.018)], GOLD, up=(np.sin(a), 0, np.cos(a)), sides=5) for a in np.arange(5) * TAU / 5 + 0.3], mat="metal", rough=0.02)
    c.add("roof", turned([(0.28, 0.94), (0.18, 1.06), (0.04, 1.18), (0.02, 1.24)], color=STONE, sides=9), mat="metal", rough=0.02)
    c.add("halo", block([(np.cos(a) * 0.38, 0.78 + np.sin(a) * 0.06, np.sin(a) * 0.38, 0.022) for a in np.linspace(0, TAU, 17)], [(0, 0x60C8FF), (1, 0xE8FFFF)], up=(0, 1, 0), sides=6), mat="glow", glow=0.55, rough=0)
