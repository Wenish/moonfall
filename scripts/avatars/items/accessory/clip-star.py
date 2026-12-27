"""Clips are made as if they lay on the bare head at `CLIP`. The game moves them out onto the hair."""
from kit.hair import *


def build():
    at = on_head(*CLIP, 0.006)
    out = at - HEAD
    shape = move(plate(outline(star(0.050, 0.027), 0.006), 0.022, 0.010), at, frame(np.array([-0.16, 1, 0.1]), out))
    return Item({"full": [Piece(shape, "primary", "vinyl", 260, head_only, voxel=0.003)]}, around=[])
