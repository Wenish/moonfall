"""A polo shirt: a folded, pointed collar, a short placket with two buttons, and banded short sleeves."""
from kit.cloth import *


def disc(r, steps=20):
    return outline([(r * np.cos(t), r * np.sin(t)) for t in np.linspace(0, 2 * np.pi, steps, endpoint=False)])


def build():
    hem, end = 0.292, 0.090
    plain = loft([(hem - 0.018, 0.164, 0.130), (hem + 0.05, 0.160, 0.127), (0.42, 0.142, 0.115), (0.475, 0.128, 0.101), (0.512, 0.112, 0.089), (0.536, 0.088, 0.078), (0.556, 0.066, 0.064)], 2.8, 0.014)
    # a little longer behind than in front
    low = lambda z: hem - 0.018 * smooth(0.04, -0.10, z)
    whole = both(plain, free(lambda x, y, z: low(z) - y, (-0.3, 0.2, -0.3), (0.3, 0.7, 0.3)), k=0.012)
    stitch = lambda x, y, z: y - low(z) - 0.022
    trunk_ = groove(whole, stitch)
    # the collar stands around the neck and folds down into two points in front
    hole = loft([(-0.08, 0.056, 0.054), (0.08, 0.058, 0.056)], 2.0, 0.004)
    fold = cut(loft([(-0.026, 0.100, 0.096), (-0.012, 0.100, 0.096), (0.012, 0.084, 0.082), (0.022, 0.074, 0.072)], 2.1, 0.010), hole, k=0.008)
    fold = move(fold, (0, 0.552, 0.000), turn(x=10))
    fold = cut(fold, free(lambda x, y, z: np.maximum(np.abs(x) - 0.012 - np.maximum(y - 0.52, 0) * 0.5, -z), (-0.1, 0.45, 0), (0.1, 0.65, 0.2)), k=0.010)
    leaf = outline([(0.010, 0.536), (0.040, 0.560), (0.094, 0.530), (0.056, 0.470), (0.016, 0.508)], 0.007)
    leaves = pair(on_surface(whole, leaf, (0, 0), 0.020, deep=0.006))
    collar_ = fuse(fold, leaves, k=0.012)
    placket = on_surface(whole, square(0.036, 0.100, 0.008), (0, 0.474), 0.008)
    buttons = fuse(*[on_surface(whole, disc(0.0115), (0, y), 0.016, deep=0.0) for y in (0.482, 0.446)])
    # short sleeves, finished with a band in the collar's color
    sleeve_ = tube_on_arm([(-0.020, 0.050), (0.030, 0.063), (end - 0.012, 0.071)], 0.98, 0.012)
    band_ = cut(tube_on_arm([(end - 0.026, 0.074), (end - 0.012, 0.077), (end + 0.004, 0.075)], 0.98, 0.009),
                tube_on_arm([(end - 0.010, 0.058), (end + 0.03, 0.060)], 0.98, 0.005), k=0.005)
    return Item({"full": [
        Piece(trunk_, "primary", "cloth", 820, trunk_weights, shade=seam(stitch), name="trunk"),
        *sides(sleeve_, tris=300), *sides(band_, "secondary", tris=220),
        Piece(collar_, "secondary", "cloth", 800, trunk_weights, voxel=0.003),
        Piece(placket, "primary", "cloth", 160, trunk_weights, voxel=0.003),
        Piece(buttons, "accent", "rubber", 200, trunk_weights, voxel=0.0024),
    ]}, hides=TOP_HIDES, around=[everything], about={"push": 0.030})
