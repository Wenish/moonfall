"""Only the small base on the back: a round mount with a ring around it. The effect draws the planet that circles the guest."""
from _shared import *

BASE_AT = (0.0, 0.430, -0.094)


def build():
    x, y, z = BASE_AT
    # faces backwards
    by = frame((0, 0, -1), (0, 1, 0))
    pad = move(lathe([(0, -0.040), (0.050, -0.040), (0.056, -0.016), (0.048, 0.004), (0, 0.004)], 0.008), BASE_AT, by)
    halo = ring((x, y, z - 0.010), 0.056, 0.011, by)
    # two small wings that hold it on the back
    wing = move(pillow((0, 0, 0), (0.030, 0.018, 0.016), 2.6), (0.066, y, z + 0.012), turn(y=-14))
    dome = ball((x, y, z - 0.010), (0.040, 0.040, 0.030))
    knob = ball((x, y, z - 0.040), 0.012)
    return Item({"full": [
        Piece(fuse(pad, halo, k=0.004), "secondary", "vinyl", 500, BACK, voxel=0.0032, name="mount"),
        Piece(fuse(dome, pair(wing)), "primary", "vinyl", 420, BACK, voxel=0.003, name="dome"),
        Piece(knob, "secondary", "glow", 80, BACK, voxel=0.0026, name="light"),
    ]}, around=[trunk], about={"push": 0.03})
