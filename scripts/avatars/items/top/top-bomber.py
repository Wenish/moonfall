"""A bomber jacket: blown up like a cushion between tight ribbed bands, with its bright lining showing at the neck."""
from _shared import *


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
    return ribs(waistband(hem, wide, deep, high), count, 0.0036, only=fade), lambda x, y, z: smooth(0.2, -0.9, np.cos(np.arctan2(x, z) * count)) * fade(x, y, z) * 0.75


def build():
    whole = loft([(0.306, 0.150, 0.122), (0.320, 0.170, 0.142), (0.350, 0.178, 0.150), (0.42, 0.154, 0.134), (0.475, 0.126, 0.106), (0.512, 0.108, 0.090), (0.536, 0.086, 0.078), (0.556, 0.066, 0.064)], 2.5, 0.016)
    neck = [(-0.052, 0.60), (0.052, 0.60), (0.044, 0.525), (0.0, 0.436), (-0.044, 0.525)]
    middle = lambda x, y, z: np.where((z > 0) & (y < 0.445), np.abs(x), 1)
    trunk_ = groove(cut(whole, front_cut(neck), k=0.012), middle, 0.007, 0.010)
    band_, valley = knit_band(0.270, 0.158, 0.130, 0.050)
    cuff_, valleys = knit_cuff(0.116, 0.158, 0.059)
    big = fuse(whole, band_)
    # the lining fills the opening all the way up to the neck
    lining = fuse(both(grow(whole, -0.010), above(0.42)), loft([(0.490, 0.090, 0.080), (0.530, 0.074, 0.070), (0.566, 0.064, 0.062)], 2.2, 0.010), k=0.014)
    lining = fuse(lining, ring((0, 0.556, 0.000), 0.060, 0.012, turn(x=10)), k=0.006)
    # a ribbed collar that goes around the neck and down both edges of the opening
    knit = lambda x, y, z: smooth(0.534, 0.548, y) * smooth(0.584, 0.570, y)
    roll = open_collar(whole, [(0.050, 0.500), (0.058, 0.520), (0.066, 0.540)], y=0.544, wide=0.023, thick=0.016, out=0.006, rise=0.016, back=0.006, lean=0.0, stand=0.4, sizes=[0.5, 0.8, 1.0], tip=0.8)
    roll = ribs(roll, 18, 0.0030, only=knit)
    # the lining turned out along the neck
    face = lambda s: on_surface(whole, outline([(s * 0.032, 0.534), (s * 0.050, 0.516), (s * 0.044, 0.478), (s * 0.006, 0.428), (s * 0.004, 0.440), (s * 0.034, 0.502)], 0.004), (0, 0), 0.010)
    zip_ = on_surface(big, square(0.018, 0.160, 0.004), (0, 0.352), 0.005, deep=0.012)
    pull = fuse(on_surface(whole, square(0.026, 0.024, 0.006), (0, 0.424), 0.015), on_surface(whole, square(0.015, 0.040, 0.006), (0, 0.398), 0.013), k=0.004)
    welt = lambda s: on_surface(whole, square(0.056, 0.016, 0.006), (s * 0.104, 0.372), 0.007, turned=s * -58)
    sleeve_ = puffy_sleeve(0.128, start_r=0.056, bulge=0.090, end_r=0.056)
    folds = lambda x, y, z: along_arm(np.stack([x, y, z], 1)) - 0.052 - 0.10 * z
    return Item({"full": [
        Piece(trunk_, "primary", "cloth", 680, trunk_weights, name="trunk"), Piece(band_, "primary", "cloth", 1420, trunk_weights, shade=valley),
        Piece(lining, "secondary", "cloth", 260, trunk_weights), Piece(fuse(face(1), face(-1)), "secondary", "cloth", 220, trunk_weights, voxel=0.003),
        Piece(roll, "primary", "cloth", 560, trunk_weights, shade=lambda x, y, z: smooth(0.2, -0.9, np.cos(np.arctan2(x, z) * 18)) * knit(x, y, z) * 0.7), Piece(fuse(zip_, pull), "accent", "metal", 230, trunk_weights, voxel=0.0026), Piece(fuse(welt(1), welt(-1)), "accent", "metal", 120, trunk_weights, voxel=0.0026),
        *sides(groove(sleeve_, folds, 0.004, 0.007), tris=280, shade=seam(folds, wide=0.006)), *sides(cuff_, tris=390, shade=valleys),
    ]}, hides=LONG_HIDES, around=[everything], about={"push": 0.035})
