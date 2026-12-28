"""Pocket Astrolabe: nested brass star-rings that always point to the next useful card."""
from kit.anatomy import *

def build(c):
    c.slant = 0.4
    GOLD = [(0, 0xA86E28), (0.55, 0xF8C458), (1, 0xFFF4C0)]
    BLUE = [(0, 0x224898), (0.55, 0x5CB8FF), (1, 0xD0F4FF)]
    c.add("base", turned([(0.24, 0.0), (0.26, 0.05), (0.14, 0.10), (0.06, 0.18)], color=GOLD, sides=9), mat="metal", rough=0.02)
    ring = lambda r, t, col, rot=(0, 0, 0): block([(np.cos(a) * r, 0.64 + np.sin(a) * r, 0, t) for a in np.linspace(0, TAU, 17)], col, up=(0, 0, 1), sides=6).turn(*rot, about=(0, 0.64, 0))
    c.add("outer", ring(0.42, 0.038, GOLD), mat="metal", rough=0.01)
    c.add("mid", ring(0.32, 0.028, BLUE, (0.35, 0.55, 0.15)), mat="metal", rough=0.02)
    c.add("inner", ring(0.22, 0.022, GOLD, (-0.45, 0.85, 0.25)), mat="metal", rough=0.01)
    c.add("pointer", block([(-0.42, 0.48, 0.04, 0.022), (0.0, 0.64, 0.04, 0.032), (0.42, 0.80, 0.04, 0.014)], GOLD, sides=5), mat="metal", rough=0.01)
    c.add("core", ball((0, 0.64, 0), 0.105, [(0, 0x58B4FF), (0.6, 0xB8F0FF), (1, 0xFFFFFF)], n=9), mat="glow", glow=0.65, rough=0)
    c.add("crown", ring(0.085, 0.024, GOLD).move(0, 0.48, 0), mat="metal", rough=0.01)
    c.add("stars", [crystal((x, y, 0.16), (x + 0.06, y + 0.06, 0.16), 0.024, 0xD8F8FF, sides=4, seed=i) for i, (x, y) in enumerate(((-0.44, 0.96), (0.46, 0.88), (0.40, 0.34)))], mat="glow", glow=0.75, rough=0)
