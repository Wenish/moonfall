from _shared import *


def build():
    lobe = on_head(90, -20, 0.002)
    hung = move(plate(outline(star(0.037, 0.0195), 0.006), 0.021, 0.009), lobe + v(0.014, -0.048, 0.004), frame((0, 1, 0), (0.65, 0, 0.75)))
    link = rod(lobe + v(0.006, 0, 0), lobe + v(0.013, -0.020, 0.004), 0.0068)
    return Item({"full": [Piece(pair(fuse(hung, ball(lobe + v(0.004, 0, 0), 0.0125), link, k=0.005)), "primary", "metal", 680, head_only, voxel=0.0026)]}, around=[])
