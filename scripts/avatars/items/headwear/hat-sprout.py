"""Two leaves that grow out of the head."""
from _shared import *


def leaf(long, wide):
    """Grows up along y from (0, 0), hollow to the front."""
    line = smooth_line([(0, 0), (wide * 0.72, long * 0.30), (wide, long * 0.60), (wide * 0.52, long * 0.90), (0, long * 1.02), (-wide * 0.52, long * 0.90), (-wide, long * 0.60), (-wide * 0.72, long * 0.30)], 36)
    flat = bent(plate(outline(line), 0.028, 0.013), lambda x, y, z: (x, y, z - 2.2 * x * x + 0.9 * (y - long * 0.4) ** 2), 0.03)
    return groove(flat, lambda x, y, z: x + 10 * (y > long * 0.80), 0.008, 0.008)


def build():
    stalk = strand([(0, 0.955, 0), (0.003, 1.02, 0.002), (0, 1.070, 0)], [0.024, 0.018, 0.018], steps=12)
    left = move(leaf(0.200, 0.076), (0.004, 1.062, 0), turn(z=-56, y=26))
    right = move(leaf(0.170, 0.066), (-0.004, 1.062, 0), turn(z=50, y=18))
    return Item({"full": [Piece(fuse(stalk, left, right, k=0.012), "primary", "vinyl", 900, head_only, voxel=0.003)]}, about={"fit": "top"})
