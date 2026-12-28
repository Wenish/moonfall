"""Ember Brazier: an iron tripod bowl humming with live coals and a bright flame."""
from kit.anatomy import *

def build(c):
    c.slant = 0.4
    IRON = [(0, 0x261420), (0.5, 0x5E2E30), (1, 0xB86240)]
    GOLD = [(0, 0x9C5626), (0.6, 0xF0A848), (1, 0xFFE8A0)]
    c.add("legs", [block([(np.sin(a) * 0.36, 0.0, np.cos(a) * 0.36, 0.040), (np.sin(a) * 0.28, 0.22, np.cos(a) * 0.28, 0.044), (np.sin(a) * 0.24, 0.46, np.cos(a) * 0.24, 0.036)], IRON, up=(np.sin(a), 0, np.cos(a)), sides=6) for a in np.arange(3) * TAU / 3 + 0.5], mat="metal", rough=0.04)
    c.add("ring", block([(np.sin(a) * 0.29, 0.20, np.cos(a) * 0.29, 0.022) for a in np.linspace(0, TAU, 13)], GOLD, up=(0, 1, 0), sides=5), mat="metal", rough=0.02)
    c.add("bowl", turned([(0.04, 0.36), (0.28, 0.40), (0.44, 0.56), (0.47, 0.64), (0.40, 0.66), (0.34, 0.56), (0.04, 0.50)], color=IRON, sides=10), mat="metal", rough=0.03)
    c.add("rim", turned([(0.44, 0.61), (0.485, 0.64), (0.45, 0.68), (0.39, 0.65)], color=GOLD, sides=10), mat="metal", rough=0.01)
    c.add("coals", [rock((np.cos(a) * r, 0.62 + (i % 2) * 0.04, np.sin(a) * r), (0.14, 0.09, 0.13), [(0, 0x8A1E1E), (0.5, 0xFF5A20), (1, 0xFFD470)], seed=i + 3, n=10) for i, (a, r) in enumerate(((0, 0.0), (0.4, 0.18), (1.7, 0.20), (2.9, 0.17), (4.2, 0.19), (5.4, 0.16)))], mat="glow", glow=0.45, rough=0.06)
    F = [(0, 0xFF5220), (0.45, 0xFFA638), (0.85, 0xFFF098), (1, 0xFFFDF0)]
    c.add("flame", block([(0.0, 0.64, 0.0, 0.17), (0.04, 0.80, 0.02, 0.16), (-0.03, 0.98, 0.0, 0.09), (0.02, 1.16, -0.02, 0.01)], F, sides=7), block([(-0.14, 0.66, 0.06, 0.09), (-0.20, 0.82, 0.04, 0.06), (-0.16, 0.96, 0.0, 0.01)], F, sides=6), block([(0.15, 0.66, -0.04, 0.09), (0.21, 0.80, -0.02, 0.055), (0.18, 0.93, 0.0, 0.01)], F, sides=6), mat="glow", glow=0.55, rough=0)
    c.add("sparks", [crystal((x, y, z), (x * 1.15, y + 0.10, z), 0.028, 0xFFF2A8, sides=4, seed=i) for i, (x, y, z) in enumerate(((-0.28, 0.98, 0.14), (0.30, 0.92, 0.10), (0.12, 1.22, 0.06), (-0.14, 1.14, -0.10)))], mat="glow", glow=0.75, rough=0)
