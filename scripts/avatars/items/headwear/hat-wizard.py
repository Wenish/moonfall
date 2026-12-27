"""A wizard's hat: a wide brim, a tall cone whose tip has given up, and stars."""
from _shared import *


def build():
    cone = loft([(-0.006, 0.266, 0.248), (0.05, 0.250, 0.234), (0.13, 0.196, 0.186), (0.22, 0.138, 0.134, -0.006, 0.004), (0.31, 0.090, 0.090, -0.018, 0.020), (0.37, 0.066, 0.066, -0.026, 0.042)], 2.3, 0.020)
    tip = strand([(0.022, 0.32, -0.020), (0.050, 0.385, -0.028), (0.104, 0.425, -0.032), (0.160, 0.412, -0.030), (0.190, 0.372, -0.024)], [0.082, 0.064, 0.046, 0.032, 0.018], steps=22, tip=0.8)
    whole = fuse(cone, tip, k=0.030)
    holds(whole)
    brim = flat_brim(0.375, 0.350, 0.026, lambda x, z: 0.016 * np.cos(np.arctan2(x, z) * 2) * smooth(0.22, 0.36, np.hypot(x, z)) - 0.030 * smooth(0.25, 0.38, np.hypot(x, z)))
    shape = lambda r: outline(star(r, r * 0.54), 0.005)
    stars = [on_side(whole, shape(r), turned, y, 0.009) for r, turned, y in ((0.044, 14, 0.135), (0.030, -34, 0.205), (0.034, 78, 0.215), (0.040, -92, 0.120), (0.042, 160, 0.140), (0.030, -150, 0.225))]
    return closed(part(whole, "primary", 760, name="cone"), part(brim, "primary", 520, name="brim"), part(band(cone, 0.014, 0.056, 0.010), "secondary", 320, voxel=0.003, name="band"),
                  part(fuse(*stars), "accent", 460, "vinyl", voxel=0.0028, name="stars"))
