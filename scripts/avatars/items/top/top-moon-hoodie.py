"""Golden reference A: the measure for every hoodie."""
from kit.cloth import *


def build():
    trunk_ = trunk_of(0.318, 0.164, 0.132)
    front = pocket(trunk_, 0.351)
    moon = on_surface(trunk_, outline(crescent(0.037)), (0.002, 0.434), 0.0075, turned=18)
    hood_, inside = hood()
    return Item({"full": [
        Piece(trunk_, "primary", "cloth", 700, trunk_weights, name="trunk"), Piece(waistband(), "primary", "cloth", 380, trunk_weights),
        *sides(puffy_sleeve(), tris=300), *sides(cuff(), tris=170),
        Piece(hood_, "primary", "cloth", 700, trunk_weights), Piece(inside, "secondary", "cloth", 140, trunk_weights), Piece(front, "primary", "cloth", 260, trunk_weights, voxel=0.0034),
        Piece(drawstrings(trunk_), "accent", "rubber", 180, trunk_weights, voxel=0.003), Piece(moon, "detail", "rubber", 260, trunk_weights, voxel=0.0024),
    ]}, hides=LONG_HIDES, around=[everything], about={"push": 0.045})
