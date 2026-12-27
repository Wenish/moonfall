"""A soft turtleneck: the thick collar, rolled over, is what it's about."""
from kit.cloth import *


def knit_cuff(start, end, r, count=11):
    """A cuff with broad ribs that end before its edge, so the edge stays round."""
    side = np.cross(ARM, (0, 0, 1)); side = (side / np.linalg.norm(side)).astype(F); other = np.cross(ARM, side).astype(F)

    def f(x, y, z):
        q = np.stack([x, y, z], 1) - SHOULDER * np.where(x[:, None] > 0, v(1, 1, 1), v(-1, 1, 1))
        return 0.0042 * np.cos(np.arctan2(q @ side, q @ other) * count) * smooth(end - 0.001, end - 0.014, q @ ARM)
    return rough(cuff(start, end, r), f, 0.0042), lambda x, y, z: smooth(0.2, -0.9, f(x, y, z) / 0.0042) * 0.75


def knit_band(hem, wide, deep, high, count=24):
    """The same at the hem."""
    fade = lambda x, y, z: smooth(hem + 0.001, hem + 0.014, y)
    return ribs(waistband(hem, wide, deep, high), count, 0.0038, only=fade), lambda x, y, z: smooth(0.2, -0.9, np.cos(np.arctan2(x, z) * count)) * fade(x, y, z) * 0.75


def build():
    whole = trunk_of(0.320, 0.160, 0.130, neck=0.074, top=0.560)
    raglan = lambda x, y, z: (np.abs(x) - 0.052 - (0.545 - y) * 0.62) * 0.85 + np.where(y < 0.42, F(1), F(0))
    trunk_ = groove(whole, raglan, 0.004, 0.005)
    # the inner tube goes up under the chin, the outer one falls over it
    under = loft([(0.545, 0.074, 0.072), (0.588, 0.073, 0.071), (0.600, 0.070, 0.068)], 2.1, 0.012)
    over_ = loft([(0.508, 0.108, 0.106, 0.006), (0.526, 0.117, 0.114, 0.004), (0.552, 0.108, 0.105, 0.001), (0.582, 0.088, 0.085, -0.002)], 2.1, 0.022)
    collar_ = ribs(over_, 18, 0.0038, only=lambda x, y, z: smooth(0.516, 0.544, y))
    band_, valley = knit_band(0.276, 0.157, 0.126, 0.048)
    cuff_, valleys = knit_cuff(0.104, 0.153, 0.061)
    return Item({"full": [
        Piece(trunk_, "primary", "cloth", 700, trunk_weights, shade=seam(raglan), name="trunk"), Piece(band_, "primary", "cloth", 990, trunk_weights, shade=valley),
        *sides(puffy_sleeve(0.112, bulge=0.078), tris=250), *sides(cuff_, tris=430, shade=valleys),
        Piece(under, "primary", "cloth", 120, trunk_weights), Piece(collar_, "primary", "cloth", 820, trunk_weights, shade=lambda x, y, z: smooth(0.2, -0.9, np.cos(np.arctan2(x, z) * 18)) * smooth(0.516, 0.544, y) * 0.75, voxel=0.0036),
    ]}, hides=LONG_HIDES, around=[everything], about={"push": 0.040})
