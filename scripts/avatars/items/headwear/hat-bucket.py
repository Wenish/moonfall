"""A bucket hat: a crown that gets narrower to a flat top, and a thick brim that slopes down all around."""
from _shared import *


def build():
    crown = loft([(-0.010, 0.274, 0.256), (0.05, 0.266, 0.248), (0.12, 0.250, 0.232), (0.200, 0.226, 0.208)], 2.45, 0.030)
    holds(crown)
    deep = 0.905
    brim = lathe([(0.20, 0.016), (0.268, 0.016), (0.316, -0.006), (0.352, -0.038), (0.339, -0.050), (0.306, -0.024), (0.262, -0.004), (0.20, -0.004)], 0.008, deep)
    stitch = lambda x, y, z: np.hypot(x, z / deep) - 0.325
    top = lambda x, y, z: np.minimum(np.abs(y - 0.180), np.abs(y - 0.062))
    return closed(part(groove(crown, top, 0.0035, 0.005), "primary", 1000, line=top, name="crown"),
                  part(groove(brim, stitch, 0.003, 0.004), "primary", 820, line=stitch, name="brim"),
                  part(band(crown, 0.010, 0.060, 0.007), "secondary", 420, voxel=0.003, name="band"), ear=0)
