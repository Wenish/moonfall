"""A sun hat: a round straw crown, a very wide brim that waves gently, and a ribbon tied in a bow at the side."""
from _shared import *


def build():
    crown = dome(0.266, 0.196, 0.250, 2.4)
    holds(crown)
    wide, deep = 0.400, 0.320

    def lift(x, z):
        r = np.hypot(x, z / (deep / wide))
        out = smooth(0.26, wide, r)
        # turned up in front, so the eyes stay in sight from above
        front_ = smooth(0.0, deep, z)
        return -0.012 * out + 0.050 * out * front_ + 0.012 * np.sin(np.arctan2(x, z) * 3 + 0.6) * out
    brim = flat_brim(wide, deep, 0.026, lift, margin=0.10)
    # rows of plaited straw
    rows = lambda x, y, z: (np.hypot(x, z / (deep / wide)) - 0.30) % 0.050 - 0.025
    ribbon = band(crown, 0.012, 0.068, 0.011)
    # a bow on the right, a little to the front
    loop = lambda s: move(ball((0, 0, 0), (0.064, 0.044, 0.026)), (s * 0.066, 0.010, 0.020), turn(z=s * 16))
    end = lambda s: strand([(s * 0.012, -0.012, 0.024), (s * 0.046, -0.040, 0.050), (s * 0.084, -0.048, 0.090)], [0.018, 0.026, 0.024], [0.012, 0.012, 0.012], steps=10, tip=0.6)
    bow = fuse(loop(1), loop(-1), end(1), end(-1), ball((0, 0, 0.034), (0.030, 0.032, 0.024)), k=0.006)
    a = np.radians(-50)
    bow = move(bow, (np.sin(a) * 0.286, 0.046, np.cos(a) * 0.270), turn(y=-50))
    return closed(part(crown, "primary", 520, name="crown"),
                  part(groove(brim, rows, 0.003, 0.006), "primary", 820, line=rows, voxel=0.0036, name="brim"),
                  part(fuse(ribbon, bow), "secondary", 800, voxel=0.003, name="ribbon"), ear=0)
