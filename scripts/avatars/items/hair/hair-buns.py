"""Double buns: two big round knots high on the head like ears, hair pulled up to them from a parting, and a lock on each cheek."""
from kit.hair import *

WAY = np.array([0.560, 0.822, -0.100])
BUN = HEAD + WAY * 0.376


def bun(at, r):
    """A knot: hair wound around itself, so a crease runs up it like on a snail."""
    def wound(x, y, z):
        turned, up = np.arctan2(x, z), np.clip(y / r, -1, 1)
        return -0.016 * np.exp(-(np.sin((turned + up * 4.6) / 2) / 0.26) ** 2) * smooth(0.98, 0.80, np.abs(up))
    return move(rough(ball((0, 0, 0), (r, r * 0.90, r)), wound, 0.016), at, frame(WAY, (0, 0, 1)))


def build():
    base = cap(0.040, front=36, side=-13, nape=-36, temple=58)
    # pulled up to the knots: creases that run to them
    def pulled(x, y, z):
        q = np.stack([np.abs(x) - BUN[0], y - BUN[1], z - BUN[2]], 1)
        side = np.cross(WAY, (0, 0, 1)); side /= np.linalg.norm(side)
        ahead = np.cross(side, WAY)
        a = np.arctan2(q @ side, q @ ahead)
        return -0.009 * np.exp(-(np.sin(a * 3.5) / 0.34) ** 2) * smooth(0.12, 0.20, np.linalg.norm(q, axis=1)) * smooth(0.60, 0.72, y)
    base = rough(base, pulled, 0.009)
    parting = lambda x, y, z: -0.018 * np.exp(-(x / 0.012) ** 2) * smooth(0.80, 0.88, y)
    base = rough(base, parting, 0.018)
    # short bangs to both sides, then the locks on the cheeks
    bang = lock([(6, 60, 0.026), (16, 42, 0.044), (34, 28, 0.046), (54, 16, 0.040), (66, 4, 0.036)], [0.034, 0.054, 0.056, 0.046, 0.024], [0.020, 0.030, 0.032, 0.028, 0.018], tip=0.8)
    cheek = strand([on_head(70, 26, 0.030), on_head(74, 6, 0.040), on_head(75, -14, 0.042), on_head(73, -32, 0.040), on_head(70, -44, 0.052)], [0.036, 0.044, 0.042, 0.034, 0.012], [0.024, 0.030, 0.030, 0.026, 0.012], out=HEAD, steps=20, tip=0.8)
    whole = fuse(base, pair(fuse(bang, cheek, k=0.006), k=0.004), k=0.014)
    whole = cut(whole, grow(head, 0.0015), k=0.004)
    tie = lambda at, big, small: pair(ring(at, big, small, frame(WAY, (0, 0, 1))))
    low = np.array([0.120, 0.640, -0.245])
    hair = Piece(whole, "primary", "hair", 1500, head_only, name="hair", hidden=False)
    return hair_item(
        [hair, Piece(pair(bun(BUN, 0.104)), "primary", "hair", 1000, head_only, name="buns", hidden=False),
         Piece(tie(BUN - WAY * 0.082, 0.064, 0.024), "secondary", "cloth", 440, head_only, voxel=0.003, name="ties", hidden=False)],
        # under a hat they sit low, at the nape
        hat=[Piece(under_hat(whole), "primary", "hair", 1500, head_only, name="hair", hidden=False), Piece(pair(ball(low, (0.080, 0.076, 0.070))), "primary", "hair", 400, head_only, name="buns", hidden=False)])
