"""Two toy rockets side by side with fins. The flames below the nozzles are left to the effect."""
from _shared import *

NOZZLE_X, NOZZLE_Y, NOZZLE_Z = 0.068, 0.300, BAG_Z + 0.008


def build():
    x, z = NOZZLE_X, NOZZLE_Z
    rocket = move(lathe([(0, 0.352), (0.034, 0.352), (0.040, 0.385), (0.040, 0.460), (0.030, 0.500), (0.014, 0.532), (0, 0.546)], 0.008), (x, 0, z))
    nose = both(grow(rocket, 0.005), above(0.508), k=0.004)
    fin = move(plate(outline([(0.0, 0.090), (0.0, -0.016), (0.064, -0.050), (0.060, -0.010)], 0.008), 0.024, 0.009), (x + 0.030, 0.400, z - 0.006), turn(y=12))
    bridge_ = pillow((0, 0.425, z + 0.026), (0.058, 0.066, 0.062), 3.2)
    nozzle = move(lathe([(0, 0.356), (0.022, 0.356), (0.034, NOZZLE_Y + 0.006), (0.032, NOZZLE_Y + 0.005), (0, NOZZLE_Y + 0.012)], 0.005), (x, 0, z))
    glow_ = move(cut(lathe([(0, 0.372), (0.046, 0.372), (0.046, 0.394), (0, 0.394)], 0.004), rod((0, 0.3, 0), (0, 0.5, 0), 0.028)), (x, 0, z))
    window = ball((x, 0.450, z - 0.046), (0.016, 0.016, 0.010))
    return Item({"full": [
        Piece(bridge_, "secondary", "vinyl", 200, BACK, name="bridge"),
        *sides(rocket, "secondary", "vinyl", 300, BACK, voxel=0.0036, name="rocket"),
        *sides(fuse(nose, fin), "accent", "vinyl", 220, BACK, voxel=0.0034, name="fin"),
        *sides(nozzle, "accent", "metal", 130, BACK, voxel=0.0032, name="nozzle"),
        *sides(fuse(glow_, window), "primary", "glow", 140, BACK, voxel=0.003, name="glow"),
        *straps("accent", 190, wide=0.020, thick=0.013),
    ]}, around=[trunk], about={"push": 0.065})
