"""A shirt with rolled up sleeves and a large moon among stars."""
from kit.cloth import *


def build():
    pieces, trunk_ = shirt(hem=0.290, wide=0.161, chest=0.122, end=0.092)
    roll = cut(tube_on_arm([(0.060, 0.080), (0.080, 0.086), (0.100, 0.083)], 0.98, 0.013), tube_on_arm([(0.086, 0.062), (0.13, 0.065)], 0.98, 0.006), k=0.006)
    sky = [on_surface(trunk_, outline(crescent(0.056)), (-0.012, 0.424), 0.0085, turned=20)]
    sky += [on_surface(trunk_, outline(star(r, r * 0.52), r * 0.12), at, 0.0085, turned=t) for r, at, t in ((0.0215, (0.026, 0.428), 10), (0.0135, (0.066, 0.470), -12), (0.0135, (0.074, 0.372), 14))]
    return Item({"full": [
        *pieces, *sides(roll, tris=300), Piece(collar(0.549, 0.066, 0.014), "primary", "cloth", 240, trunk_weights), Piece(fuse(*sky), "secondary", "rubber", 760, trunk_weights, voxel=0.0026),
    ]}, hides=TOP_HIDES, around=[everything])
