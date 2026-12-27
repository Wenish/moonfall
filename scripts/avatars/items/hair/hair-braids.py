"""Two thick braids: they start behind the ears, swing out over the shoulders and end in a tie and a tuft. A soft round fringe."""
from kit.hair import *

LINE = np.array([(0.226, 0.655, -0.070), (0.268, 0.586, -0.104), (0.290, 0.505, -0.128), (0.292, 0.425, -0.142), (0.286, 0.362, -0.146)])


def braid():
    """Fat links that lie over each other from both sides, smaller towards the end."""
    from kit.field import _curve
    way, links = _curve(LINE, 7), []
    for i, at in enumerate(way[:-1]):
        side, along = (1 if i % 2 else -1), way[min(i + 1, 6)] - way[max(i - 1, 0)]
        s = 1 - 0.055 * i
        links.append(move(pillow((0, 0, 0), (0.050 * s, 0.064 * s, 0.060 * s), 2.2), at + np.array([side * 0.026 * s, 0, 0]), frame(-along, (0, 0, 1)) @ turn(z=side * 38)))
    return fuse(*links, k=0.006)


def build():
    base = cap(0.044, front=26, side=-10, nape=-36, temple=60)
    base = grooves(base, (112, 146, -146, -112), deep=0.010, wide=6, top=0.98, full=0.86)
    parting = lambda x, y, z: -0.018 * np.exp(-(x / 0.013) ** 2) * smooth(0.62, 0.72, np.where(z < 0, y, 0))
    base = rough(base, parting, 0.018)
    bangs = [lock([(t * 0.5, 78, 0.024), (t * 0.95, 54, 0.044), (t, 32, 0.050), (t * 1.02, 15, 0.040)], [w * 0.7, w, w, w * 0.9], [0.022, 0.030, 0.030, 0.022], tip=0.6) for t, w in ((-37, 0.080), (0, 0.078), (37, 0.080), (-64, 0.056), (64, 0.056))]
    side = pair(strand([on_head(70, 44, 0.022), on_head(80, 16, 0.036), on_head(94, -12, 0.042), LINE[0]], [0.052, 0.060, 0.058, 0.048], [0.024, 0.032, 0.036, 0.040], out=HEAD, steps=20, tip=0.8))
    whole = fuse(base, locks(*bangs, side, k=0.006), k=0.014)
    whole = cut(whole, grow(head, 0.0015), k=0.004)
    end = LINE[-1]
    tail = strand([end + (0, 0.010, 0), end + (0.004, -0.036, -0.002), end + (0.016, -0.074, -0.004)], [0.028, 0.052, 0.012], [0.028, 0.048, 0.012], steps=12, tip=0.8)
    links = pair(fuse(braid(), tail, k=0.004))
    ties = pair(ring(end + (0, 0.004, 0), 0.032, 0.020))
    hair, two, tie = (Piece(whole, "primary", "hair", 1500, head_only, name="hair", hidden=False), Piece(links, "primary", "hair", 1300, hair_weights, name="braids", hidden=False),
                      Piece(ties, "secondary", "cloth", 200, hair_weights, voxel=0.003, name="ties", hidden=False))
    return hair_item([hair, two, tie], hat=[Piece(under_hat(whole), "primary", "hair", 1500, head_only, name="hair", hidden=False), two, tie])
