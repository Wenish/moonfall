"""Golden reference A: the measure for every hoodie."""
from kit.cloth import *


def build():
    h = hoodie()
    moon = on_surface(h["main"], outline(crescent(0.034)), (0.0, 0.434), 0.0062, turned=18)
    crease = seam(lambda x, y, z: x + (y > 0.51) * 9 + (z < 0) * 9)
    return Item({"full": [
        Piece(h["main"], "primary", "cloth", 1150, name="main"), Piece(h["waist"], "primary", "cloth", 420), Piece(h["cuffs"], "primary", "cloth", 300),
        Piece(h["hood"], "primary", "cloth", 760), Piece(h["inside"], "secondary", "cloth", 160), Piece(h["pocket"], "primary", "cloth", 220),
        Piece(h["strings"], "accent", "rubber", 160, voxel=0.003), Piece(moon, "detail", "rubber", 260, voxel=0.0024),
    ]}, hides=LONG_HIDES, around=[everything], about={"push": 0.045})
