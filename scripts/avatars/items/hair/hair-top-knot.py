"""A top knot: hair combed up from a free forehead into one round knot on the crown, with a short lock loose at each temple."""
from kit.hair import *

WAY = np.array([0.0, 0.86, -0.51]) / np.linalg.norm([0.0, 0.86, -0.51])
ROOT = HEAD + WAY * 0.262
KNOT = ROOT + WAY * 0.070


def knot(at, way, r):
    """Hair wound around itself: a crease spirals up it."""
    def wound(x, y, z):
        turned, up = np.arctan2(x, z), np.clip(y / r, -1, 1)
        return -0.011 * np.exp(-(np.sin((turned + up * 3.4) / 2) / 0.34) ** 2) * smooth(0.96, 0.70, np.abs(up))
    return move(rough(ball((0, 0, 0), (r, r * 0.90, r)), wound, 0.011), at, frame(way, (0, 0, 1)))


def build():
    base = cap(0.034, front=40, side=-8, nape=-34, temple=62)

    def pulled(x, y, z):
        # everything runs up to the knot
        q = np.stack([x - ROOT[0], y - ROOT[1], z - ROOT[2]], 1)
        side = np.cross(WAY, (0, 0, 1)); side /= np.linalg.norm(side)
        ahead = np.cross(side, WAY)
        a = np.arctan2(q @ side, q @ ahead)
        return -0.010 * np.exp(-(np.sin(a * 4.5) / 0.32) ** 2) * smooth(0.07, 0.14, np.linalg.norm(q, axis=1)) * smooth(0.62, 0.72, y)
    base = rough(base, pulled, 0.010)
    # swept back from the hairline over the top to the knot
    sweep = [lock([(t, 46, 0.010), (t * 0.9, 62, 0.034), (t * 1.6, 78, 0.038), (180 - t * 0.6, 70, 0.028)], [0.024, 0.044, 0.044, 0.030], [0.012, 0.020, 0.022, 0.016], steps=20, tip=0.8) for t in (16, 42)]
    roll = pair(locks(*sweep, k=0.010), k=0.010)
    loose = strand([on_head(62, 34, 0.022), on_head(68, 16, 0.036), on_head(70, -2, 0.040), on_head(69, -18, 0.040), on_head(66, -30, 0.046)],
                   [0.026, 0.036, 0.034, 0.026, 0.010], [0.018, 0.026, 0.026, 0.022, 0.010], out=HEAD, steps=18, tip=0.8)
    whole = fuse(fuse(base, roll, k=0.024), pair(loose), k=0.012)
    whole = cut(whole, grow(head, 0.0015), k=0.004)
    neck = rod(ROOT - WAY * 0.03, ROOT + WAY * 0.04, 0.052, 0.048)
    bun = fuse(knot(KNOT, WAY, 0.088), neck, k=0.010)
    tie = ring(ROOT + WAY * 0.012, 0.054, 0.022, frame(WAY, (0, 0, 1)))
    # under a hat the knot sits at the nape
    low_way = np.array([0.0, -0.35, -0.94]) / np.linalg.norm([0.0, -0.35, -0.94])
    low = np.array([0.0, 0.650, -0.262])
    return hair_item(
        [Piece(whole, "primary", "hair", 1900, head_only, name="hair", hidden=False), Piece(bun, "primary", "hair", 1000, head_only, name="knot", hidden=False),
         Piece(tie, "secondary", "cloth", 260, head_only, voxel=0.003, name="tie", hidden=False)],
        hat=[Piece(under_hat(whole), "primary", "hair", 1600, head_only, name="hair", hidden=False),
             Piece(knot(low, low_way, 0.078), "primary", "hair", 500, head_only, name="knot", hidden=False),
             Piece(ring(low - low_way * 0.046, 0.056, 0.020, frame(low_way, (0, 1, 0))), "secondary", "cloth", 200, head_only, voxel=0.003, name="tie", hidden=False)])
