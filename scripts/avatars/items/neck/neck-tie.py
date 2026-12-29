"""A chunky necktie: a thick knot and a wide blade with a point, crossed by two slanted stripes."""
from kit.cloth import *


def chest(x, y):
    t = np.linspace(0.25, 0, 500, dtype=F)
    return float(t[np.flatnonzero(trunk(np.stack([np.full(500, x, F), np.full(500, y, F), t], 1)) < 0)[0]])


def build():
    top, low = 0.490, 0.335
    z_top, z_low = chest(0, top) + 0.004, chest(0, low + 0.03) + 0.006
    # the blade leans with the chest
    lean = (z_low - z_top) / (top - low)
    flat = outline([(-0.011, 0.0), (0.011, 0.0), (0.031, -0.110), (0.0, -0.142), (-0.031, -0.110)], 0.008)
    blade = move(plate(flat, 0.022, 0.009), (0, top, z_top))
    blade = bent(blade, lambda x, y, z: (x, y, z - lean * (top - y)), 0.04)
    knot = move(plate(outline([(-0.018, 0.014), (0.018, 0.014), (0.010, -0.014), (-0.010, -0.014)], 0.008), 0.034, 0.010), (0, top + 0.004, z_top + 0.006))
    stripes = []
    for y in (0.436, 0.392):
        slant = move(box((0, 0, 0), (0.3, 0.022, 0.4), 0.004), (0, y, z_top), turn(z=28))
        stripes.append(cut(both(grow(blade, 0.0045), slant, k=0.003), grow(blade, -0.008)))
    return Item({"full": [
        Piece(blade, "primary", "cloth", 420, trunk_weights, voxel=0.003, name="blade"),
        Piece(knot, "primary", "cloth", 200, trunk_weights, voxel=0.003, name="knot"),
        *[Piece(s, "secondary", "cloth", 160, trunk_weights, voxel=0.0028, name="stripe") for s in stripes],
    ]}, around=[everything])
