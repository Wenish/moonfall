"""Golden reference B: the measure for T-shirts."""
from kit.cloth import *


def build():
    pieces, trunk_ = shirt()
    return Item({"full": [*pieces, Piece(band(trunk_, 0.392, 0.446), "secondary", "cloth", 640, trunk_weights), Piece(collar(), "primary", "cloth", 240, trunk_weights)]}, hides=TOP_HIDES, around=[everything])
