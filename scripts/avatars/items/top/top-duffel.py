"""A duffel coat: a long, straight box of wool with a lined hood, a shoulder yoke, patch pockets and three toggles."""
from kit.cloth import *


def on(field, x, y, out=0.0):
    """The point on the front of something at (x, y)."""
    z = np.linspace(0.25, 0, 600, dtype=F)
    inside = np.flatnonzero(field(np.stack([np.full(600, x, F), np.full(600, y, F), z], 1)) < 0)
    return (x, y, float(z[inside[0]]) + out)


def build():
    hem = 0.270
    whole = loft([(hem, 0.172, 0.140), (hem + 0.06, 0.169, 0.137), (0.40, 0.154, 0.126), (0.47, 0.136, 0.110), (0.510, 0.118, 0.095), (0.536, 0.090, 0.080), (0.556, 0.066, 0.064)], 3.1, 0.016)
    slit = lambda x, y, z: np.where(z > 0, np.abs(x + 0.022), 1)
    flap = lambda x, y, z: 0.006 * smooth(-0.025, -0.018, x) * smooth(0.060, 0.020, x) * smooth(0.480, 0.460, y) * (z > 0)
    trunk_ = rough(groove(groove(whole, slit, 0.004, 0.0045), hem_line(hem, 0.022)), flap, 0.006)
    # a yoke over the shoulders, front and back
    yoke = both(grow(whole, 0.009), free(lambda x, y, z: (0.484 - y - np.abs(x) * 0.12) * 0.97, v(-0.2, 0.4, -0.2), v(0.2, 0.6, 0.2)), k=0.006)
    # a heavy hood lying on the shoulders, closed in front
    line = np.array([(0.0, 0.522, 0.108), (0.056, 0.548, 0.096), (0.106, 0.578, 0.036), (0.106, 0.594, -0.044), (0.056, 0.600, -0.102), (0, 0.601, -0.116),
                     (-0.056, 0.600, -0.102), (-0.106, 0.594, -0.044), (-0.106, 0.578, 0.036), (-0.056, 0.548, 0.096)])
    roll = strand(line, np.array([0.026, 0.031, 0.035, 0.037, 0.038, 0.038, 0.038, 0.037, 0.035, 0.031]), out=(0, 0.50, 0), steps=44, closed=True)
    bag = fuse(pillow((0, 0.540, -0.120), (0.106, 0.064, 0.052), 2.8), pillow((0, 0.478, -0.132), (0.078, 0.050, 0.036), 2.6), k=0.04)
    hood_ = fuse(roll, bag, k=0.030)
    inside = loft([(0.535, 0.066, 0.070, -0.012), (0.570, 0.088, 0.088, -0.018), (0.590, 0.094, 0.092, -0.024)], 2.0, 0.004)
    # the lining shows along the inside of the hood's edge
    rim = strand(line * np.array([0.80, 1.0, 0.80]) + np.array([0, 0.020, 0]), 0.022, out=(0, 0.50, 0), steps=44, closed=True)
    inside = fuse(inside, rim, k=0.01)
    # toggles: a cord loop from one side over a bar on the other
    toggles, tabs = [], []
    for y in (0.446, 0.382, 0.318):
        tabs += [on_surface(whole, square(0.030, 0.026, 0.007), (-0.052, y), 0.010), on_surface(whole, square(0.030, 0.026, 0.007), (0.046, y), 0.014)]
        loop = strand([on(whole, -0.050, y + 0.007, 0.012), on(whole, -0.012, y + 0.009, 0.014), on(whole, 0.026, y, 0.016), on(whole, -0.012, y - 0.009, 0.014), on(whole, -0.050, y - 0.007, 0.012)], 0.0075, steps=24, tip=0.9)
        bar = rod(on(whole, 0.022, y + 0.018, 0.022), on(whole, 0.022, y - 0.018, 0.022), 0.0115)
        toggles += [loop, bar]
    pockets = pair(on_surface(whole, square(0.056, 0.064, 0.010), (0.112, 0.340), 0.010))
    flaps = pair(on_surface(whole, square(0.062, 0.022, 0.007), (0.112, 0.366), 0.015))
    sleeve_ = tube_on_arm([(-0.020, 0.054), (0.030, 0.068), (0.090, 0.076), (0.122, 0.072)], 0.98, 0.013)
    cuff_ = cuff(0.110, 0.152, 0.074)
    return Item({"full": [
        Piece(trunk_, "primary", "cloth", 620, trunk_weights, shade=seam(slit, hem_line(hem, 0.022)), name="trunk"),
        Piece(yoke, "primary", "cloth", 300, trunk_weights),
        Piece(hood_, "primary", "cloth", 540, trunk_weights), Piece(inside, "secondary", "cloth", 220, trunk_weights),
        Piece(fuse(*tabs), "primary", "cloth", 220, trunk_weights, voxel=0.003),
        Piece(fuse(*toggles), "accent", "rubber", 560, trunk_weights, voxel=0.0026),
        Piece(pockets, "primary", "cloth", 180, trunk_weights, voxel=0.0032), Piece(flaps, "primary", "cloth", 140, trunk_weights, voxel=0.003),
        *sides(sleeve_, tris=260), *sides(cuff_, tris=150),
    ]}, hides=LONG_HIDES, around=[everything], about={"push": 0.045})
