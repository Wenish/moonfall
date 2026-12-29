"""A flannel shirt worn open over a T-shirt: big checks, a collar that lies open, a rounded shirttail and rolled sleeves."""
from kit.cloth import *

HEM = 0.270
edge = lambda y: F(0.032) + np.maximum(F(0.49) - y, 0) * F(0.10) + np.maximum(y - F(0.49), 0) * F(0.40)  # half the opening at that height


def checks(field, around, step, count, radius, wide=0.010, raised=0.0045, low=0.0, high=1.0, shift=0.0):
    """Crossing stripes laid over something. `around(points)` is (angle, height)."""
    def f(p):
        a, h = around(p)
        across = np.abs((h - F(low)) % F(step) - F(step / 2)) - F(wide)
        t = (a * count / F(2 * np.pi) + F(shift)) % 1.0
        down = np.abs(t - 0.5) * F(2 * np.pi / count * radius) - F(wide)
        return np.maximum(np.minimum(across, down), np.maximum(F(low) - h, h - F(high))).astype(F)
    grid = Field(f, field.low - raised, field.high + raised)
    return cut(both(grow(field, raised), grid, k=0.005), grow(field, -0.008))


def build():
    plain = loft([(HEM, 0.168, 0.135), (HEM + 0.05, 0.165, 0.132), (0.42, 0.142, 0.117), (0.475, 0.128, 0.103), (0.512, 0.112, 0.090), (0.536, 0.088, 0.079), (0.556, 0.066, 0.064)], 2.5, 0.014)
    # the shirttail rises at the sides
    tail = lambda x: HEM + 0.046 * smooth(0.05, 0.17, np.abs(x))
    whole = both(plain, free(lambda x, y, z: tail(x) - y, (-0.3, 0.2, -0.3), (0.3, 0.7, 0.3)), k=0.012)
    gap = free(lambda x, y, z: np.maximum((np.abs(x) - edge(y)) * F(0.96), -z), (-0.12, HEM - 0.05, 0), (0.12, 0.65, 0.2))
    coat = cut(whole, gap, k=0.012)
    grid = checks(coat, lambda p: (np.arctan2(p[:, 0], p[:, 2]), p[:, 1]), 0.060, 10, 0.13, low=0.296, high=0.500)
    grid = cut(grid, grow(gap, 0.012), free(lambda x, y, z: y - tail(x) - 0.012, (-0.3, 0.2, -0.3), (0.3, 0.4, 0.3)), k=0.004)

    # the shirt below, with its own round neck
    shirt_ = loft([(HEM + 0.014, 0.150, 0.118), (0.40, 0.130, 0.105), (0.48, 0.106, 0.087), (0.530, 0.078, 0.074), (0.552, 0.064, 0.062)], 2.5, 0.012)
    shirt_ = both(shirt_, box((0, 0.42, 0.08), (0.20, 0.4, 0.24), 0.01))
    neck_ = ring((0, 0.546, 0.000), 0.060, 0.013, turn(x=12))

    # the collar goes around the back of the neck and ends on both edges of the opening
    hole = loft([(-0.08, 0.068, 0.066), (0.08, 0.070, 0.068)], 2.0, 0.004)
    fold = cut(loft([(-0.026, 0.106, 0.102), (-0.012, 0.106, 0.102), (0.012, 0.092, 0.090), (0.022, 0.082, 0.080)], 2.1, 0.010), hole, k=0.008)
    fold = move(fold, (0, 0.552, -0.002), turn(x=10))
    fold = cut(fold, free(lambda x, y, z: np.maximum(np.abs(x) - edge(y) - 0.004, -z), (-0.12, 0.45, 0), (0.12, 0.65, 0.2)), k=0.010)
    leaf = outline([(0.042, 0.520), (0.058, 0.552), (0.110, 0.520), (0.090, 0.456), (0.040, 0.492)], 0.007)
    leaves = pair(on_surface(plain, leaf, (0, 0), 0.022, deep=0.006))
    collar_ = cut(fuse(fold, leaves, k=0.012), gap, k=0.006)

    # long sleeves rolled up into a thick turn
    sleeve_ = tube_on_arm([(-0.020, 0.052), (0.030, 0.064), (0.090, 0.070), (0.118, 0.064)], 0.98, 0.012)
    side_ = np.cross(ARM, (0, 0, 1)); side_ = (side_ / np.linalg.norm(side_)).astype(F); other = np.cross(ARM, side_).astype(F)
    arm_checks = checks(sleeve_, lambda p: (np.arctan2((p - SHOULDER) @ side_, (p - SHOULDER) @ other), (p - SHOULDER) @ ARM), 0.060, 5, 0.068, low=0.018, high=0.104)
    roll = tube_on_arm([(0.106, 0.071), (0.128, 0.078), (0.150, 0.071)], 1.0, 0.012)
    turn_ = lambda x, y, z: along_arm(np.stack([x, y, z], 1)) - 0.128
    return Item({"full": [
        Piece(coat, "primary", "cloth", 560, trunk_weights, name="trunk"),
        Piece(grid, "accent", "cloth", 1300, trunk_weights, voxel=0.0034),
        Piece(shirt_, "secondary", "cloth", 220, trunk_weights), Piece(neck_, "secondary", "cloth", 130, trunk_weights),
        Piece(collar_, "primary", "cloth", 480, trunk_weights, voxel=0.003),
        *sides(sleeve_, tris=180), *sides(arm_checks, "accent", tris=280, voxel=0.0034),
        *sides(groove(roll, turn_, 0.005, 0.005), tris=180, shade=seam(turn_)),
    ]}, hides=LONG_HIDES, around=[everything], about={"push": 0.035})
