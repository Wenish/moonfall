"""Straight and wide, with the thick light stitching that says denim: at the hem, down the side, around the pockets."""
from _shared import *


def build():
    leg = leg_tube([(0.090, 0.090, 0.099, 0.002, 0.010), (0.150, 0.086, 0.097, 0.002, 0.007), (0.230, 0.080, 0.097, 0, 0.000), (0.300, 0.069, 0.093, 0, -0.010), (0.340, 0.061, 0.085, 0, -0.017)], 2.6, 0.013)
    hem = lambda x, y, z: y - 0.118
    front = lambda x, y, z: np.where(z > 0, np.hypot(np.abs(x) - 0.160, y - 0.312) - 0.070, 9)
    flat = outline([(-0.027, 0.028), (0.027, 0.028), (0.027, -0.014), (0, -0.030), (-0.027, -0.014)], 0.006)
    pocket_ = on_surface(leg, flat, (-0.084, 0.244), 0.008, back=True)
    border = outline([(-0.018, 0.034), (0.018, 0.034), (0.018, -0.008), (0, -0.018), (-0.018, -0.008)], 0.005)
    around = both(grow(pocket_, 0.0042), Field(lambda p: np.maximum(np.abs(border(-p[:, 0] + F(0.084) - 0, p[:, 1] - F(0.244))) - F(0.0050), p[:, 2]), v(-BIG, -BIG, -BIG), v(BIG, BIG, 0)), k=0.003)
    fly = strand([(0.012, 0.30, 0.098), (0.013, 0.262, 0.100), (0.002, 0.236, 0.092)], 0.005, 0.005)
    return Item({"full": [*trousers(leg, tris=340), *sides(fuse(thread(leg, hem, 0.0055, 0.005), thread(leg, front, 0.0055, 0.005)), "secondary", tris=230, weights=leg_weights, voxel=0.003),
                          *sides(pocket_, tris=60, weights=leg_weights, voxel=0.0034), *sides(around, "secondary", tris=90, weights=leg_weights, voxel=0.003), Piece(fly, "secondary", tris=40, weights=all_on("hips"), voxel=0.003)]}, hides=PANTS_HIDE, around=[everything])
