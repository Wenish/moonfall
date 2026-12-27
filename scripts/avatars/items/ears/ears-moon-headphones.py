from _shared import *


def build():
    # fatter than the plain ones all over, with a moon on each cup and a padded end where the band meets it
    cushions = pair(puck(0.092, -0.030, 0.036, 0.017))
    cups = pair(puck(0.080, 0.024, 0.068, 0.016))
    yoke = strand([EAR + v(0.048, 0.030, 0), EAR + v(0.046, 0.085, 0), on_head(90, 28, 0.042)], [0.036, 0.034, 0.036], [0.015, 0.018, 0.030], out=[(1, 0, 0)] * 3, steps=14)
    pad = strand([EAR + v(0.047, 0.098, 0), EAR + v(0.043, 0.138, 0)], [0.046, 0.046], [0.031, 0.034], out=[(1, 0, 0)] * 2, steps=8, tip=0.35)
    moon = move(plate(outline(crescent(0.050), 0.005), 0.026, 0.010), EAR + v(0.070, 0, 0), frame((0, 1, 0), (1, 0, 0)))
    moons = Piece(pair(moon), "accent", "vinyl", 260, head_only, voxel=0.0030, name="moons")
    full = fuse(cups, pair(yoke), headband(0.038, 0.031, start=28), k=0.008)
    return Item({"full": [Piece(full, "primary", "vinyl", 720, head_only, voxel=0.0040, name="band"), Piece(fuse(cushions, pair(pad)), "secondary", "cloth", 510, head_only, voxel=0.0040, name="cushions"), moons],
                 "hat": [Piece(cups, "primary", "vinyl", 600, head_only, voxel=0.0040, name="cups"), Piece(cushions, "secondary", "cloth", 400, head_only, voxel=0.0040, name="cushions"), moons]}, around=[], about={"band": True})
