"""A soft ribbon bow: two puffed loops, a knot, and two short tails below."""
from kit.cloth import groove
from kit.hair import *


def build():
    at = on_head(*CLIP, 0.006)
    by = frame(np.array([-0.16, 1, 0.1]), at - HEAD)
    front = np.tile((0.0, 0.0, 1.0), (3, 1))
    loop = strand([(0.006, 0.006, 0), (0.026, 0.012, 0.002), (0.044, 0.014, 0)], [0.011, 0.023, 0.026], [0.010, 0.014, 0.013], out=front, steps=12, tip=0.5)
    tail = strand([(0.006, 0.0, -0.003), (0.016, -0.020, -0.003), (0.024, -0.038, -0.003)], [0.008, 0.011, 0.013], [0.007, 0.008, 0.008], out=front, steps=10, tip=0.4)
    fold = lambda x, y, z: y - 0.006 - (np.abs(x) - 0.006) * 0.22 + np.where(np.abs(x) > 0.040, 0.05, 0) + np.where(np.abs(x) < 0.012, 0.05, 0)
    knot = pillow((0, 0.006, 0.004), (0.012, 0.015, 0.015), 2.8)
    shape = fuse(groove(pair(loop), fold, 0.0035, 0.004), pair(tail), knot, k=0.004)
    return Item({"full": [Piece(move(shape, at, by), "primary", "cloth", 480, head_only, voxel=0.0026)]}, around=[])
