"""Fat golden beads with a ringed planet, as large as the moon on a hoodie."""
from kit.cloth import *


def build():
    half_ = [(0.0, 0.556, -0.060), (0.045, 0.555, -0.036), (0.058, 0.550, 0.005), (0.052, 0.532, 0.050), (0.032, 0.500, 0.078), (0.0, 0.474, 0.092)]
    line = np.array(half_ + [(-x, y, z) for x, y, z in half_[-2:0:-1]])
    pts = _spread(line, 19)
    for _ in range(6):
        g = np.stack([trunk(pts + d) - trunk(pts - d) for d in np.eye(3, dtype=F) * F(0.004)], 1); g /= np.linalg.norm(g, axis=1, keepdims=True)
        pts = pts - g * (trunk(pts) - F(0.007))[:, None]
    beads = fuse(*[ball(p, 0.0140) for p in pts])
    at = (0, 0.436, 0.112)
    planet = ball(at, 0.034)
    halo = ring(at, 0.049, 0.0090, turn(x=-28, z=-20), 0.8)
    hook = ring((0, 0.473, 0.102), 0.010, 0.0055, turn(x=90))
    return Item({"full": [
        Piece(beads, "primary", "metal", 760, trunk_weights, voxel=0.003), Piece(planet, "secondary", "vinyl", 200, trunk_weights, voxel=0.003),
        Piece(halo, "primary", "metal", 300, trunk_weights, voxel=0.0026), Piece(hook, "primary", "metal", 80, trunk_weights, voxel=0.0024),
    ]}, around=[everything])


def _spread(points, count):
    """So many points at the same distance along a closed line."""
    from kit.field import _curve
    c = _curve(np.vstack([points, points[:1]]), 300)
    long = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))])
    t = np.linspace(0, long[-1], count, endpoint=False)
    return np.stack([np.interp(t, long, c[:, k]) for k in range(3)], 1).astype(F)
