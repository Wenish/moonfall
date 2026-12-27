from kit.cloth import *


def build():
    leg = leg_tube([(0.118, 0.052, 0.054), (0.142, 0.068, 0.072), (0.190, 0.072, 0.078), (0.250, 0.069, 0.080), (0.300, 0.062, 0.078)])
    main = rough(trousers(leg), lambda x, y, z: 0.0028 * np.sin(y * 150 + np.abs(x) * 30) * smooth(0.205, 0.165, y), 0.0028)
    cuffs = pair(ribs(leg_tube([(0.098, 0.050, 0.052), (0.112, 0.053, 0.055), (0.126, 0.050, 0.052)], r=0.007), 22, 0.0014, (LEG_X, 0)))
    cord = pair(rod((0.012, 0.310, 0.094), (0.018, 0.250, 0.096), 0.006))
    return Item({"full": [Piece(main, "primary", "cloth", 820, name="main"), Piece(cuffs, "primary", "cloth", 320), Piece(cord, "secondary", "rubber", 90, voxel=0.003)]}, hides=PANTS_HIDE, around=[everything])
