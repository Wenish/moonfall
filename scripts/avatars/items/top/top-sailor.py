"""A sailor sweater: a broad square collar behind that comes to a V in front, a knotted scarf, and striped cuffs."""
from kit.cloth import *


def on(field, x, y, out=0.0):
    """The point on the front of something at (x, y)."""
    z = np.linspace(0.25, 0, 600, dtype=F)
    inside = np.flatnonzero(field(np.stack([np.full(600, x, F), np.full(600, y, F), z], 1)) < 0)
    return (x, y, float(z[inside[0]]) + out)


def ring_on_arm(what, start, end, raised=0.004):
    return both(grow(what, raised), tube_on_arm([(start, 0.10), (end, 0.10)], 1.0, 0.002), k=0.003)


def build():
    whole = loft([(0.308, 0.158, 0.128), (0.330, 0.170, 0.138), (0.370, 0.166, 0.134), (0.42, 0.148, 0.120), (0.475, 0.126, 0.102), (0.512, 0.108, 0.090), (0.536, 0.088, 0.080), (0.556, 0.068, 0.066)], 2.4, 0.016)
    band_ = waistband(0.274, 0.158, 0.127, 0.044)
    # the collar: a square flap on the back, over the shoulders, and two sides that meet in a V in front
    back = on_surface(whole, outline([(-0.100, 0.424), (0.100, 0.424), (0.100, 0.520), (0.070, 0.580), (-0.070, 0.580), (-0.100, 0.520)], 0.008), (0, 0), 0.013, deep=0.008, back=True)
    front = pair(on_surface(whole, outline([(0.0, 0.418), (0.028, 0.418), (0.104, 0.500), (0.100, 0.540), (0.064, 0.580), (0.046, 0.530), (0.0, 0.466)], 0.007), (0, 0), 0.013, deep=0.008))
    over_ = both(grow(whole, 0.013), free(lambda x, y, z: np.maximum(0.506 - y, np.abs(x) - 0.108), v(-0.2, 0.45, -0.2), v(0.2, 0.6, 0.2)), k=0.006)
    over_ = cut(over_, free(lambda x, y, z: np.maximum(np.abs(x) - (y - 0.466) * 0.70, -z), v(-0.2, 0.45, 0), v(0.2, 0.65, 0.2)), k=0.006)
    collar_ = fuse(back, front, over_, k=0.010)
    stripe = on_surface(whole, outline([(-0.086, 0.446), (0.086, 0.446), (0.086, 0.504), (0.072, 0.504), (0.072, 0.460), (-0.072, 0.460), (-0.072, 0.504), (-0.086, 0.504)], 0.002), (0, 0), 0.019, deep=0.0, back=True)
    # the scarf: knotted at the point of the V, two ends hanging down
    knot = pillow(on(whole, 0, 0.440, 0.020), (0.022, 0.017, 0.016), 2.6)
    tail = lambda s: strand([on(whole, s * 0.006, 0.436, 0.016), on(whole, s * 0.022, 0.402, 0.012), on(whole, s * 0.036, 0.364, 0.010)], [0.011, 0.017, 0.020], 0.008, out=[(0, 0, 1)] * 3, steps=16, tip=0.7)
    scarf = fuse(knot, tail(1), tail(-1), k=0.006)
    sleeve_ = puffy_sleeve(0.120, 0.054, 0.086, 0.062)
    cuff_ = cuff(0.106, 0.152, 0.065)
    return Item({"full": [
        Piece(whole, "primary", "cloth", 620, trunk_weights, name="trunk"),
        Piece(band_, "secondary", "cloth", 320, trunk_weights),
        Piece(band(band_, 0.290, 0.302, 0.004), "primary", "cloth", 260, trunk_weights, voxel=0.003),
        Piece(collar_, "secondary", "cloth", 900, trunk_weights, voxel=0.0032),
        Piece(stripe, "primary", "cloth", 200, trunk_weights, voxel=0.0026),
        Piece(scarf, "accent", "cloth", 360, trunk_weights, voxel=0.0026),
        *sides(sleeve_, tris=260), *sides(cuff_, "secondary", tris=140),
        *sides(ring_on_arm(cuff_, 0.124, 0.136), "primary", tris=100, voxel=0.003),
    ]}, hides=LONG_HIDES, around=[everything], about={"push": 0.030})
