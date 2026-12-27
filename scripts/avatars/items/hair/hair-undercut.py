"""An undercut: thin shaved sides all around, and on top one heavy mop that falls over to the right, with a thick edge that stands out over them."""
from kit.hair import *

W, T = np.array([0.70, 1.0, 1.0, 0.70, 0.12]), np.array([0.70, 1.0, 1.0, 0.75, 0.20])


def slab(*keys, wide=0.074, thick=0.042):
    return lock(list(keys), W * wide, T * thick, steps=20, tip=0.8)


def shaved():
    """Close to the skin, with the clean corners of a razor."""
    corners = lambda side: np.interp(np.abs(side), [0, 50, 60, 70, 78, 106, 118, 128, 180], [42, 42, 34, 8, -6, -8, -20, -30, -33])
    line = lambda side: sum(corners(side + by) for by in (-6, -3, 0, 3, 6)) / 5

    def f(p):
        q = p - HEAD
        side, flat = np.degrees(np.arctan2(np.abs(q[:, 0]), q[:, 2])), np.hypot(q[:, 0], q[:, 2])
        up = np.degrees(np.arctan2(q[:, 1], flat))
        steep = (line(side + 2) - line(side - 2)) / 4
        edge = (line(side) - up) / np.sqrt(1 + steep * steep) * 0.0036
        a, k = head(p) - 0.016, 0.010
        h = np.maximum(k - np.abs(a - edge), 0) / k
        return (np.maximum(a, edge) + h * h * h * k / 6).astype(F)
    return cut(Field(f, head.low - 0.02, head.high + 0.02), grow(head, 0.0015), k=0.002)


def build():
    base = cap(0.070, front=44, side=36, nape=28, temple=62, soft=0.04)
    top = [
        # over the forehead, from the left
        slab((60, 56, 0.040), (30, 58, 0.078), (-10, 44, 0.084), (-44, 27, 0.072), (-68, 14, 0.062), wide=0.082, thick=0.046),
        slab((60, 74, 0.050), (-20, 74, 0.092), (-62, 52, 0.092), (-82, 32, 0.076), (-94, 14, 0.064), wide=0.088, thick=0.046),
        slab((110, 72, 0.050), (170, 84, 0.090), (-116, 62, 0.092), (-112, 38, 0.078), (-116, 17, 0.064), wide=0.086, thick=0.044),
        slab((130, 62, 0.044), (166, 66, 0.082), (-164, 54, 0.086), (-148, 34, 0.074), (-140, 15, 0.060), wide=0.084, thick=0.042),
        # fills the gaps between them
        slab((40, 62, 0.040), (0, 62, 0.064), (-40, 44, 0.062), (-62, 30, 0.050), (-80, 20, 0.040), wide=0.070, thick=0.034),
        # the edge on the left, from the front around to behind
        slab((44, 50, 0.040), (74, 46, 0.066), (102, 42, 0.070), (128, 34, 0.066), (150, 20, 0.056), wide=0.066, thick=0.042),
        slab((96, 60, 0.050), (134, 56, 0.078), (160, 46, 0.080), (178, 32, 0.070), (190, 14, 0.058), wide=0.076, thick=0.042),
    ]
    mop = cut(fuse(base, locks(*top, k=0.008), k=0.02), grow(head, 0.0015), k=0.003)
    return hair_item([Piece(mop, "primary", "hair", 1960, head_only, name="top"), Piece(shaved(), "secondary", "hair", 1040, head_only, name="sides")])
