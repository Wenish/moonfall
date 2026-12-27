"""For the mountains of the moon: broad, padded around the ankle, with crossed golden laces and deep treads."""
from _shared import *


def build():
    whole = last(0.112, 0.053, (0.065, 0.050, 0.079), square=2.6, instep=0.040)
    toe = panel(whole, [(0.100, 0.0), (0.108, 0.056), (0.128, 0.100), (0.180, 0.100), (0.180, 0.0)], 0.0065)
    counter = panel(whole, [(-0.10, 0.0), (-0.10, 0.080), (-0.050, 0.080), (-0.026, 0.050), (-0.026, 0.0)], 0.0065)
    base = slab(footprint(0.076, 0.070, 0.122), lambda x, z: smooth(0.090, 0.125, z) * 0.008, 0.042, 0.007)
    return both_feet((whole, "primary", "vinyl", 300, {"name": "upper"}), (fuse(toe, counter), "primary", "vinyl", 110), (fuse(collar_ring(0.110, 0.048, 0.0115), collar_ring(0.094, 0.050, 0.0100), k=0.004), "primary", "cloth", 110),
                     (treads(base, (-0.056, 0.000, 0.056), 0.014, 0.017), "secondary", "rubber", 300, {"voxel": 0.0036}), (cross_laces(whole, (0.070, 0.093, 0.115), 0.029, 0.0082), "accent", "rubber", 160, {"voxel": 0.0028}))
