"""Knitted by someone's grandmother: fat ribs all over, a rolled collar, and a thick zigzag with dots around the chest and sleeves."""
from kit.cloth import *

COUNT = 10


def zigzag(field, y, high, wide, raised, around, count):
    """A fat zigzag with round corners laid around something. `around(points)` is (angle, height)."""
    def f(p):
        a, h = around(p)
        t = np.arcsin(F(0.93) * np.cos(a * count)) / F(np.arcsin(0.93))
        return (np.abs(h - y - t * F(high)) * F(0.68) - F(wide)).astype(F)
    line = Field(f, field.low - raised, field.high + raised)
    return cut(both(grow(field, raised), line, k=0.009), grow(field, -0.010))


def build():
    plain = loft([(0.306, 0.158, 0.126), (0.330, 0.168, 0.136), (0.370, 0.164, 0.132), (0.42, 0.147, 0.120), (0.475, 0.125, 0.102), (0.512, 0.107, 0.090), (0.536, 0.086, 0.080), (0.556, 0.068, 0.066)], 2.35, 0.016)
    # fat ribs with narrow grooves between them, not folds
    ribbed = lambda x, y, z: (0.5 + 0.5 * np.cos(np.arctan2(x, z) * 24)) ** 3 * smooth(0.312, 0.345, y) * smooth(0.535, 0.505, y)
    trunk_ = rough(plain, lambda x, y, z: -0.0055 * ribbed(x, y, z), 0.0055)
    chest = zigzag(plain, 0.412, 0.020, 0.0085, 0.0125, lambda p: (np.arctan2(p[:, 0], p[:, 2]), p[:, 1]), COUNT)
    # bobbles over the valleys, in front and behind: the sleeves cover the others
    def bobble(i, y):
        a = (i + 0.5) * 2 * np.pi / COUNT
        way = v(np.sin(a), 0, np.cos(a)); t = np.linspace(0.2, 0, 400, dtype=F)
        return ball(v(0, y, 0) + way * (t[np.flatnonzero(plain(v(0, y, 0) + np.outer(t, way).astype(F)) < 0)[0]] + 0.002), 0.0125)
    bobbles = fuse(*[bobble(i, 0.458) for i in (-2, -1, 0, 1, 4, 5, 3, 6)])
    ring_ = fuse(collar(0.546, 0.074, 0.019, 9), collar(0.572, 0.070, 0.019, 9), k=0.006)
    return Item({"full": [
        Piece(trunk_, "primary", "cloth", 1000, trunk_weights, shade=ribbed, name="trunk"), Piece(waistband(0.274, 0.158, 0.126, 0.044), "primary", "cloth", 340, trunk_weights),
        *sides(puffy_sleeve(0.122, 0.054, 0.087, 0.062), tris=280), *sides(cuff(0.108, 0.152, 0.064), tris=160),
        Piece(ring_, "primary", "cloth", 420, trunk_weights), Piece(chest, "secondary", "cloth", 760, trunk_weights, voxel=0.0034), Piece(bobbles, "secondary", "cloth", 260, trunk_weights, voxel=0.003),
    ]}, hides=LONG_HIDES, around=[everything])
