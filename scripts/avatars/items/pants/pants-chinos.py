"""Full at the thigh and narrower down, with a pressed crease in front, and a woven belt whose end lies along the waistband."""
from _shared import *


def build():
    leg = leg_tube([(0.090, 0.079, 0.088, 0.002, 0.003), (0.130, 0.083, 0.093, 0.002, 0.005), (0.190, 0.085, 0.099, 0.001, 0.005), (0.245, 0.080, 0.099, 0, 0.000), (0.300, 0.069, 0.093, 0, -0.010), (0.340, 0.061, 0.085, 0, -0.017)], 2.2, 0.013)
    # the crease is a soft ridge
    leg = rough(leg, lambda x, y, z: 0.009 * np.exp(-((x - 0.088) / 0.013) ** 2) * smooth(0.02, 0.05, z) * smooth(0.27, 0.24, y) * smooth(0.112, 0.135, y), 0.009)
    hem = lambda x, y, z: y - 0.112
    waist = fuse(leg, mirror(leg), seat(), k=0.05)
    belt = both(grow(waist, 0.0070), box((0, 0.276, 0), (1, 0.030, 1), 0.004), k=0.006)
    # the belt's end lies along the waistband, just past the buckle
    tail = on_surface(belt, square(0.060, 0.022, 0.009), (0.040, 0.270), 0.006, turned=-8)
    buckle = on_surface(belt, square(0.034, 0.034, 0.008), (0.0, 0.274), 0.010)
    return Item({"full": [*trousers(groove(leg, hem, 0.0035), tris=560, shade=seam(hem)), Piece(fuse(belt, tail, k=0.003), "secondary", "rubber", 260, all_on("hips"), voxel=0.0034), Piece(buckle, "gold", "metal", 80, all_on("hips"), voxel=0.003)]}, hides=PANTS_HIDE, around=[everything])
