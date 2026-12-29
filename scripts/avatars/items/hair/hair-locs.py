"""Locs: thick round ropes from the crown down to the shoulders, side by side all around, and swept off the forehead to the sides."""
from kit.hair import *
from kit.cloth import loft

MASS = [(0.500, 0.190, 0.050, -0.170), (0.580, 0.220, 0.100, -0.120), (0.660, 0.240, 0.180, -0.050), (0.740, 0.246, 0.214, -0.020), (0.820, 0.240, 0.222, -0.010),
        (0.910, 0.216, 0.210, -0.006), (0.985, 0.160, 0.160, -0.004), (1.026, 0.060, 0.060, -0.004)]


def around(turned, y, out):
    ys = [m[0] for m in MASS]
    w, d, z = (np.interp(y, ys, [m[k] for m in MASS]) for k in (1, 2, 3))
    a = np.radians(turned)
    return np.array([np.sin(a) * (w + out), y, z + np.cos(a) * (d + out)])


def rope(turned, low, r=0.034, sway=0.0):
    """A rope of even thickness with a round end."""
    heights = [h for h in (0.900, 0.800, 0.700, 0.600) if h > low + 0.05]
    points = [np.array([0.0, 1.020, -0.040]), around(turned, 0.975, -0.010), *[around(turned + sway * i, h, 0.016) for i, h in enumerate(heights)], around(turned + sway * len(heights), low, 0.020)]
    size = np.array([0.5, 0.8] + [1.0] * len(heights) + [0.92]) * r
    return strand(points, size, size, out=(0, 0.7, -0.03), steps=24, tip=0.5)


def swept(s, start, end, low, r=0.033):
    keys = [(s * start, 78, 0.004), (s * (start + end) / 2, 58, 0.036), (s * end * 0.9, 34, 0.044), (s * end, low, 0.044)]
    size = [r * 0.6, r, r, r * 0.92]
    return lock(keys, size, size, steps=20, tip=0.5)


def build():
    mass = loft(MASS, 2.4, 0.022)
    core = mass
    mass = Field(lambda p: core(p) * (1 - 0.5 * smooth(0.86, 0.97, p[:, 1])), core.low, core.high)
    mass = cut(mass, pillow((0, 0.60, 0.25), (0.190, 0.320, 0.240), 2.7), k=0.030)
    turns = [180, 160, -160, 140, -140, 120, -120, 100, -100, 82, -82]
    lows = [0.450, 0.470, 0.460, 0.480, 0.490, 0.500, 0.490, 0.520, 0.530, 0.560, 0.550]
    back = [rope(t, low, 0.036, 1.2 if i % 2 else -1.2) for i, (t, low) in enumerate(zip(turns, lows))]
    front = [swept(s, a, b, low) for s in (1, -1) for a, b, low in ((2, 14, 16), (12, 32, 10), (24, 48, 0), (38, 62, -12), (52, 74, -26))]
    crown = ball((0, 1.000, -0.030), (0.110, 0.050, 0.110))
    whole = fuse(fuse(mass, crown, k=0.02), locks(*back, *front, k=0.004), k=0.012)
    whole = cut(whole, grow(head, 0.0015), k=0.004)
    return hair_item([Piece(whole, "primary", "hair", 3100, hair_weights, name="hair", hidden=False)])
