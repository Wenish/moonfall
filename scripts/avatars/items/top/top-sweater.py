"""Like the cream one of the reference: a round, soft bell with a thick ribbed collar, cuffs and waistband."""
from kit.cloth import *


def knitted(field, count, around, middle, half, depth=0.0040):
    """Fat ribs pressed into a band, but not into its round edges: (the band, its shade). `around` gives (angle, height)."""
    def press(x, y, z):
        a, h = around(x, y, z)
        return (0.5 - 0.5 * np.cos(a * count)) * smooth(half, half * 0.45, np.abs(h - middle))
    return rough(field, lambda x, y, z: -depth * press(x, y, z), depth), press


def on_wrist(x, y, z):
    q = np.stack([np.abs(x), y, z], 1) - SHOULDER
    side = np.cross(ARM, (0, 0, 1)); side = (side / np.linalg.norm(side)).astype(F)
    return np.arctan2(q @ side, q @ np.cross(ARM, side).astype(F)), q @ ARM


upright = lambda x, y, z: (np.arctan2(x, z), y)


def build():
    trunk_ = loft([(0.304, 0.158, 0.126), (0.326, 0.168, 0.136), (0.360, 0.166, 0.134), (0.42, 0.146, 0.120), (0.475, 0.124, 0.102), (0.512, 0.106, 0.090), (0.536, 0.086, 0.080), (0.556, 0.068, 0.066)], 2.35, 0.016)
    ring_ = cut(loft([(-0.028, 0.085, 0.082), (0, 0.089, 0.086), (0.026, 0.084, 0.081)], 2.05, 0.015), loft([(-0.05, 0.056, 0.054), (0.05, 0.058, 0.056)], 2.0, 0.004), k=0.012)
    ring_, one = knitted(move(ring_, (0, 0.553, 0.002), turn(x=9)), 18, lambda x, y, z: (np.arctan2(x, z), y + z * 0.158), 0.552, 0.024)
    band_, two = knitted(waistband(0.271, 0.160, 0.128, 0.048), 26, upright, 0.297, 0.019)
    wrist, three = knitted(cuff(0.108, 0.153, 0.066), 13, on_wrist, 0.131, 0.019)
    return Item({"full": [
        Piece(trunk_, "primary", "cloth", 560, trunk_weights, name="trunk"), Piece(band_, "secondary", "cloth", 860, trunk_weights, shade=two),
        *sides(puffy_sleeve(0.122, 0.054, 0.086, 0.062), tris=290), *sides(wrist, "secondary", tris=340, shade=three),
        Piece(ring_, "secondary", "cloth", 700, trunk_weights, shade=one, voxel=0.0036),
    ]}, hides=LONG_HIDES, around=[everything])
