"""Full at the thigh and narrower down, with a pressed crease in front, and the end of a woven belt that hangs out under the top."""
from _shared import *


def build():
    leg = leg_tube([(0.090, 0.079, 0.088, 0.002, 0.003), (0.130, 0.083, 0.093, 0.002, 0.005), (0.190, 0.085, 0.099, 0.001, 0.005), (0.245, 0.080, 0.099, 0, 0.000), (0.300, 0.069, 0.093, 0, -0.010), (0.340, 0.061, 0.085, 0, -0.017)], 2.2, 0.013)
    # the crease is a soft ridge
    leg = rough(leg, lambda x, y, z: 0.009 * np.exp(-((x - 0.088) / 0.013) ** 2) * smooth(0.02, 0.05, z) * smooth(0.27, 0.24, y) * smooth(0.112, 0.135, y), 0.009)
    hem = lambda x, y, z: y - 0.112
    belt = both(grow(fuse(leg, mirror(leg), seat(), k=0.05), 0.0070), box((0, 0.284, 0), (1, 0.030, 1), 0.004), k=0.006)
    tail = strand([(0.060, 0.284, 0.108), (0.062, 0.262, 0.116), (0.064, 0.238, 0.116), (0.066, 0.216, 0.112)], 0.0145, 0.0070, tip=0.7)
    return Item({"full": [*trousers(groove(leg, hem, 0.0035), tris=560, shade=seam(hem)), Piece(belt, "secondary", "rubber", 170, all_on("hips")), Piece(tail, "secondary", "rubber", 90, leg_weights, voxel=0.003)]}, hides=PANTS_HIDE, around=[everything])
