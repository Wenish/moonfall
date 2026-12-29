"""A raincoat: a wide bell of rubber with a pointed hood, a storm flap with snaps, and its lining turned out at the sleeves."""
from kit.cloth import *


def disc(r, steps=20):
    return outline([(r * np.cos(t), r * np.sin(t)) for t in np.linspace(0, 2 * np.pi, steps, endpoint=False)])


def build():
    hem = 0.272
    whole = loft([(hem, 0.192, 0.154), (hem + 0.03, 0.184, 0.148), (0.38, 0.156, 0.128), (0.44, 0.134, 0.110), (0.49, 0.120, 0.096), (0.525, 0.098, 0.082), (0.556, 0.066, 0.064)], 2.3, 0.014)
    trunk_ = groove(whole, hem_line(hem, 0.024), 0.004, 0.005)
    # the storm flap down the front
    flap = on_surface(whole, outline([(-0.016, hem + 0.012), (0.022, hem + 0.012), (0.020, 0.530), (-0.014, 0.530)], 0.006), (0, 0), 0.010)
    snaps = fuse(*[on_surface(whole, disc(0.011), (0.003, y), 0.017, deep=0.0) for y in (0.480, 0.420, 0.360, 0.305)])
    # a hood with a point behind
    line = np.array([(0.0, 0.528, 0.100), (0.054, 0.550, 0.088), (0.098, 0.576, 0.032), (0.098, 0.592, -0.044), (0.054, 0.598, -0.098), (0, 0.600, -0.110),
                     (-0.054, 0.598, -0.098), (-0.098, 0.592, -0.044), (-0.098, 0.576, 0.032), (-0.054, 0.550, 0.088)])
    roll = strand(line, np.array([0.024, 0.028, 0.031, 0.033, 0.034, 0.034, 0.034, 0.033, 0.031, 0.028]), out=(0, 0.50, 0), steps=44, closed=True)
    bag = fuse(ball((0, 0.548, -0.112), (0.100, 0.058, 0.052)), rod((0, 0.530, -0.130), (0, 0.440, -0.140), 0.060, 0.016), k=0.04)
    hood_ = fuse(roll, bag, k=0.030)
    inside = loft([(0.535, 0.062, 0.066, -0.012), (0.566, 0.080, 0.080, -0.020), (0.580, 0.086, 0.084, -0.026)], 2.0, 0.004)
    # pocket flaps
    flaps = pair(on_surface(whole, outline([(-0.026, 0.012), (0.026, 0.012), (0.026, -0.006), (0.0, -0.018), (-0.026, -0.006)], 0.005), (0.086, 0.340), 0.012, turned=-10))
    # wide sleeves, the lining folded out over their ends
    sleeve_ = tube_on_arm([(-0.020, 0.052), (0.030, 0.064), (0.090, 0.074), (0.124, 0.076)], 0.98, 0.012)
    cuff_ = tube_on_arm([(0.114, 0.078), (0.132, 0.081), (0.150, 0.076)], 1.0, 0.011)
    return Item({"full": [
        Piece(trunk_, "primary", "rubber", 760, trunk_weights, shade=seam(hem_line(hem, 0.024)), name="trunk"),
        Piece(flap, "primary", "rubber", 220, trunk_weights, voxel=0.0032),
        Piece(snaps, "accent", "vinyl", 300, trunk_weights, voxel=0.0024),
        Piece(hood_, "primary", "rubber", 560, trunk_weights), Piece(inside, "secondary", "cloth", 140, trunk_weights),
        Piece(flaps, "primary", "rubber", 200, trunk_weights, voxel=0.003),
        *sides(sleeve_, finish="rubber", tris=280), *sides(cuff_, "secondary", tris=180),
    ]}, hides=LONG_HIDES, around=[everything], about={"push": 0.045})
