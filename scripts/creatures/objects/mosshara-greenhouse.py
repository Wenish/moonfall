"""Orbital Greenhouse: a gilded glass conservatory that hatches armored Thornlings every night."""
from kit.anatomy import *

def build(c):
    c.slant = 0.4
    STONE = [(0, 0x263E34), (0.5, 0x4E8058), (1, 0x8CC482)]
    GOLD = [(0, 0xA87028), (0.6, 0xF8C858), (1, 0xFFF4C0)]
    LEAF = [(0, 0x246E3C), (0.5, 0x58CA64), (1, 0xC0F888)]
    c.add("base", turned([(0.44, 0.0), (0.46, 0.10), (0.44, 0.22), (0.40, 0.26)], color=STONE, sides=10), mat="ceramic", rough=0.04)
    c.add("ledge", turned([(0.42, 0.22), (0.465, 0.25), (0.41, 0.28)], color=GOLD, sides=10), mat="metal", rough=0.01)
    c.add("dome", turned([(0.41, 0.26), (0.43, 0.54), (0.35, 0.78), (0.18, 0.94), (0.04, 0.99)], color=[(0, 0x60D8A8), (0.55, 0xB8FFE0), (1, 0xF4FFFA)], sides=10), mat="jelly", glow=0.22, rough=0, finish=dict(edge=1.0))
    c.add("ribs", [block([(np.sin(a) * 0.42, 0.26, np.cos(a) * 0.42, 0.018), (np.sin(a) * 0.44, 0.54, np.cos(a) * 0.44, 0.018), (np.sin(a) * 0.36, 0.78, np.cos(a) * 0.36, 0.018), (np.sin(a) * 0.18, 0.95, np.cos(a) * 0.18, 0.018), (0, 1.01, 0, 0.020)], GOLD, up=(np.sin(a), 0.2, np.cos(a)), sides=5) for a in np.arange(6) * TAU / 6 + 0.26], mat="metal", rough=0.01)
    c.add("finial", turned([(0.08, 0.98), (0.11, 1.04), (0.04, 1.14), (0.02, 1.18)], color=GOLD, sides=8), mat="metal", rough=0.01)
    c.add("sprout", rock((0, 0.44, 0), (0.24, 0.22, 0.22), LEAF, seed=5, n=14), [plate([(0, 0.56, 0), (np.sin(a) * 0.18, 0.74, np.cos(a) * 0.18), (np.sin(a) * 0.26, 0.66, np.cos(a) * 0.26)], 0.09, 0.03, LEAF, face=(np.sin(a), 0.5, np.cos(a)), outline="petal") for a in np.arange(4) * TAU / 4 + 0.4], mat="glow", glow=0.35, rough=0.02)
    c.add("bloom", ball((0, 0.72, 0), 0.085, [(0, 0xFFB848), (0.6, 0xFFF090), (1, 0xFFFFE8)], n=8), mat="glow", glow=0.65, rough=0)
