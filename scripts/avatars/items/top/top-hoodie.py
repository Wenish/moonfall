"""The everyday hoodie: longer and fuller than the moon hoodie, with a big hood, ribbed bands and long cords with knots."""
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
    trunk_ = trunk_of(0.308, 0.169, 0.136, chest=0.126)
    hood_, inside = hood(1.10)
    cords = drawstrings(trunk_, 0.034, 0.512, 0.082, 0.0092)
    ends = [on_surface(trunk_, outline([(0, -0.006), (0, 0.006)], 0.0105), (s * 0.036, 0.428), 0.017) for s in (1, -1)]
    band_, ribbed = knitted(waistband(0.274, 0.160, 0.128, 0.044), 26, upright, 0.297, 0.017)
    wrist, ribbed_too = knitted(cuff(0.110, 0.152, 0.063), 13, on_wrist, 0.131, 0.018)
    # one pouch with two slanted openings for the hands
    flat = outline([(-0.052, 0.036), (0.052, 0.036), (0.092, -0.020), (0.092, -0.034), (-0.092, -0.034), (-0.092, -0.020)], 0.008)
    pouch = on_surface(trunk_, flat, (0, 0.354), 0.013)
    slant = lambda x, y, z: ((np.abs(x) - 0.052) * 0.056 + (y - 0.390) * 0.040) / 0.0688 + 0.013
    pouch = groove(pouch, slant, 0.0035, 0.004)
    return Item({"full": [
        Piece(trunk_, "primary", "cloth", 560, trunk_weights, name="trunk"), Piece(band_, "primary", "cloth", 700, trunk_weights, shade=ribbed),
        *sides(puffy_sleeve(0.124, 0.052, 0.085, 0.060), tris=280), *sides(wrist, tris=260, shade=ribbed_too),
        Piece(hood_, "primary", "cloth", 560, trunk_weights), Piece(inside, "secondary", "cloth", 120, trunk_weights),
        Piece(pouch, "primary", "cloth", 260, trunk_weights, voxel=0.0034, shade=seam(slant)), Piece(fuse(cords, *ends, k=0.004), "accent", "rubber", 240, trunk_weights, voxel=0.003),
    ]}, hides=LONG_HIDES, around=[everything], about={"push": 0.048})
