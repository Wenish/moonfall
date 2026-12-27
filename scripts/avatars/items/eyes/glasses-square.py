from _shared import *


def build():
    # wider outside, so the mouth stays free
    w, h, x, y = 0.062, 0.052, X + 0.005, Y + 0.004
    rims = place(rim(oblong(w, h, 5), 0.0094), x, y)
    return glasses(fuse(pair(fuse(rims, temple((x + w - 0.002, y + 0.030, Z - 0.008), 0.0080), k=0.006)), bridge(x - w + 0.002, y + 0.016, 0.0084), k=0.006), 880, "vinyl")
