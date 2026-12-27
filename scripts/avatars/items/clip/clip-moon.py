from kit.hair import *


def build():
    at = on_head(*CLIP, 0.006)
    out = at - HEAD
    shape = move(plate(outline(crescent(0.048), 0.0065), 0.026, 0.012), at, frame(np.array([-0.24, 1, 0.1]), out))
    return Item({"full": [Piece(shape, "primary", "vinyl", 300, head_only, voxel=0.0028)]}, around=[])
