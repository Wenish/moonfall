"""Tall and slim: a high laced shaft, a hard cap over the toes and a sole with a real heel."""
from _shared import *


def build():
    whole = last(0.149, 0.0555, (0.057, 0.047, 0.078), square=2.3, instep=0.036)
    cap = lambda x, y, z: z - 0.112 - (y - 0.05) * 0.35
    base = lambda x, z: smooth(-0.030, -0.022, z) * smooth(0.075, 0.050, z) * 0.014 + smooth(0.10, 0.125, z) * 0.005
    bars = fuse(*[strap(whole, z, y, t, 0.0075, 0.0085, 0.028) for z, y, t in ((0.098, 0.082, 28), (0.077, 0.094, 38), (0.059, 0.112, 60), (0.052, 0.132, 80))])
    return both_feet((groove(whole, cap, 0.0045, 0.005), "primary", "vinyl", 380, {"shade": seam(cap), "name": "upper"}), (welt(whole, 0.040, 0.0035, 0.012), "secondary", "rubber", 120, {"voxel": 0.0034}),
                     (treads(slab(footprint(0.065, 0.058, 0.115), base, 0.041, 0.006), (-0.054, 0.070), 0.012, 0.012), "secondary", "rubber", 260, {"voxel": 0.0036}), (bars, "accent", "rubber", 200, {"voxel": 0.0028}))
