"""A cat-ear beanie: a soft round knit with a ribbed turned-up edge and two pointed ears on top."""
from _shared import *

RIBS = 18
EAR_AT = (0.136, 0.110, 0.000)
EAR_TURN = turn(z=-20, x=-10)


def rib_line(x, y, z):
    a = np.arctan2(x, z) * RIBS / (2 * np.pi)
    return np.abs(a - np.round(a)) * 2 * np.pi / RIBS * np.hypot(x, z)


def ear_shape(wide, high, r=0.012):
    return outline(smooth_line([(-wide, 0.0), (-wide * 0.66, high * 0.50), (0.0, high), (wide * 0.66, high * 0.50), (wide, 0.0), (0.0, -0.03)], 36), r)


def build():
    crown = dome(0.262, 0.210, 0.246, 2.5, low=0.02)
    edge = loft([(-0.028, 0.276, 0.258, -0.004), (0.012, 0.286, 0.268, -0.004), (0.052, 0.278, 0.260, -0.004)], 2.5, 0.024)
    holds(fuse(crown, edge))
    ear = plate(ear_shape(0.100, 0.190), 0.080, 0.024)
    # the inside of the ear sits in a hollow on its front
    hollow = move(plate(ear_shape(0.062, 0.110, 0.008), 0.040, 0.010), (0, 0.056, 0.042))
    ear = cut(ear, hollow, k=0.006)
    inner = move(plate(ear_shape(0.064, 0.112, 0.008), 0.020, 0.008), (0, 0.056, 0.024))
    place = lambda f: pair(move(f, EAR_AT, EAR_TURN))
    knit = fuse(crown, place(ear), k=0.018)
    return closed(part(knit, "primary", 1100, voxel=0.0034, name="crown"),
                  part(groove(edge, rib_line, 0.004, 0.006), "primary", 760, line=lambda x, y, z: rib_line(x, y, z) * 0.8, voxel=0.0034, name="edge"),
                  part(place(inner), "secondary", 300, voxel=0.003, name="inner"))
