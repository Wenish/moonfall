"""Mofu Herder: a very old rat in a cape of straw. His crook ends in a crescent moon with a bell on it, so the Mofus hear where he is."""
from kit.anatomy import *

FUR, PALE, WHITE, PINK, STRAW, TEAL, WOOD, BRASS = 0x8C84A4, 0xD8CCD8, 0xF8EEE8, 0xE48C98, 0xD0A050, 0x2C6A74, 0x7A4A34, 0xE0A040
THATCH = [(0, 0x7A4E34), (0.35, 0xB07C3C), (0.75, STRAW), (1, 0xF4D890)]

def straw(y, rx, rz, n, long, wide, out, gap, seed, z=-0.02):
    """A row of broad bundles of straw that hang around him, open in front."""
    g = np.random.default_rng(seed); made = []
    for i in range(n):
        a = gap + (TAU - 2 * gap) * i / (n - 1); l = long * g.uniform(0.88, 1.12); f = vec([np.sin(a), 0, np.cos(a)]); p = vec([np.sin(a) * rx, y, z + np.cos(a) * rz])
        made.append(plate([p, p + f * out * 0.62 + (0, -l * 0.5, 0), p + f * out + (0, -l, 0)], wide * g.uniform(0.92, 1.08), 0.034, THATCH, face=f + vec([0, 0.35, 0]), outline=[(0, 0.62), (0.6, 1), (0.86, 0.86), (1, 0.30)], cup=-0.15))
    return made

