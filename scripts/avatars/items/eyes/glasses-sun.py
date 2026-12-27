from _shared import *


def build():
    # large, flat above and round below. High enough that no eye looks over them from above
    shape, z = smooth_line([(-0.062, 0.050), (0, 0.057), (0.070, 0.055), (0.068, 0.006), (0.038, -0.046), (-0.022, -0.048), (-0.058, -0.006)], 44), 0.2130
    lens = place(plate(outline(shape), 0.009, 0.004), z=z)
    rims = place(rim(shape, 0.0084), z=z)
    whole = fuse(pair(fuse(rims, temple((X + 0.066, ARM_Y + 0.012, z - 0.008), 0.0080), k=0.006)), bridge(X - 0.060, Y + 0.034, 0.0086, z), k=0.006)
    return glasses(whole, 700, "vinyl", Piece(pair(lens), "glass", "glass", 180, head_only, voxel=0.003, name="lens"))
