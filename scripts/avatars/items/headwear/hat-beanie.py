"""A knitted beanie: broad ribs that run together on top, and a fat turned-up edge."""
from _shared import *

RIBS = 24


def rib_line(x, y, z):
    """0 between two ribs."""
    a = np.arctan2(x, z) * RIBS / (2 * np.pi)
    r = np.hypot(x, z)
    return np.abs(a - np.round(a)) * 2 * np.pi / RIBS * r + 0.03 * smooth(0.06, 0.02, r)


def build():
    crown = dome(0.258, 0.246, 0.242, 2.3, low=0.02)
    edge = loft([(-0.030, 0.276, 0.258, -0.004), (0.014, 0.286, 0.268, -0.004), (0.058, 0.277, 0.259, -0.004)], 2.5, 0.026)
    holds(fuse(crown, edge))
    return closed(part(groove(crown, rib_line, 0.0085, 0.010), "primary", 1050, line=lambda x, y, z: rib_line(x, y, z) * 0.7, voxel=0.0034, name="crown"),
                  part(groove(edge, rib_line, 0.0085, 0.010), "primary", 1150, line=lambda x, y, z: rib_line(x, y, z) * 0.7, voxel=0.0034, name="edge"))
