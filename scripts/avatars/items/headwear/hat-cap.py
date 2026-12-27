"""A plain cap, low and round, with its brim turned to one side and a fat button."""
from _shared import *

TURNED = -28


def build():
    crown = dome(0.268, 0.204, 0.254, 2.3)
    holds(crown)
    crown_, brim = cap_pieces(crown, visor(0.360, 0.205, drop=0.066, dip=0.0), TURNED)
    return closed(crown_, brim, part(ball((0, 0.202, -0.004), (0.032, 0.020, 0.032)), "accent", 120, voxel=0.003, name="button"))
