"""A cap with the game's moon large on a high front."""
from _shared import *


def build():
    crown = dome(0.266, 0.236, 0.250, 2.6)
    holds(crown)
    crown_, brim = cap_pieces(crown, visor(0.368))
    moon = on_surface(crown, outline(crescent(0.060), 0.004), (0.008, 0.106), 0.009)
    return closed(crown_, brim, part(moon, "accent", 260, voxel=0.0026, name="moon"),
                  part(ball((0, 0.234, -0.004), (0.026, 0.014, 0.026)), "primary", 60, voxel=0.003, name="button"))
