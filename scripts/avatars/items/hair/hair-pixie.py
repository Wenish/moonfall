"""A pixie cut: a small round cap of broad petals from the crown, pointed all along its edge, long in front of the ears and tight at the nape."""
from kit.hair import *

W, T = np.array([0.55, 1.0, 1.0, 0.78, 0.10]), np.array([0.60, 1.0, 0.95, 0.70, 0.18])


def petal(*keys, wide=0.056, thick=0.030):
    return lock(list(keys), W * wide, T * thick, steps=20, tip=0.8)


def pressed(hair, by=0.8):
    """What a hat does to it: the same locks, flat on the head. By itself the kit cuts them off at the band, and that leaves slivers of thick ones."""
    def f(p):
        q = p - HEAD
        return hair(p + q / np.maximum(np.linalg.norm(q, axis=1, keepdims=True), 1e-6) * np.clip(head(p), 0, 0.2)[:, None] * F(by)) / F(1 + by * 0.6)
    return cut(under_hat(Field(f, hair.low, hair.high)), grow(head, 0.0015), k=0.003)


def build():
    base = cap(0.046, front=33, side=14, nape=-20, temple=60, soft=0.02)
    # rounder than the head: hair is fullest behind, over the nape
    round_ = both(ball(HEAD + v(0, 0.030, -0.030), (0.262, 0.232, 0.236)), half((0, 0.76, 0.02), (0, -0.75, 0.65)), k=0.05)
    # bangs from the left of the crown, each a little longer than the one before
    bangs = [
        petal((40, 76, 0.026), (46, 54, 0.046), (44, 36, 0.046), (36, 20, 0.036), (27, 11, 0.030), wide=0.056),
        petal((30, 80, 0.028), (18, 58, 0.050), (10, 38, 0.052), (0, 21, 0.042), (-10, 11, 0.034), wide=0.060),
        petal((10, 82, 0.030), (-14, 60, 0.052), (-26, 39, 0.054), (-38, 20, 0.044), (-50, 7, 0.034), wide=0.062),
        petal((-30, 82, 0.030), (-50, 60, 0.052), (-62, 38, 0.052), (-72, 14, 0.040), (-79, -12, 0.022), wide=0.062),
        petal((60, 78, 0.028), (72, 56, 0.048), (75, 34, 0.048), (76, 10, 0.036), (76, -13, 0.020), wide=0.062),
    ]
    back = [petal((t * 0.98, 74, 0.034), (t, 50, 0.056), (t + 2, 24, 0.054), (t + 5, -10, 0.038), (t + 9, low, out), wide=wide)
            for t, low, out, wide in ((97, -18, 0.036, 0.062), (128, -34, 0.040, 0.066), (161, -40, 0.040, 0.066), (190, -40, 0.040, 0.066), (219, -36, 0.042, 0.066), (240, -30, 0.044, 0.064), (263, -20, 0.036, 0.060))]
    whole = fuse(fuse(base, round_, k=0.03), locks(*bangs, *back, k=0.008), k=0.016)
    below = pressed(whole)
    whole = cut(whole, grow(head, 0.0015), k=0.003)
    return hair_item([Piece(whole, "primary", "hair", 2800, head_only, name="hair", hidden=False)], hat=[Piece(below, "primary", "hair", 2200, head_only, name="hair")])
