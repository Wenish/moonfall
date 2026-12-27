from kit.cloth import *


def build():
    leg = leg_tube([(0.098, 0.078, 0.084, 0.004, 0.006), (0.130, 0.075, 0.081, 0.002, 0.004), (0.200, 0.069, 0.078), (0.300, 0.062, 0.078)], 2.5)
    hem = leg_tube([(0.082, 0.081, 0.088, 0.004, 0.006), (0.102, 0.084, 0.091, 0.004, 0.006), (0.124, 0.081, 0.088, 0.004, 0.005)], 2.5, 0.008)
    seams = seam(lambda x, y, z: (np.abs(x) - LEG_X - 0.004) + (z < 0) * 9, wide=0.0035)
    return Item({"full": [Piece(trousers(leg), "primary", "cloth", 760, shade=lambda x, y, z: seams(x, y, z) * 0.5, name="main"), Piece(pair(hem), "secondary", "cloth", 420)]}, hides=PANTS_HIDE, around=[everything])
