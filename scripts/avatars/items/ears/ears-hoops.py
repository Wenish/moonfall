from _shared import *


def build():
    lobe = on_head(90, -20, 0.002)
    hoop = move(ring((0, 0, 0), 0.029, 0.0076), lobe + v(0.013, -0.032, 0.004), frame((0.65, 0, 0.75), (0, 1, 0)))
    return Item({"full": [Piece(pair(fuse(hoop, ball(lobe + v(0.004, 0, 0), 0.0125), k=0.005)), "primary", "metal", 680, head_only, voxel=0.0026)]}, around=[])
