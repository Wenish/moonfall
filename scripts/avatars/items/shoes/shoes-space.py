"""Moon boots: blown up, on a slab with wide treads, with two broad straps over the foot and a ring at the top."""
from _shared import *


def build():
    whole = fuse(pillow((SX, 0.050, 0.066), (0.071, 0.050, 0.084), 2.3), pillow((SX - 0.002, 0.060, -0.010), (0.064, 0.042, 0.066), 2.3), leg_tube([(0.05, 0.055, 0.060, -0.004, 0.003), (0.140, 0.055, 0.056, -0.002, 0.001)], 2.2, 0.010), k=0.020)
    ring_ = collar_ring(0.140, 0.0475, 0.0105)
    straps = fuse(strap(whole, 0.116, 0.090, 30, 0.0115, 0.0090, 0.046, 0.060), strap(whole, 0.086, 0.100, 40, 0.0115, 0.0090, 0.046, 0.066))
    base = slab(footprint(0.077, 0.072, 0.122), 0.0, 0.040, 0.010)
    return both_feet((whole, "primary", "cloth", 320, {"name": "upper"}), (ring_, "secondary", "vinyl", 90), (straps, "accent", "rubber", 210, {"voxel": 0.0032}),
                     (treads(base, (-0.056, 0.000, 0.056), 0.014, 0.018), "secondary", "rubber", 260, {"voxel": 0.0036}))
