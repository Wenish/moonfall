"""Rain boots: smooth rubber with a round toe, a tall shaft that opens at the top and a dark sole with a matching rim."""
from _shared import *


def build():
    toe = pillow((SX, 0.048, 0.074), (0.065, 0.048, 0.078), 2.2)
    shaft = leg_tube([(0.026, 0.060, 0.068, -0.004, 0.006), (0.085, 0.053, 0.058, -0.004, 0.003), (0.115, 0.052, 0.055, -0.003, 0.001), (0.140, 0.053, 0.055, -0.002, 0.001)], 2.2, 0.010)
    whole = fuse(toe, shaft, rod((SX - 0.003, 0.095, 0.012), (SX, 0.050, 0.090), 0.036, 0.036), k=0.030)
    rim = leg_tube([(0.130, 0.056, 0.058, -0.002, 0.001), (0.139, 0.057, 0.059, -0.002, 0.001), (0.148, 0.056, 0.058, -0.002, 0.001)], 2.2, 0.007)
    base = lambda x, z: smooth(-0.034, -0.022, z) * smooth(0.070, 0.045, z) * 0.012
    sole_ = slab(footprint(0.072, 0.064, 0.118), base, 0.036, 0.008)
    return both_feet((whole, "primary", "vinyl", 460, {"name": "upper"}), (rim, "secondary", "rubber", 160, {"voxel": 0.0032}),
                     (sole_, "secondary", "rubber", 280, {"voxel": 0.0036}))
