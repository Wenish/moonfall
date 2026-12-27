"""Curls: a cap of fat round balls, large on top and smaller at the edge, down to the ears and the nape."""
from kit.hair import *


def build():
    base = cap(0.030, front=40, side=-5, nape=-22, temple=66)
    rows = [
        # how far up, where around the head, how large and how far out
        (86, [0], 0.082, 0.052),
        (60, np.arange(0, 360, 60) + 30, 0.080, 0.050),
        (35, np.arange(0, 360, 36), 0.072, 0.044),
        (10, [70, 100, 132, 164, 196, 228, 260, 290], 0.072, 0.038),
        (-11, [90, 118, 148, 180, 212, 242, 270], 0.062, 0.032),
    ]
    balls = []
    for row, (up, turned, r, out) in enumerate(rows):
        for i, t in enumerate(turned):
            # no two alike
            size = 1 + 0.08 * np.sin(i * 2.4 + row * 1.7)
            balls.append(ball(on_head(t + 4 * np.sin(i * 1.9 + row), up + 3 * np.cos(i * 2.7 + row), out), r * size))
    whole = fuse(base, fuse(*balls, k=0.005), k=0.008)
    whole = cut(whole, grow(head, 0.0015), k=0.003)
    # a hat would cut the balls in half: under it are two rows of smaller ones
    small = [ball(on_head(t, up + 2 * np.cos(i * 2.7), out), r) for up, turned, r, out in ((3, np.linspace(74, 286, 9), 0.054, 0.016), (-15, np.linspace(92, 268, 8), 0.052, 0.024)) for i, t in enumerate(turned)]
    below = cut(under_hat(fuse(base, fuse(*small, k=0.008), k=0.010)), grow(head, 0.0015), k=0.003)
    return hair_item([Piece(whole, "primary", "hair", 3000, head_only, name="hair", hidden=False)], hat=[Piece(below, "primary", "hair", 1800, head_only, name="hair")])
