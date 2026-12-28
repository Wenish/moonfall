"""Starlight Mortar: a stubby brass-hooped cannon built to lob embers onto a moon."""
from kit.anatomy import *

def build(c):
    c.slant = 0.4
    WOOD = [(0, 0x3A1C1C), (0.5, 0x7A3A28), (1, 0xBA6840)]
    IRON = [(0, 0x241624), (0.5, 0x563848), (1, 0x986C74)]
    GOLD = [(0, 0xB87428), (0.6, 0xFFC252), (1, 0xFFF2B0)]
    c.add("base", stone([(0.44, 0.0), (0.48, 0.06), (0.42, 0.12)], (0, 0.0, 0), color=WOOD, cuts=18, seed=2), mat="painted", rough=0.05)
    for s in (-1, 1):
        c.add(f"cheek {s}", plate([(s * 0.24, 0.08, -0.26), (s * 0.24, 0.34, -0.02), (s * 0.24, 0.44, 0.18)], 0.22, 0.075, WOOD, face=(s, 0, 0)), mat="painted", rough=0.04)
        c.add(f"wheel {s}", turned([(0.16, -0.03), (0.19, 0.0), (0.16, 0.03)], (s * 0.30, 0.18, -0.14), (s, 0, 0), GOLD, sides=9), mat="metal", rough=0.02)
    T = lambda m: m.turn(0.68, 0, 0, about=(0, 0.42, 0.0))
    c.add("barrel", T(turned([(0.08, 0.08), (0.24, 0.14), (0.27, 0.34), (0.22, 0.68), (0.26, 0.78), (0.26, 0.86), (0.17, 0.86), (0.16, 0.66), (0.04, 0.64)], (0, 0.18, 0), color=IRON, sides=11)), mat="metal", rough=0.03)
    c.add("hoops", [T(turned([(r, y), (r + 0.03, y + 0.025), (r, y + 0.05)], (0, 0.18, 0), color=GOLD, sides=11)) for y, r in ((0.24, 0.265), (0.50, 0.235), (0.76, 0.255))], mat="metal", rough=0.01)
    c.add("shell", T(ball((0, 1.00, 0), 0.155, [(0, 0xFF5A24), (0.5, 0xFFB840), (1, 0xFFF8D0)], n=9)), mat="glow", glow=0.55, rough=0)
    c.add("flare", [T(crystal((np.cos(a) * 0.10, 1.02, np.sin(a) * 0.10), (np.cos(a) * 0.26, 1.24, np.sin(a) * 0.26), 0.042, [(0, 0xFF7028), (1, 0xFFF2B0)], sides=4, seed=i)) for i, a in enumerate(np.arange(5) * TAU / 5)], mat="glow", glow=0.65, rough=0)
