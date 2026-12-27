"""Golden reference B: the measure for T-shirts."""
from kit.cloth import *


def build():
    main = shirt(hem=0.292, wide=0.140, deep=0.112, chest=0.120, sleeve_end=0.098, sleeve_r=0.070, sleeve_from=0.048)
    stripe = both(band(main, 0.402, 0.448, 0.0035), box((0, 0.42, 0), (0.292, 0.2, 0.4), 0.004))
    return Item({"full": [
        Piece(main, "primary", "cloth", 1300, name="main"), Piece(stripe, "secondary", "cloth", 420), Piece(collar(), "primary", "cloth", 220),
    ]}, hides=TOP_HIDES, around=[everything])
