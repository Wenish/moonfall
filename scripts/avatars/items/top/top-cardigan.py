"""A big soft cardigan: a deep V over a shirt, a thick band all along it, and fat buttons."""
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


def disc(r, steps=20):
    return outline([(r * np.cos(t), r * np.sin(t)) for t in np.linspace(0, 2 * np.pi, steps, endpoint=False)])


def build():
    whole = trunk_of(0.306, 0.166, 0.134)
    trunk_ = cut(whole, front_cut([(-0.058, 0.60), (0.058, 0.60), (0.050, 0.53), (0.0, 0.400), (-0.050, 0.53)]), k=0.010)
    # the shirt sits a little lower and further in than the cardigan's band
    shirt_ = fuse(both(grow(whole, -0.011), above(0.385)), loft([(0.470, 0.090, 0.082), (0.520, 0.076, 0.074), (0.560, 0.064, 0.064)], 2.2, 0.008), k=0.014)
    shirt_ = both(shirt_, half((0, 0.550, 0), (0, 1, 0.22)), k=0.008)
    shirt_ = fuse(shirt_, ring((0, 0.543, 0.002), 0.062, 0.0125, turn(x=13)), k=0.008)
    band_, valley = knit_band(0.272, 0.162, 0.131, 0.042)
    cuff_, valleys = knit_cuff(0.114, 0.158, 0.061)
    big = fuse(whole, band_)
    # around the neck, down the V and to the hem
    edge_ = open_collar(big, [(0.002, 0.392), (0.016, 0.420), (0.030, 0.452), (0.044, 0.486), (0.056, 0.516), (0.066, 0.540)], y=0.546, wide=0.0190, thick=0.0135, out=0.004, rise=0.010, back=0.010, lean=0.25, tip=0.6, steps=90, tail=[(0.0, 0.284), (0.0, 0.310), (0.0, 0.350)])
    button = disc(0.0145)
    buttons = fuse(*[move(plate(button, 0.014, 0.006), front(edge_, 0.0, y, 0.002), turn(x=-4)) for y in (0.384, 0.339, 0.294)])
    pocket_ = lambda s: on_surface(whole, square(0.062, 0.052, 0.012), (s * 0.094, 0.352), 0.0085)
    return Item({"full": [
        Piece(trunk_, "primary", "cloth", 520, trunk_weights, name="trunk"), Piece(band_, "primary", "cloth", 1180, trunk_weights, shade=valley),
        Piece(shirt_, "secondary", "cloth", 340, trunk_weights),
        Piece(edge_, "primary", "cloth", 480, trunk_weights, voxel=0.0034), Piece(buttons, "accent", "rubber", 270, trunk_weights, voxel=0.0026),
        Piece(fuse(pocket_(1), pocket_(-1)), "primary", "cloth", 220, trunk_weights, voxel=0.0034),
        *sides(puffy_sleeve(0.126, bulge=0.084, end_r=0.058), tris=230), *sides(cuff_, tris=400, shade=valleys),
    ]}, hides=LONG_HIDES, around=[everything], about={"push": 0.030})
