"""A fat terry band from sports, with a stripe around its middle."""
from kit.cloth import *


def build():
    fore = all_on("foreL")
    band_ = tube_on_arm([(0.117, 0.050), (0.126, 0.056), (0.146, 0.058), (0.166, 0.057), (0.175, 0.052)], 1.0, 0.012)
    stripe = tube_on_arm([(0.136, 0.0600), (0.146, 0.0625), (0.156, 0.0600)], 1.0, 0.005)
    return Item({"full": [Piece(band_, "primary", "cloth", 330, fore), Piece(stripe, "secondary", "cloth", 260, fore, voxel=0.0034)]}, around=[arm, hand])
