"""A hoodie worn open: a shirt shows between two fat zips that spread to the hem."""
from _shared import *


def knitted(field, count, around, middle, half, depth=0.0040):
    """Fat ribs pressed into a band, but not into its round edges: (the band, its shade). `around` gives (angle, height)."""
    def press(x, y, z):
        a, h = around(x, y, z)
        return (0.5 - 0.5 * np.cos(a * count)) * smooth(half, half * 0.45, np.abs(h - middle))
    return rough(field, lambda x, y, z: -depth * press(x, y, z), depth), press


def on_wrist(x, y, z):
    q = np.stack([np.abs(x), y, z], 1) - SHOULDER
    side = np.cross(ARM, (0, 0, 1)); side = (side / np.linalg.norm(side)).astype(F)
    return np.arctan2(q @ side, q @ np.cross(ARM, side).astype(F)), q @ ARM


upright = lambda x, y, z: (np.arctan2(x, z), y)

HEM = 0.276
edge = lambda y: F(0.024) + (F(0.545) - y) * F(0.125)  # half the opening at that height


def open_hood(coat, big=1.04):
    """A hood that lies open on the shoulders, its two ends running down into the zips: (hood, its inside)."""
    end = 0.500
    x = float(edge(end)) + 0.007
    left = [front(coat, x, end, 0.001), front(coat, x + 0.010, 0.526, 0.011), (0.082, 0.560, 0.082), (0.112, 0.584, 0.030), (0.108, 0.598, -0.045), (0.058, 0.604, -0.104), (0, 0.605, -0.118)]
    sizes = np.array([0.012, 0.021, 0.031, 0.038, 0.041, 0.042, 0.042]) * big
    line = left + [(-a, b, c) for a, b, c in left[-2::-1]]
    roll = strand(line, np.concatenate([sizes, sizes[-2::-1]]), out=(0, 0.50, 0), steps=60, tip=0.8)
    bag = fuse(ball((0, 0.548, -0.110), (0.108, 0.060, 0.056)), ball((0, 0.500, -0.118), (0.070, 0.056, 0.040)), k=0.04)
    inside = loft([(0.535, 0.066, 0.070, -0.012), (0.566, 0.086, 0.084, -0.020), (0.580, 0.092, 0.088, -0.026)], 2.0, 0.004)
    # open in front, so the neck and the shirt show between the ends
    inside = both(inside, half((0, 0.55, 0.0), (0, 0.3, 1)), k=0.008)
    return fuse(roll, bag, k=0.030), inside


def build():
    trunk_, plain = trunk_of(0.308, 0.169, 0.137, chest=0.125), waistband(HEM, 0.162, 0.130, 0.042)
    band_, ribbed = knitted(plain, 26, upright, 0.298, 0.017)
    wrist, ribbed_too = knitted(cuff(0.110, 0.152, 0.063), 13, on_wrist, 0.131, 0.018)
    gap = free(lambda x, y, z: np.maximum((np.abs(x) - edge(y)) * F(0.99), -z), (-0.09, HEM - 0.05, 0), (0.09, 0.62, 0.2))
    coat, belt = cut(trunk_, gap, k=0.012), cut(band_, gap, k=0.010)
    under = both(loft([(HEM + 0.012, 0.150, 0.117), (0.40, 0.130, 0.104), (0.48, 0.100, 0.082), (0.556, 0.066, 0.064)], 2.5, 0.010), box((0, 0.42, 0.1), (0.15, 0.4, 0.2), 0.01))
    out = fuse(trunk_, plain, k=0.012)
    hood_, inside = open_hood(out)
    # a smooth fat zip along each edge (teeth this small only look torn), and its pull on one side
    high = np.linspace(HEM + 0.012, 0.522, 8)
    zip_ = pair(strand([(float(edge(y)) + 0.006, y, front(out, float(edge(y)) + 0.014, y, 0.001)[2]) for y in high], 0.0105, steps=60, tip=0.9))
    x, y = float(edge(0.452)) + 0.016, 0.452
    pull = strand([front(out, x, y, 0.012), front(out, x + 0.004, y - 0.020, 0.011), front(out, x + 0.007, y - 0.040, 0.008)], [0.006, 0.0095, 0.0110], 0.006, tip=0.8)
    pockets = pair(on_surface(trunk_, outline([(0.066, 0.034), (0.088, 0.034), (0.126, -0.006), (0.126, -0.030), (0.072, -0.030)], 0.006), (0, 0.352), 0.011))
    neck_ = collar(0.548, 0.060, 0.013, 12)
    return Item({"full": [
        Piece(coat, "primary", "cloth", 540, trunk_weights, name="trunk"), Piece(belt, "primary", "cloth", 440, trunk_weights, shade=ribbed),
        *sides(puffy_sleeve(0.124, 0.052, 0.084, 0.060), tris=270), *sides(wrist, tris=230, shade=ribbed_too),
        Piece(hood_, "primary", "cloth", 440, trunk_weights), Piece(inside, "primary", "cloth", 80, trunk_weights, shade=lambda x, y, z: np.ones(len(x))),
        Piece(fuse(under, neck_, k=0.008), "secondary", "cloth", 260, trunk_weights),
        Piece(zip_, "accent", "metal", 420, trunk_weights, voxel=0.003), Piece(pull, "accent", "metal", 80, trunk_weights, voxel=0.003), Piece(pockets, "primary", "cloth", 150, trunk_weights, voxel=0.0034),
    ]}, hides=LONG_HIDES, around=[everything], about={"push": 0.045})
