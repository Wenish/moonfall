"""The backpack of the reference: a tall bag with a large flap, a golden moon on it, and two straps that hold it shut."""
from _shared import *


def build():
    bag = loft([(0.292, 0.100, 0.062, BAG_Z), (0.330, 0.110, 0.071, BAG_Z - 0.002), (0.440, 0.102, 0.068, BAG_Z), (0.522, 0.086, 0.055, BAG_Z + 0.002)], 3.4, 0.030)
    lid = flap(bag, 0.402, 0.014, 0.236, 0.036)
    moon = on_bag(lid, outline(crescent(0.036)), (0, 0.466), 0.009, turned=18)
    ties = [on_bag(lid_and(bag, lid), square(0.032, 0.090, 0.010), (x, 0.388), 0.009) for x in (-0.055, 0.055)]
    buckles = [on_bag(lid_and(bag, lid), square(0.046, 0.030, 0.009), (x, 0.366), 0.016) for x in (-0.055, 0.055)]
    return Item({"full": [
        Piece(bag, "primary", "cloth", 420, BACK), Piece(lid, "secondary", "cloth", 420, BACK), Piece(handle(0.524), "secondary", "cloth", 150, BACK, voxel=0.0034),
        Piece(moon, "accent", "vinyl", 220, BACK, voxel=0.0026), Piece(fuse(*ties), "secondary", "cloth", 170, BACK, voxel=0.0032), Piece(fuse(*buckles), "gold", "metal", 170, BACK, voxel=0.0028),
        *straps("secondary"),
    ]}, around=[trunk], about={"push": 0.065})


def lid_and(bag, lid):
    return fuse(bag, lid, k=0.012)
