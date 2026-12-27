"""Just out of bed: broad short tufts in layers from the crown, each going its own way and lifting its point, and a few that stand up."""
from kit.hair import *

W, T = np.array([0.55, 1.0, 1.0, 0.66, 0.09]), np.array([0.55, 1.0, 1.0, 0.72, 0.16])


def tuft(start, end, wide=0.066, thick=0.040, flick=0.030, belly=0.052, full=0.0):
    """From (turned, up) under the hair above to its point (turned, up). `flick` is how far the point lifts off the hair."""
    (a, b), (c, d) = start, end
    at = lambda s: (a + (c - a) * s, b + (d - b) * s)
    return lock([(*at(0), 0.018), (*at(0.28), belly), (*at(0.56), belly + 0.006), (*at(0.82), belly + flick * 0.3), (*at(1), belly + flick)], (W + v(0, 0, 0, full, 0)) * wide, (T + v(0, 0, 0, full, 0)) * thick, steps=18, tip=0.8)


def pressed(hair, by=0.8):
    """What a hat does to it: the same locks, flat on the head. By itself the kit cuts them off at the band, and that leaves slivers of thick ones."""
    def f(p):
        q = p - HEAD
        return hair(p + q / np.maximum(np.linalg.norm(q, axis=1, keepdims=True), 1e-6) * np.clip(head(p), 0, 0.2)[:, None] * F(by)) / F(1 + by * 0.6)
    return cut(under_hat(Field(f, hair.low, hair.high)), grow(head, 0.0015), k=0.003)


def build():
    base = cap(0.052, front=34, side=4, nape=-26, temple=60)
    # from below to above: each layer covers where the one under it grows
    low = [tuft((116, 30), (118, 0), 0.056, 0.034, 0.030), tuft((-118, 28), (-120, -4), 0.056, 0.034, 0.030), tuft((100, 14), (112, -14), 0.052, 0.032), tuft((-100, 14), (-110, -14), 0.052, 0.032), tuft((128, 14), (124, -24), 0.058, 0.034), tuft((160, 12), (168, -32), 0.060, 0.034, 0.022),
           tuft((-168, 14), (-176, -30), 0.060, 0.034, 0.030), tuft((-136, 14), (-140, -30), 0.060, 0.034, 0.024)]
    burns = [tuft((s * 74, 30), (s * 79, -12), 0.042, 0.024, -0.012, 0.028) for s in (1, -1)]
    middle = [tuft((84, 50), (92, 12), 0.066, 0.038, 0.040), tuft((-86, 52), (-108, 16), 0.066, 0.038, 0.044), tuft((122, 52), (146, 12), 0.068, 0.040, 0.034), tuft((172, 50), (152, -2), 0.066, 0.038, 0.034),
              tuft((-166, 50), (-160, 4), 0.066, 0.038, 0.030), tuft((-122, 50), (-134, 8), 0.066, 0.038, 0.042)]
    bangs = [tuft((-64, 58), (-78, 12), 0.056, 0.036, 0.006, 0.046), tuft((58, 62), (62, 14), 0.060, 0.036, 0.010), tuft((34, 64), (18, 12), 0.066, 0.038, 0.008), tuft((4, 62), (-18, 9), 0.066, 0.038, 0.010), tuft((-34, 62), (-52, 12), 0.066, 0.038, 0.018)]
    crown = [tuft((150, 66), (92, 52), 0.066, 0.042, 0.060, full=0.2), tuft((20, 72), (-60, 50), 0.072, 0.042, 0.056), tuft((-60, 80), (-128, 44), 0.070, 0.042, 0.050), tuft((60, 80), (164, 40), 0.072, 0.042, 0.050), tuft((-150, 60), (-60, 78), 0.080, 0.050, 0.075, 0.060, full=0.25), tuft((-96, 70), (-104, 36), 0.066, 0.038, 0.050), tuft((110, 74), (126, 38), 0.068, 0.040, 0.052)]
    whole = fuse(base, locks(*low, *burns, *middle, *bangs, *crown, k=0.006), k=0.013)
    whole = cut(whole, grow(head, 0.0015), k=0.003)
    below = pressed(fuse(base, locks(*low, *burns, *middle, *bangs, k=0.006), k=0.013))
    return hair_item([Piece(whole, "primary", "hair", 2900, head_only, name="hair", hidden=False)], hat=[Piece(below, "primary", "hair", 2200, head_only, name="hair")])
