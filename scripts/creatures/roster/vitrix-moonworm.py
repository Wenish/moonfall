"""Moon-Worm: it eats its way through moons, and what it ate has become its hide. A crescent for a crest, and cold light where its plates part."""
from kit.anatomy import *

ROCK, SHADE, PALE, ICE, DEEP, MAW = 0x98A2C4, 0x464E7C, 0xCCD2E8, 0x7CE4FF, 0x2C6CC8, 0x1A1440
TABLE_ATLAS = 512

def body(c, name, path, radii, steps, **more):
    """Plates of moon rock on a soft body that shines through between them."""
    line = spline(path, steps); R = np.interp(np.linspace(0, 1, len(line)), np.linspace(0, 1, len(radii)), radii)
    c.add(f"{name} core", block([(*p, r * 0.80) for p, r in zip(line, R)], [(0, DEEP), (0.5, ICE), (1, DEEP)], up=(0, 0, 1), sides=8, cap=(0, 0)), mat="jelly", glow=0.42, rough=0, **more)
    for i in range(len(line) - 1):
        a = line[i + 1] - line[i]; long = np.linalg.norm(a) * 0.46; r = R[i]
        c.add(f"{name} plate {i}", turned([(r * 0.86, -long), (r * 1.05, -long * 0.45), (r, long * 0.5), (r * 0.80, long)], (line[i] + line[i + 1]) / 2, axis=unit(a), color=[(0, SHADE), (0.45, ROCK if i % 2 else 0x98A2C4), (1, PALE)], sides=9), mat="hide", rough=0.035, **more)
    return line, R

def crater(c, at, out, r, name, **more):
    """A small crater in its hide."""
    at, out = vec(at), unit(out)
    c.add(name, turned([(r * 1.25, -0.02), (r, 0.022), (r * 0.72, 0.012), (r * 0.45, -0.012), (0.004, -0.016)], at, axis=out, color=[(0, ROCK), (0.3, PALE), (0.6, SHADE), (1, 0x3A4070)], sides=8), mat="hide", rough=0.01, **more)

