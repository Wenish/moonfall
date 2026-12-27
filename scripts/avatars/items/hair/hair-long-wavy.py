"""Long wavy hair: fat locks lie side by side over a wide mass, swing left and right together on their way down, and end round."""
from kit.hair import *
from kit.cloth import loft

"""The mass under the locks: height, half width, half depth, middle."""
MASS = [(0.420, 0.180, 0.040, -0.170), (0.520, 0.222, 0.090, -0.128), (0.600, 0.246, 0.205, -0.030), (0.690, 0.262, 0.250, -0.010),
        (0.800, 0.258, 0.236, -0.012), (0.900, 0.234, 0.230, -0.006), (0.985, 0.182, 0.180, -0.004), (1.040, 0.074, 0.074, -0.004)]


STEP = 0.215  # from one wave to the next


def waves(field):
    """Below the eyes everything sways together, and swells and narrows a little."""
    def warp(x, y, z):
        on, a = smooth(0.84, 0.66, y), 2 * np.pi * (y - 0.375) / STEP
        s, c = np.sin(a) * on, np.cos(a) * on
        return (x + 0.019 * c) / (1 + 0.062 * s), y, z + 0.014 * s * smooth(0.05, -0.05, z)
    return bent(field, warp, 0.04)


def around(turned, y, out):
    """A point beside the mass."""
    ys = [m[0] for m in MASS]
    w, d, z = (np.interp(y, ys, [m[k] for m in MASS]) for k in (1, 2, 3))
    a = np.radians(turned)
    return np.array([np.sin(a) * (w + out), y, z + np.cos(a) * (d + out)])


def wave(turned, low, wide=0.058, thick=0.046):
    points = [around(turned, 1.000, -0.040), around(turned, 0.900, -0.012), *[around(turned, y, 0.010) for y in (0.790, 0.680, 0.580, 0.480) if y > low + 0.04], around(turned, low, 0.010)]
    size = np.concatenate([[0.55, 0.85], np.ones(len(points) - 3), [0.80]])
    return strand(points, size * wide, size * thick, out=(0, 0.7, -0.03), steps=30, tip=0.95)


def build():
    mass = loft(MASS, 3.0, 0.026)
    mass = cut(mass, pillow((-0.004, 0.60, 0.25), (0.188, 0.345, 0.240), 2.5), k=0.030)
    back = [wave(t, low, wide) for t, low, wide in ((180, 0.372, 0.060), (153, 0.388, 0.060), (-153, 0.380, 0.060), (126, 0.420, 0.060), (-126, 0.412, 0.060), (98, 0.500, 0.058), (-98, 0.494, 0.058))]
    front = [
        strand([on_head(-26, 80, 0.026), on_head(-2, 60, 0.042), on_head(28, 42, 0.048), on_head(54, 24, 0.048), on_head(68, -2, 0.050), (0.242, 0.655, 0.092), (0.240, 0.580, 0.082), (0.234, 0.500, 0.074)],
               [0.050, 0.074, 0.076, 0.066, 0.056, 0.054, 0.052, 0.040], [0.022, 0.032, 0.036, 0.036, 0.038, 0.038, 0.036, 0.030], out=HEAD, steps=34, tip=0.95),
        strand([on_head(-34, 78, 0.026), on_head(-42, 56, 0.042), on_head(-56, 32, 0.044), on_head(-68, 4, 0.050), (-0.242, 0.665, 0.092), (-0.240, 0.590, 0.082), (-0.234, 0.510, 0.074)],
               [0.044, 0.060, 0.062, 0.058, 0.054, 0.052, 0.040], [0.022, 0.030, 0.034, 0.038, 0.038, 0.036, 0.030], out=HEAD, steps=34, tip=0.95)]
    whole = waves(fuse(mass, locks(*back, *front, k=0.012), k=0.026))
    whole = cut(whole, grow(head, 0.0015), k=0.004)
    return hair_item([Piece(whole, "primary", "hair", 3000, hair_weights, name="hair", hidden=False)])
