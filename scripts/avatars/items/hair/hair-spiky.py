"""Spiky: big blades that all blow up and back from the forehead, the largest over the middle, and a ragged fringe under them."""
from kit.hair import *


def blade(start, end, wide=0.076, thick=0.050, belly=0.030):
    """From (turned, up) in the hair to its point (turned, up, out). It leaves the head in a bow, broad and thick to more than half of its length."""
    a, b = on_head(*start, 0.012), on_head(*end)
    away = a - HEAD
    away = away / np.linalg.norm(away)
    middle = (a + b) / 2 + away * belly
    near = a * 0.72 + b * 0.28 + away * belly * 0.8
    return strand([a, near, middle, a * 0.2 + b * 0.8 + away * belly * 0.45, b], [wide * 0.8, wide, wide * 0.88, wide * 0.46, 0.006], [thick * 0.8, thick, thick * 0.9, thick * 0.52, 0.006], out=np.tile(away, (5, 1)), steps=20, tip=0.8)


both_ways = lambda make: [make(1), make(-1)]


def pressed(hair, by=0.8):
    """What a hat does to it: the same locks, flat on the head. By itself the kit cuts them off at the band, and that leaves slivers of thick ones."""
    def f(p):
        q = p - HEAD
        return hair(p + q / np.maximum(np.linalg.norm(q, axis=1, keepdims=True), 1e-6) * np.clip(head(p), 0, 0.2)[:, None] * F(by)) / F(1 + by * 0.6)
    return cut(under_hat(Field(f, hair.low, hair.high)), grow(head, 0.0015), k=0.003)


def build():
    base = cap(0.056, front=31, side=0, nape=-24, temple=60)
    crest = [
        blade((-6, 44), (-28, 84, 0.190), 0.096, 0.060), blade((38, 42), (62, 70, 0.180), 0.088, 0.056), blade((-48, 40), (-74, 66, 0.175), 0.088, 0.056),
        blade((60, 70), (146, 62, 0.185), 0.096, 0.058), blade((-96, 70), (-148, 56, 0.185), 0.096, 0.058),
    ]
    sides = both_ways(lambda s: blade((s * 70, 26), (s * 90, 44, 0.170), 0.078, 0.050)) + both_ways(lambda s: blade((s * 88, 6), (s * 105, 16, 0.140), 0.070, 0.044))
    # behind they hang in two rows, side by side, and turn out at their points
    back = [blade((t, 52), (t * 1.02, 14, 0.140), 0.098, 0.052, 0.036) for t in (180,)] + both_ways(lambda s: blade((s * 134, 50), (s * 140, 14, 0.140), 0.096, 0.052, 0.036)) \
        + both_ways(lambda s: blade((s * 159, 20), (s * 162, -16, 0.110), 0.090, 0.048, 0.036)) + both_ways(lambda s: blade((s * 122, 16), (s * 128, -16, 0.105), 0.078, 0.046, 0.034)) \
        + [lock([(t, -2, 0.034), (t, -18, 0.046), (t, -35, 0.056)], [0.056, 0.050, 0.007], [0.028, 0.028, 0.006], tip=0.8) for t in (142, 180, -142)]
    fringe = [lock([(t, 50, 0.030), (t + s * 0.5, 32, 0.046), (t + s, low, 0.034)], [0.050, 0.046, 0.007], [0.028, 0.027, 0.006], tip=0.8) for t, s, low in ((-50, -8, 14), (-20, -9, 9), (12, -10, 13), (44, 6, 14))]
    burns = both_ways(lambda s: lock([(s * 76, 22, 0.026), (s * 78, 6, 0.030), (s * 77, -12, 0.014)], [0.040, 0.034, 0.007], [0.022, 0.020, 0.006], tip=0.8))
    whole = fuse(base, locks(*crest, *sides, *back, *fringe, *burns, k=0.010), k=0.022)
    whole = cut(whole, grow(head, 0.0015), k=0.003)
    below = pressed(fuse(base, locks(*back, *fringe, *burns, k=0.010), k=0.022))
    return hair_item([Piece(whole, "primary", "hair", 3000, head_only, name="hair", hidden=False)], hat=[Piece(below, "primary", "hair", 2200, head_only, name="hair")])
