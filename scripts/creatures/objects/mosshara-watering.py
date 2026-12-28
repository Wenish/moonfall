"""Starlight Sprinkler: a garden watering pot that mists the smallest sprout at dawn."""
from kit.anatomy import *

def build(c):
    c.slant = 0.4
    GREEN = [(0, 0x1E5A38), (0.5, 0x48B85C), (1, 0xA8F088)]
    GOLD = [(0, 0xA87028), (0.6, 0xF8C858), (1, 0xFFF4B8)]
    T = lambda m: m.turn(0, 0, -0.18, about=(0, 0.36, 0))
    c.add("can", T(turned([(0.30, 0.0), (0.34, 0.14), (0.32, 0.46), (0.24, 0.56), (0.18, 0.58)], color=GREEN, sides=10)), mat="ceramic", rough=0.03)
    c.add("rim", T(turned([(0.22, 0.55), (0.26, 0.58), (0.20, 0.62)], color=GOLD, sides=10)), mat="metal", rough=0.01)
    c.add("spout", T(block([(0.26, 0.18, 0, 0.072), (0.46, 0.42, 0, 0.056), (0.62, 0.62, 0, 0.044)], GREEN, sides=7)), mat="ceramic", rough=0.03)
    c.add("rose", T(turned([(0.05, 0.0), (0.135, 0.09), (0.125, 0.12), (0.04, 0.11)], (0.62, 0.62, 0), (0.7, 0.7, 0), GOLD, sides=9)), mat="metal", rough=0.01)
    c.add("handle", T(block([(-0.22, 0.54, 0, 0.034), (-0.42, 0.52, 0, 0.034), (-0.46, 0.30, 0, 0.034), (-0.30, 0.14, 0, 0.034)], GOLD, up=(0, 0, 1), sides=6)), mat="metal", rough=0.02)
    c.add("drops", [ball((x, y, z), (0.042, 0.060, 0.042), [(0, 0x70E8FF), (0.6, 0xD0FFFF), (1, 0xFFFFFF)], n=7) for x, y, z in ((0.64, 0.76, 0.06), (0.76, 0.68, -0.05), (0.82, 0.54, 0.08), (0.72, 0.44, -0.06), (0.88, 0.38, 0.02))], mat="glow", glow=0.65, rough=0)
    c.add("leaves", [plate([(0, 0.06, 0.32), (s * 0.14, 0.14, 0.36), (s * 0.24, 0.08, 0.38)], 0.09, 0.03, GREEN, face=(0, 0.4, 1), outline="petal") for s in (-1, 1)], mat="hide", rough=0.02)