def build(c):
    c.slant = 0.4
    # two holes in the ground with broken rock around them
    for n, (x, z, r) in enumerate(((-0.13, -0.10, 0.38), (0.45, -0.06, 0.23))):
        c.add(f"rubble {n}", [stone([(s * 1.1, 0), (s, s * 0.7), (s * 0.4, s * 1.25)], (x + np.sin(t) * r, 0.045, z + np.cos(t) * r), color=[(0, SHADE), (0.6, ROCK), (1, PALE)], cuts=9, seed=int(t * 9) + n) for t, s in zip(np.arange(9 if n == 0 else 6) * TAU / (9 if n == 0 else 6) + 0.3, (0.10, 0.075, 0.115, 0.08, 0.095, 0.07, 0.11, 0.085, 0.09))], mat="hide", rough=0.03)
        c.add(f"hole {n}", turned([(r * 1.0, 0.0), (r * 0.94, 0.045), (r * 0.6, 0.02)], (x, 0, z), color=[(0, SHADE), (1, 0x2A2C58)], sides=10), mat="hide", rough=0.03)
    # the hind part comes out once more, and dives
    body(c, "tail", [(0.10, 0.10, -0.26), (0.20, 0.30, -0.27), (0.34, 0.40, -0.21), (0.45, 0.25, -0.10), (0.46, 0.08, -0.05)], [0.185, 0.180, 0.165, 0.150, 0.130], 6)
    # and the front rises out of the ground like a wave
    sway = dict(follow=((-0.13, 0.2, -0.1), 0.95, 0.10))
    body(c, "neck", [(-0.13, 0.07, -0.10), (-0.20, 0.30, -0.17), (-0.17, 0.57, -0.20), (-0.07, 0.81, -0.10), (0.0, 0.88, 0.08)], [0.265, 0.255, 0.240, 0.235, 0.225], 7, **sway)
    crater(c, (-0.115, 0.42, 0.075), (0.25, 0.05, 1), 0.075, "crater a", **sway); crater(c, (-0.275, 0.62, 0.02), (-0.65, 0.1, 0.8), 0.058, "crater b", **sway); crater(c, (0.02, 0.60, 0.03), (0.75, 0, 0.8), 0.045, "crater c", **sway)
    # the head: a heavy ring of rock around a round mouth
    h, a = vec([0.02, 0.89, 0.20]), unit([0.08, 0.04, 1.0])
    c.add("head", turned([(0.200, -0.17), (0.300, -0.08), (0.325, 0.06), (0.300, 0.165), (0.232, 0.185), (0.205, 0.10), (0.175, -0.01), (0.02, -0.03)], h, axis=a, color=[(0, SHADE), (0.25, ROCK), (0.45, PALE), (0.60, 0xDCE2F4), (0.70, DEEP), (0.85, MAW), (1, MAW)], sides=11), mat="hide", rough=0.03, **sway)
    c.add("throat", ball(h - a * 0.005, (0.23, 0.23, 0.05), [(0, 0x2C8CE8), (0.5, ICE), (1, 0xE8FCFF)], n=10), mat="eye", glow=0.75, rough=0, **sway)
    side, top = unit(np.cross((0, 1, 0), a)), None; top = unit(np.cross(a, side))
    for row, (n, r, deep, long, wide) in enumerate(((9, 0.222, 0.165, 0.120, 0.034), (7, 0.185, 0.045, 0.085, 0.022))):
        teeth = []
        for t in np.arange(n) * TAU / n + 0.35 * row + 0.17:
            d = side * np.sin(t) + top * np.cos(t); p = h + d * r + a * deep
            teeth.append(horn([tuple(p), tuple(p - d * long * 0.45 + a * long * 0.45), tuple(p - d * long + a * long * 0.50)], wide, 0x9CDCF8, tip=0xFFFFFF, sides=5))
        c.add(f"teeth {row}", teeth, mat="ceramic", rough=0, glow=0.10, **sway)
    # four eyes, two and two, that have only ever seen the dark
    for s in (-1, 1):
        for k, (t, size) in enumerate(((0.80, 0.078), (1.34, 0.054))):
            d = side * np.sin(s * t) + top * np.cos(t); p = h + d * 0.300 + a * 0.115
            c.add(f"socket {s} {k}", ball(p, (size * 1.55, size * 1.55, size * 1.3), SHADE, n=8), mat="hide", rough=0, **sway)
            c.add(f"eye {s} {k}", ball(p + d * size * 0.32 + a * size * 0.46, (size * 1.12, size * 1.12, size), [(0, 0xFFC860), (1, 0xFFF4C0)], n=8), mat="eye", glow=0.6, rough=0, **sway)
    # the crescent on its brow
    m = h + top * 0.425 - a * 0.02; arc = np.linspace(-2.5, 2.5, 13)
    c.add("crescent", block([(*(m + side * np.sin(t) * 0.165 - top * np.cos(t) * 0.165), 0.004 + 0.066 * np.cos(t / 2.5 * np.pi / 2), 0.010 + 0.026 * np.cos(t / 2.5 * np.pi / 2)) for t in arc], [(0, 0xFFF6D8), (0.5, 0xF0DCA0), (1, 0xFFF6D8)], up=tuple(a), sides=6, cap=(0, 0)), mat="ceramic", rough=0, glow=0.16, **sway)
    # splinters of ice along its back
    for i, (p, d, s) in enumerate((((-0.36, 0.44, -0.33), (-0.5, 0.5, -0.8), 0.15), ((-0.30, 0.72, -0.37), (-0.3, 0.6, -0.9), 0.17), ((-0.13, 0.99, -0.27), (-0.2, 1, -0.6), 0.15), ((0.30, 0.52, -0.30), (0.1, 1, -0.4), 0.11), ((0.46, 0.44, -0.24), (0.5, 0.9, -0.3), 0.09))):
        p, d = vec(p), unit(d); c.add(f"shard {i}", horn([tuple(p - d * 0.05), tuple(p + d * s * 0.5), tuple(p + d * s)], s * 0.34, 0x4CB4F0, tip=0xE8FCFF, sides=5), mat="ceramic", rough=0, glow=0.18, **(sway if i < 3 else {}))
