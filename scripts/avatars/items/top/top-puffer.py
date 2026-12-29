"""A puffer jacket: stacked cushions of down, a dark yoke over the shoulders, a high padded collar and a zip."""
from kit.cloth import *


def cushion(low, high, wide, deep, narrow=0.0, bulge=0.014):
    """One padded ring of the jacket."""
    h = high - low
    return loft([(low, wide - 0.010, deep - 0.010), (low + h * 0.25, wide + bulge * 0.6, deep + bulge * 0.6), (low + h * 0.5, wide + bulge - narrow / 2, deep + bulge - narrow / 2),
                 (low + h * 0.75, wide + bulge * 0.6 - narrow, deep + bulge * 0.6 - narrow), (high, wide - 0.010 - narrow, deep - 0.010 - narrow)], 2.4, 0.012)


def build():
    core = loft([(0.280, 0.150, 0.124), (0.40, 0.138, 0.114), (0.475, 0.122, 0.100), (0.512, 0.108, 0.088), (0.536, 0.088, 0.078), (0.556, 0.066, 0.064)], 2.4, 0.014)
    rows = [cushion(0.272, 0.336, 0.164, 0.136, 0.004), cushion(0.330, 0.394, 0.158, 0.131, 0.008), cushion(0.388, 0.450, 0.148, 0.122, 0.012)]
    # the cushions are sewn flat down the middle, where the zip runs
    track = loft([(0.276, 0.150, 0.142), (0.36, 0.146, 0.138), (0.42, 0.136, 0.128), (0.47, 0.126, 0.116), (0.51, 0.110, 0.102), (0.54, 0.090, 0.090), (0.58, 0.080, 0.088)], 2.4, 0.010)
    strip = free(lambda x, y, z: np.maximum(np.abs(x) - 0.020, -z), (-0.02, 0.2, 0), (0.02, 0.7, 0.3))
    tool = cut(strip, track)
    flat = lambda f: cut(f, tool, k=0.012)
    body_ = flat(fuse(core, *rows, k=0.004))
    # the yoke: one broad cushion over the shoulders
    yoke = flat(loft([(0.444, 0.140, 0.116), (0.462, 0.150, 0.124), (0.490, 0.140, 0.114), (0.516, 0.122, 0.100), (0.540, 0.096, 0.086), (0.558, 0.068, 0.066)], 2.4, 0.014))
    collar_ = cut(loft([(0.526, 0.092, 0.090, 0.002), (0.548, 0.100, 0.098, 0.002), (0.576, 0.094, 0.092, 0.000), (0.594, 0.082, 0.080, -0.002)], 2.1, 0.018),
                  loft([(0.50, 0.054, 0.052), (0.62, 0.056, 0.054)], 2.0, 0.004), k=0.012)
    collar_ = flat(collar_)
    under = both(track, box((0, 0.42, 0.10), (0.030, 0.28, 0.16), 0.004))
    body_ = fuse(body_, both(under, below(0.45)))
    yoke = fuse(yoke, both(under, above(0.44)))
    zip_ = on_surface(track, square(0.020, 0.290, 0.005), (0, 0.428), 0.007, deep=0.008)
    pull = fuse(on_surface(track, square(0.028, 0.024, 0.006), (0, 0.548), 0.016), on_surface(track, square(0.017, 0.036, 0.006), (0, 0.520), 0.014), k=0.004)
    sleeve_ = tube_on_arm([(-0.020, 0.056), (0.014, 0.072), (0.036, 0.066), (0.058, 0.084), (0.080, 0.074), (0.102, 0.090), (0.122, 0.076), (0.130, 0.060)], 0.98, 0.012)
    cap_ = both(grow(sleeve_, 0.004), tube_on_arm([(-0.06, 0.12), (0.036, 0.12)], 1.0, 0.003), k=0.006)
    return Item({"full": [
        Piece(body_, "primary", "cloth", 900, trunk_weights, name="trunk"),
        Piece(yoke, "secondary", "cloth", 420, trunk_weights),
        Piece(collar_, "secondary", "cloth", 420, trunk_weights),
        Piece(fuse(zip_, pull), "accent", "metal", 340, trunk_weights, voxel=0.0028),
        *sides(sleeve_, tris=380), *sides(cap_, "secondary", tris=180),
        *sides(cuff(0.118, 0.152, 0.060), "secondary", tris=120),
    ]}, hides=LONG_HIDES, around=[everything], about={"push": 0.045})
