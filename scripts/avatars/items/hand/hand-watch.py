"""A chunky watch: a thick rounded case with a bright screen, on a wide strap."""
from kit.cloth import *


def build():
    fore = all_on("foreL")
    strap = tube_on_arm([(0.123, 0.047), (0.131, 0.051), (0.146, 0.052), (0.161, 0.051), (0.169, 0.047)], 1.0, 0.009)
    # it looks up and out, a little to the front: where people see it
    out = np.cross(ARM, (0, 0, 1)); out = -out / np.linalg.norm(out)
    if out[0] < 0:
        out = -out
    front = np.cross(ARM, out); front = front if front[2] > 0 else -front
    look = out * 0.86 + front * 0.50; look /= np.linalg.norm(look)
    by, at = frame(-ARM, look), lambda r: on_arm(0.146) + (look * r).astype(F)
    case = move(plate(square(0.070, 0.072, 0.020), 0.034, 0.012), at(0.053), by)
    screen = move(plate(square(0.052, 0.054, 0.013), 0.012, 0.004), at(0.0670), by)
    hands = move(fuse(rod((0, -0.002, 0), (0, 0.015, 0), 0.0036), rod((0, -0.002, 0), (0.011, -0.002, 0), 0.0036)), at(0.0735), by)
    return Item({"full": [
        Piece(strap, "primary", "rubber", 200, fore), Piece(case, "silver", "metal", 170, fore, voxel=0.003), Piece(screen, "cyan", "glass", 100, fore, voxel=0.003), Piece(hands, "ink", "vinyl", 70, fore, voxel=0.0022),
    ]}, around=[arm, hand])
