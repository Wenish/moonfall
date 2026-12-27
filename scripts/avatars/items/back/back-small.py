"""A little round daypack: a dome like an egg, one fat pocket, and a zip that runs around it."""
from _shared import *


def build():
    bag = fuse(pillow((0, 0.385, BAG_Z + 0.002), (0.100, 0.090, 0.068), 2.7), pillow((0, 0.430, BAG_Z + 0.003), (0.092, 0.084, 0.063), 2.4), k=0.03)
    zip_ = lambda x, y, z: z - (BAG_Z - 0.026)
    bag_ = groove(bag, zip_, 0.005, 0.005)
    pouch = pillow((0, 0.362, BAG_Z - 0.063), (0.070, 0.050, 0.034), 3.0)
    lid = both(grow(pouch, 0.009), box((0, 0.42, BAG_Z - 0.066), (0.3, 0.080, 0.2), 0.01), k=0.012)
    button = ball((0, 0.386, behind(lid, 0, 0.386)), (0.020, 0.020, 0.012))
    return Item({"full": [
        Piece(bag_, "primary", "cloth", 520, BACK, shade=seam(zip_, wide=0.005)), Piece(pouch, "secondary", "cloth", 240, BACK), Piece(lid, "secondary", "cloth", 260, BACK, voxel=0.0036),
        Piece(button, "accent", "rubber", 120, BACK, voxel=0.0028), Piece(handle(0.508), "primary", "cloth", 150, BACK, voxel=0.0034),
        *straps("primary"), *sides(slider(), "accent", "rubber", 90, trunk_weights, voxel=0.003),
    ]}, around=[trunk], about={"push": 0.065})
