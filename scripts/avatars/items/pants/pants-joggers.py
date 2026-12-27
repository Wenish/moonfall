from kit.cloth import *


def build():
    # wide, and blown up over the cuffs
    leg = leg_tube([(0.112, 0.060, 0.064, 0, 0.006), (0.130, 0.080, 0.086, 0, 0.010), (0.165, 0.089, 0.098, 0, 0.011), (0.230, 0.084, 0.102, 0, 0.004), (0.296, 0.074, 0.100, 0, -0.005), (0.340, 0.064, 0.090, 0, -0.014)], 2.4, 0.014)
    cuffs = leg_tube([(0.094, 0.060, 0.064, 0, 0.006), (0.110, 0.064, 0.068, 0, 0.006), (0.126, 0.060, 0.064, 0, 0.006)], 2.3, 0.010)
    cord = pair(strand([(0.020, 0.300, 0.106), (0.022, 0.278, 0.110), (0.024, 0.250, 0.106)], 0.0085, 0.007))
    return Item({"full": [*trousers(leg), *sides(cuffs, tris=170, weights=leg_weights), Piece(cord, "secondary", "rubber", 150, all_on("hips"), voxel=0.003)]}, hides=PANTS_HIDE, around=[everything])
