"""Slicked back: the whole forehead is free, everything rises from the hairline and is combed over the head into a tail that flicks up at the nape."""
from kit.hair import *


def sculpt(thick, line, fuller, soft=0.014):
    """Hair as one mass: `thick` and `line` say for each way out of the head (turned, up, and the way itself) how far it stands off and where it ends.
    `fuller` is a shape it fills at least."""
    def f(p):
        q = p - HEAD
        d = q / np.maximum(np.linalg.norm(q, axis=1, keepdims=True), 1e-6)
        turned, up = np.degrees(np.arctan2(d[:, 0], d[:, 2])), np.degrees(np.arcsin(d[:, 1]))
        # how far from the hairline, also where it's steep
        steep = (line(turned + 2) - line(turned - 2)) / 4 / np.maximum(np.cos(np.radians(up)), 0.3)
        inside = (up - line(turned)) / np.sqrt(1 + steep * steep)
        a, b = head(p) - thick(turned, up, d) * (0.75 + 0.25 * smooth(0, 16, inside)), -inside * 0.0036
        c = fuller(p)
        h = np.maximum(0.03 - np.abs(a - c), 0) / 0.03
        a = np.minimum(a, c) - h * h * h * 0.005
        h = np.maximum(soft - np.abs(a - b), 0) / soft
        return (np.maximum(a, b) + h * h * h * soft / 6).astype(F)
    return Field(f, head.low - 0.12, head.high + 0.12)


bump = lambda x, wide: np.exp(-(x / wide) ** 2)


def hairline(turned):
    side = np.abs((turned + 180) % 360 - 180)
    # a peak in the middle, high corners, short sideburns
    return np.interp(side, [0, 14, 34, 50, 64, 74, 86, 98, 118, 150, 180], [38, 43, 45, 38, 22, 2, -8, -10, -24, -33, -34])


def line(turned):
    """Without corners."""
    return sum(hairline(turned + by) for by in (-9, -4.5, 0, 4.5, 9)) / 5


def thick(turned, up, d):
    x, y, z = d.T
    # high over the forehead, then flat to the back
    t = 0.036 + 0.066 * smooth(20, 56, up) * smooth(-0.55, 0.45, z) * smooth(0.85, 0.35, np.abs(x)) + 0.018 * smooth(20, 60, up)
    # the teeth of the comb
    lift = np.degrees(np.arcsin(np.clip(x, -1, 1)))
    for at in (-46, -27, -9, 9, 27, 46):
        t = t - 0.020 * bump(lift - at, 3.6) * smooth(-30, -5, up) * smooth(0.80, 0.50, z)
    return t


def build():
    whole = sculpt(thick, line, ball(HEAD + v(0, 0.020, -0.034), (0.256, 0.238, 0.232)))
    tail = [lock([(t, 6, 0.030), (t, -10, 0.036), (t, -22, 0.038), (t + s, -30, 0.052), (t + s * 2, -31, 0.080)], [0.036, 0.048, 0.044, 0.030, 0.008], [0.016, 0.026, 0.026, 0.020, 0.007], tip=0.8) for t, s in ((180, 0), (152, -2), (-152, 2), (126, -3), (-126, 3))]
    whole = fuse(whole, locks(*tail, k=0.006), k=0.016)
    whole = cut(whole, grow(head, 0.0015), k=0.003)
    return hair_item([Piece(whole, "primary", "hair", 2700, head_only, name="hair", hidden=False)])
