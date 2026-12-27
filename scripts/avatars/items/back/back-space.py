"""A jetpack from a toy astronaut: a hard white pack between two tanks with nozzles."""
from _shared import *


def build():
    pack_ = loft([(0.318, 0.072, 0.062, BAG_Z), (0.350, 0.078, 0.067, BAG_Z), (0.480, 0.074, 0.065, BAG_Z), (0.520, 0.064, 0.056, BAG_Z)], 4.0, 0.024)
    line = lambda x, y, z: y - 0.452
    x, z = 0.100, BAG_Z - 0.016
    tank = move(fuse(rod((0, 0.362, 0), (0, 0.506, 0), 0.043), ball((0, 0.552, 0), 0.016), k=0.012), (x, 0, z))
    nozzle = move(lathe([(0, 0.330), (0.022, 0.330), (0.036, 0.288), (0.034, 0.284), (0, 0.292)], 0.005), (x, 0, z))
    stripe = move(cut(ring_band(0.047, 0.470, 0.496), rod((0, 0.3, 0), (0, 0.6, 0), 0.030)), (x, 0, z))
    low = move(cut(ring_band(0.047, 0.352, 0.366), rod((0, 0.3, 0), (0, 0.6, 0), 0.030)), (x, 0, z))
    panel = on_bag(pack_, square(0.094, 0.062, 0.014), (0, 0.388), 0.010)
    light_ = ball((0, 0.480, behind(pack_, 0, 0.480)), (0.017, 0.017, 0.012))
    return Item({"full": [
        Piece(groove(pack_, line), "primary", "vinyl", 380, BACK, shade=seam(line)), Piece(handle(0.518, wide=0.030), "secondary", "rubber", 130, BACK, voxel=0.0034),
        *sides(tank, "secondary", "vinyl", 230, BACK), *sides(nozzle, "dark", "metal", 110, BACK, voxel=0.0034), *sides(fuse(stripe, low), "accent", "vinyl", 220, BACK, voxel=0.0034),
        Piece(panel, "accent", "vinyl", 130, BACK, voxel=0.0034), Piece(light_, "cyan", "glow", 70, BACK, voxel=0.003),
        *straps("primary"),
    ]}, around=[trunk], about={"push": 0.065})


def ring_band(r, low, high):
    return lathe([(0, low), (r, low), (r, high), (0, high)], 0.004)
