"""The plain one: a boxy shirt with a fat collar in its own color and a pocket on the chest."""
from kit.cloth import *


def build():
    pieces, trunk_ = shirt(hem=0.292, wide=0.160, chest=0.124)
    ring_ = collar(0.549, 0.069, 0.0175, 10)
    pouch = on_surface(trunk_, outline([(-0.022, -0.014), (0, -0.026), (0.022, -0.014), (0.022, 0.022), (-0.022, 0.022)], 0.005), (0.054, 0.430), 0.0075)
    return Item({"full": [
        *pieces, Piece(ring_, "secondary", "cloth", 360, trunk_weights),
        Piece(pouch, "primary", "cloth", 150, trunk_weights, voxel=0.003, shade=seam(lambda x, y, z: y - 0.441, wide=0.003)),
    ]}, hides=TOP_HIDES, around=[everything])
