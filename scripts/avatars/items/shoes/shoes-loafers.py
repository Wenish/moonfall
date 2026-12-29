"""Loafers: long and low with a raised apron, a strap over the instep held by a buckle, and a low heel."""
from _shared import *


def top_of(field, x, z):
    t = np.linspace(0.16, 0.02, 600, dtype=F)
    return float(t[np.flatnonzero(field(np.stack([np.full(600, x, F), t, np.full(600, z, F)], 1)) < 0)[0]])


def build():
    toe = pillow((SX, 0.040, 0.082), (0.058, 0.039, 0.084), 2.5)
    heel = leg_tube([(0.024, 0.055, 0.063, -0.006, 0.006), (0.058, 0.054, 0.059, -0.004, 0.003), (0.094, 0.052, 0.055, -0.002, 0.001)], 2.3, 0.010)
    whole = both(fuse(toe, heel, rod((SX - 0.003, 0.068, 0.020), (SX, 0.048, 0.088), 0.034, 0.032), k=0.030), above(0.016), k=0.004)
    apron = lambda x, y, z: np.where(z > 0.05, np.hypot((np.abs(x) - SX) / 0.039, (z - 0.072) / 0.066) - 1, 9) * 0.045
    upper = groove(whole, apron, 0.0045, 0.0045)
    z = 0.094
    y = top_of(whole, SX, z)
    slope = np.degrees(np.arctan2(top_of(whole, SX, z - 0.01) - top_of(whole, SX, z + 0.01), 0.02))
    band_ = shoe_bar(whole, z - SZ, 0.040, 0.012, 0.006)
    top = top_of(band_, SX, z)
    buckle = move(box((0, 0, 0), (0.044, 0.011, 0.026), 0.005), (SX, top, z), turn(x=slope))
    base = lambda x, z: smooth(-0.034, -0.026, z) * smooth(0.075, 0.050, z) * 0.014 + smooth(0.10, 0.13, z) * 0.006
    return both_feet((upper, "primary", "vinyl", 400, {"shade": seam(apron), "name": "upper"}), (band_, "primary", "vinyl", 130, {"voxel": 0.003}),
                     (buckle, "accent", "metal", 120, {"voxel": 0.0026}), (slab(footprint(0.065, 0.057, 0.124, 0.006), base, 0.030, 0.007), "secondary", "rubber", 250))
