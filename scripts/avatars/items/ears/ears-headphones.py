from _shared import *


def build():
    # the cushions go deep, into any hair
    soft = Piece(pair(puck(0.080, -0.030, 0.032, 0.015)), "secondary", "cloth", 420, head_only, voxel=0.0038, name="cushions")
    cups = pair(fuse(puck(0.068, 0.020, 0.062, 0.014), puck(0.040, 0.050, 0.071, 0.006), k=0.004))
    yoke = strand([EAR + v(0.046, 0.030, 0), EAR + v(0.042, 0.080, 0), on_head(90, 26, 0.036)], [0.028, 0.026, 0.030], [0.014, 0.016, 0.024], out=[(1, 0, 0)] * 3, steps=14)
    full = fuse(cups, pair(yoke), headband(0.031, 0.024, start=26), k=0.008)
    return Item({"full": [Piece(full, "primary", "vinyl", 1000, head_only, voxel=0.0038, name="band"), soft],
                 "hat": [Piece(cups, "primary", "vinyl", 700, head_only, voxel=0.0038, name="cups"), soft]}, around=[], about={"band": True})
