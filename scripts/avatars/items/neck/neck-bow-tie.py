"""A big soft bow with a thick knot, wide enough to be read from across the café."""
from kit.cloth import *


def build():
    y, z = 0.500, 0.084
    side = strand([(0.008, y, z), (0.036, y + 0.001, z), (0.070, y + 0.002, z - 0.008), (0.098, y + 0.002, z - 0.020)], [0.018, 0.029, 0.040, 0.045], [0.015, 0.022, 0.026, 0.022], out=np.tile((0.22, 0.0, 1.0), (4, 1)), steps=18, tip=0.45)
    folds = [lambda x, yy, zz, s=s: np.where(np.abs(x) < 0.066, yy - y - s * (np.abs(x) - 0.004) * 0.24, 0.05) for s in (1, -1)]
    for f in folds:
        side = groove(side, f, 0.004, 0.005)
    knot = pillow((0, y, z + 0.006), (0.023, 0.029, 0.025), 2.7)
    return Item({"full": [
        *sides(side, "primary", "cloth", 360, trunk_weights, voxel=0.0032, shade=seam(*folds, wide=0.006)), Piece(knot, "primary", "cloth", 160, trunk_weights, voxel=0.003),
    ]}, around=[everything], about={"flat": True})
