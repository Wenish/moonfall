from _shared import *


def build():
    r = 0.067
    rims = place(rim(oblong(r, r, 2), 0.0076))
    return glasses(fuse(pair(fuse(rims, temple((X + r - 0.003, ARM_Y, Z - 0.008)), k=0.006)), bridge(X - r + 0.002, Y + 0.008), k=0.006), 880, "metal")
