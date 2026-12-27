"""Combed: a clean part on the left, one smooth sweep over the head and the forehead to the right, neat sides. Nothing sticks out but the end of the sweep."""
from kit.hair import *


def sculpt(thick, line, fuller, soft=0.012):
    """Hair as one mass: `thick` and `line` say for each way out of the head (turned, up, and the way itself) how far it stands off and where it ends.
    `fuller` is a shape it fills at least."""
    def f(p):
        q = p - HEAD
        d = q / np.maximum(np.linalg.norm(q, axis=1, keepdims=True), 1e-6)
        turned, up = np.degrees(np.arctan2(d[:, 0], d[:, 2])), np.degrees(np.arcsin(d[:, 1]))
        # how far from the hairline, also where it's steep
        steep = (line(turned + 2) - line(turned - 2)) / 4 / np.maximum(np.cos(np.radians(up)), 0.3)
        inside = (up - line(turned)) / np.sqrt(1 + steep * steep)
        a, b = head(p) - thick(turned, up, d) * (0.70 + 0.30 * smooth(0, 26, inside)), -inside * 0.0036
        c = fuller(p)
        h = np.maximum(0.03 - np.abs(a - c), 0) / 0.03
        a = np.minimum(a, c) - h * h * h * 0.005
        h = np.maximum(soft - np.abs(a - b), 0) / soft
        return (np.maximum(a, b) + h * h * h * soft / 6).astype(F)
    return Field(f, head.low - 0.10, head.high + 0.10)


bump = lambda x, wide: np.exp(-(x / wide) ** 2)


def hairline(turned):
    # higher on the left, where the part is
    t = (turned + 180) % 360 - 180
    return np.interp(t, [-180, -150, -122, -104, -92, -80, -66, -40, 10, 34, 48, 62, 76, 90, 104, 122, 150, 180], [-34, -33, -26, -12, -10, -4, 16, 30, 42, 45, 39, 22, 0, -10, -12, -26, -33, -34])


def line(turned):
    """Without corners."""
    return sum(hairline(turned + by) for by in (-9, -4.5, 0, 4.5, 9)) / 5


def thick(turned, up, d):
    x, y, z = d.T
    part = x - 0.34 - 0.10 * (1 - z)
    top = smooth(8, 40, up)
    over = smooth(0.02, -0.16, part) * smooth(-1.05, -0.2, x)
    t = 0.040 + 0.040 * over * top + 0.014 * smooth(0.0, 0.14, part) * top
    t = t - 0.040 * bump(part, 0.045) * smooth(-0.55, -0.15, z) * top
    # the way it was combed: over the top to the right, then down and back
    comb = z + 0.30 * x
    for at in (0.42, 0.02, -0.38):
        t = t - 0.016 * bump(comb - at, 0.060) * smooth(-0.02, -0.20, part) * smooth(-14, 14, up)
    return t


def pressed(hair, by=0.8):
    """What a hat does to it: the same locks, flat on the head. By itself the kit cuts them off at the band, and that leaves slivers of thick ones."""
    def f(p):
        q = p - HEAD
        return hair(p + q / np.maximum(np.linalg.norm(q, axis=1, keepdims=True), 1e-6) * np.clip(head(p), 0, 0.2)[:, None] * F(by)) / F(1 + by * 0.6)
    return cut(under_hat(Field(f, hair.low, hair.high)), grow(head, 0.0015), k=0.003)


def build():
    # rounder behind than the head is
    whole = sculpt(thick, line, ball(HEAD + v(0, 0.020, -0.034), (0.262, 0.238, 0.236)))
    sweep = [
        lock([(40, 56, 0.018), (16, 50, 0.052), (-16, 35, 0.060), (-46, 21, 0.054), (-72, 13, 0.048), (-90, 12, 0.056)], [0.040, 0.070, 0.082, 0.074, 0.050, 0.012], [0.026, 0.036, 0.040, 0.036, 0.026, 0.008], tip=0.8),
        lock([(44, 74, 0.030), (0, 75, 0.068), (-52, 58, 0.074), (-82, 41, 0.066), (-100, 27, 0.056), (-112, 17, 0.054)], [0.040, 0.072, 0.084, 0.076, 0.054, 0.014], [0.026, 0.034, 0.038, 0.034, 0.026, 0.008], tip=0.8),
        # behind it goes the same way, flat to the nape
        lock([(120, 52, 0.030), (134, 26, 0.052), (148, -4, 0.044), (156, -34, 0.030)], [0.050, 0.074, 0.066, 0.012], [0.020, 0.030, 0.026, 0.008], tip=0.8),
        lock([(150, 56, 0.030), (170, 30, 0.052), (182, 0, 0.044), (188, -36, 0.030)], [0.050, 0.074, 0.066, 0.012], [0.020, 0.030, 0.026, 0.008], tip=0.8),
        lock([(190, 58, 0.030), (206, 32, 0.052), (214, 4, 0.044), (218, -32, 0.030)], [0.050, 0.074, 0.066, 0.012], [0.020, 0.030, 0.026, 0.008], tip=0.8),
        lock([(222, 52, 0.030), (234, 28, 0.052), (240, 4, 0.044), (242, -22, 0.030)], [0.050, 0.074, 0.066, 0.012], [0.020, 0.030, 0.026, 0.008], tip=0.8),
        lock([(92, 48, 0.030), (102, 22, 0.052), (116, -4, 0.044), (124, -27, 0.030)], [0.050, 0.074, 0.066, 0.012], [0.020, 0.030, 0.026, 0.008], tip=0.8),
        # fills the hollow between the two
        lock([(38, 62, 0.014), (0, 60, 0.038), (-48, 42, 0.040), (-78, 27, 0.044), (-98, 17, 0.038)], [0.030, 0.060, 0.064, 0.050, 0.020], [0.020, 0.030, 0.032, 0.028, 0.014], tip=0.8),
    ]
    whole = fuse(whole, locks(*sweep, k=0.006), k=0.014)
    below = pressed(whole)
    whole = cut(whole, grow(head, 0.0015), k=0.003)
    return hair_item([Piece(whole, "primary", "hair", 2700, head_only, name="hair", hidden=False)], hat=[Piece(below, "primary", "hair", 2200, head_only, name="hair")])