def build(c):
    c.slant = 0.5
    # a plain robe the color of tea leaves, and a cape of straw in three rows
    c.add("robe", block([(0, 0.075, 0.0, 0.250, 0.215), (0, 0.300, 0.0, 0.225, 0.195), (0, 0.520, -0.01, 0.190, 0.165), (0, 0.680, 0.0, 0.120, 0.110)], [(0, dark(TEAL)), (0.5, TEAL), (1, 0x4A929A)], up=(0, 0, 1), sides=9, cap=(0, 0)), mat="painted", rough=0.05)
    c.add("hem", [plate([(x, 0.420, 0.180), (x * 1.25, 0.240, 0.222), (x * 1.40, 0.070, 0.238)], 0.088, 0.024, [(0, TEAL), (0.82, 0x4A929A), (0.86, PALE), (1, PALE)], face=(x, 0.1, 1), outline="slab") for x in (-0.085, 0.085)], mat="painted", rough=0.03)
    for k, (y, rx, rz, n, l, w, o, gap) in enumerate(((0.440, 0.200, 0.180, 9, 0.300, 0.112, 0.110, 0.85), (0.580, 0.185, 0.165, 8, 0.270, 0.112, 0.120, 0.75), (0.705, 0.120, 0.110, 7, 0.235, 0.105, 0.135, 0.62))):
        c.add(f"cape {k}", straw(y, rx, rz, n, l, w, o, gap, 11 + k), mat="hide", rough=0.05, follow=((0, y, 0), 0.4, 0.07), phase=0.15 * k)
    c.add("knot", rock((0.0, 0.640, 0.172), (0.105, 0.080, 0.070), 0xC84A50, seed=3, n=12), [plate([(0, 0.630, 0.180), (x, 0.560, 0.215), (x * 1.5, 0.480, 0.222)], 0.028, 0.016, [(0, 0x9A2838), (1, 0xE86A74)], outline="slab") for x in (-0.036, 0.040)], mat="painted", rough=0.03)
    # head: long and low, a little forward, as with old people who listen
    N = dict(follow=((0, 0.70, 0), 0.6, 0.05)); y, z = 0.850, 0.070
    c.add("head", block([(0, y + 0.010, z - 0.190, 0.120, 0.110), (0, y + 0.035, z - 0.040, 0.205, 0.178), (0, y + 0.005, z + 0.120, 0.170, 0.145), (0, y - 0.045, z + 0.250, 0.098, 0.086), (0, y - 0.062, z + 0.335, 0.058, 0.052)], [(0, dark(FUR)), (0.3, FUR), (0.65, 0xA8A0BC), (1, PALE)], sides=9, cap=(0.4, 0)), mat="hide", rough=0.04, **N)
    c.add("nose", ball((0, y - 0.045, z + 0.362), (0.078, 0.064, 0.056), PINK, n=7), mat="ceramic", rough=0, **N)
    eyes(c, (0.126, y + 0.030, z + 0.156), 0.106, out=0.50, up=0.10, tall=1.15, **N)
    for s in (-1, 1):
        # brows that hang past his eyes, a beard in two falls, and ears that have heard everything
        c.add(f"brow {s}", plate([(s * 0.045, y + 0.158, z + 0.128), (s * 0.150, y + 0.150, z + 0.148), (s * 0.245, y + 0.080, z + 0.130), (s * 0.290, y - 0.050, z + 0.130)], 0.036, 0.034, [(0, PALE), (0.4, WHITE), (1, 0xFFFFFF)], face=(s * 0.5, 0.5, 1), outline=[(0, 0.6), (0.35, 1), (0.7, 0.8), (1, 0.05)]), mat="hide", rough=0.03, **N)
        c.add(f"whisker {s}", plate([(s * 0.055, y - 0.075, z + 0.290), (s * 0.135, y - 0.120, z + 0.280), (s * 0.170, y - 0.250, z + 0.255)], 0.036, 0.028, [(0, PALE), (0.4, WHITE), (1, 0xFFFFFF)], face=(s * 0.5, 0.2, 1), outline=[(0, 0.7), (0.4, 1), (1, 0.05)]), mat="hide", rough=0.03, **N)
        c.add(f"ear {s}", [turned([(0.128, -0.014), (0.138, 0.006), (0.112, 0.018), (0.092, 0.004)], (s * 0.205, y + 0.190, z - 0.085), (s * 0.48, 0.10, 1), [(0, dark(FUR)), (0.5, FUR), (0.8, PINK), (1, 0xC86A80)], sides=9)], mat="hide", rough=0.07, **N)
    c.add("beard", [plate([(x * 0.6, y - 0.110, z + 0.235), (x, y - 0.215, z + 0.235), (x * 1.1, y - 0.110 - l, z + 0.200)], 0.052, 0.034, [(0, PALE), (0.4, WHITE), (1, 0xFFFFFF)], face=(x, 0.15, 1), outline=[(0, 0.7), (0.4, 1), (1, 0.05)]) for x, l in ((-0.050, 0.215), (0.050, 0.225), (0.0, 0.290))], mat="hide", rough=0.03, follow=((0, y - 0.1, z + 0.2), 0.3, 0.09))
    c.add("topknot", [block([(x * 0.4, y + 0.190, z - 0.050, 0.040, 0.036), (x, y + 0.255, z - 0.080, 0.034, 0.030), (x * 2.0, y + 0.280, z - 0.150, 0.006)], [(0, PALE), (1, 0xFFFFFF)], sides=5) for x in (-0.030, 0.034)], mat="hide", rough=0.05, **N)
    # the crook: grown wood, and at its end the crescent with a bell in it
    g = vec([-0.350, 0.500, 0.250]); F = dict(follow=((-0.35, 0.10, 0.25), 1.6, 0.025))
    c.add("staff", block([(-0.375, 0.0, 0.270, 0.026), (-0.362, 0.260, 0.262, 0.030), (*g, 0.027), (-0.352, 0.800, 0.225, 0.031), (-0.372, 1.030, 0.205, 0.028)], [(0, dark(WOOD)), (0.5, WOOD), (1, 0xB07A50)], up=(0, 0, 1), sides=6), mat="painted", rough=0.07, **F)
    m, r = vec([-0.392, 1.185, 0.195]), 0.165; t = np.linspace(-1.75, 2.75, 8); fat = np.array([0.012, 0.036, 0.050, 0.058, 0.056, 0.046, 0.030, 0.005])
    c.add("crescent", block([(m[0] - np.cos(a) * r, m[1] + np.sin(a) * r, m[2], w, w * 0.62) for a, w in zip(t, fat)], [(0, 0xB87830), (0.5, 0xF0C060), (1, 0xFFF0B8)], up=(0, 0, 1), sides=6, cap=(0.1, 0)), mat="metal", rough=0.02, glow=0.12, **F)
    b = m + vec([0.040, 0.0, 0.0]); c.add("bell", turned([(0.066, -0.062), (0.070, -0.048), (0.052, 0.010), (0.024, 0.036), (0.010, 0.075)], b, color=[(0, 0x9A5A28), (0.4, BRASS), (1, 0xFFE098)], sides=8), ball(b - (0, 0.066, 0), 0.038, 0x5A3028, n=6), block([(*(b + (0, 0.07, 0)), 0.008), (*(m + (0.020, r - 0.03, 0)), 0.008)], 0xC84A50, up=(0, 0, 1), sides=4), mat="metal", rough=0.02, follow=((m[0], m[1] + r, m[2]), 0.25, 0.10))
    c.add("arm -1", block([(-0.140, 0.640, 0.030, 0.072), (-0.275, 0.560, 0.130, 0.076), (-0.325, 0.510, 0.205, 0.082)], [(0, TEAL), (0.8, 0x4A929A), (1, PALE)], up=(0, 0, 1), sides=7, cap=(0.3, 0)), mat="painted", rough=0.04); c.add("hand -1", rock(g, (0.104, 0.096, 0.104), PINK, seed=2, n=12), mat="hide", rough=0)
    # his other hand is in his beard: he is thinking, or asleep
    c.add("arm 1", block([(0.140, 0.630, 0.030, 0.072), (0.285, 0.500, 0.150, 0.080), (0.190, 0.535, 0.265, 0.080)], [(0, TEAL), (0.8, 0x4A929A), (1, PALE)], up=(0, 0, 1), sides=7, cap=(0.3, 0)), mat="painted", rough=0.04); c.add("hand 1", rock((0.125, 0.565, 0.310), (0.098, 0.086, 0.092), PINK, seed=4, n=12), mat="hide", rough=0)
    # feet and tail
    for s in (-1, 1): c.add(f"foot {s}", block([(s * 0.110, 0.046, 0.080, 0.066, 0.044), (s * 0.122, 0.042, 0.240, 0.074, 0.040), (s * 0.124, 0.024, 0.320, 0.048, 0.022)], [(0, FUR), (0.4, PINK), (1, 0xF4B0B8)], sides=6), mat="hide", rough=0.03)
    c.add("tail", block([(0.03, 0.095, -0.200, 0.048), (0.140, 0.045, -0.330, 0.038), (0.320, 0.038, -0.310, 0.032), (0.440, 0.042, -0.150, 0.026), (0.430, 0.090, 0.020, 0.018), (0.470, 0.200, 0.070, 0.007)], [(0, 0xB06480), (1, 0xF4B0B8)], sides=6), mat="hide", follow=((0.0, 0.09, -0.20), 0.8, 0.05))
