"""Parachute pants: nylon blown up like a balloon, gathered by a strap at the ankle, with a strap and buckle around each thigh."""
from _shared import *


def build():
    plain = leg_tube([(0.104, 0.062, 0.068, 0.002, 0.006), (0.126, 0.086, 0.094, 0.002, 0.012), (0.160, 0.103, 0.113, 0.002, 0.023), (0.198, 0.104, 0.115, 0.002, 0.023), (0.226, 0.093, 0.105, 0.001, 0.013), (0.244, 0.086, 0.100, 0, 0.008), (0.264, 0.085, 0.100, 0, 0.005), (0.300, 0.069, 0.093, 0, -0.010), (0.340, 0.061, 0.085, 0, -0.017)], 2.1, 0.014)
    ankle = leg_tube([(0.090, 0.069, 0.075, 0.002, 0.006), (0.104, 0.072, 0.078, 0.002, 0.006), (0.118, 0.070, 0.076, 0.002, 0.007)], 2.2, 0.008)
    thigh = band(plain, 0.233, 0.256, 0.007, 0.012)
    # the buckle sits on the outer front of the thigh, where the hand doesn't hide it
    a = np.radians(40)
    d = np.array([np.sin(a), 0, np.cos(a)])
    c = np.array([LEG_X + 0.008, 0.2445, 0.0])
    t = np.linspace(0.2, 0.0, 600)
    pts = (c + t[:, None] * d).astype(F)
    on = c + t[np.flatnonzero(plain(pts) < 0)[0]] * d
    buckle = move(box((0, 0, 0), (0.040, 0.038, 0.018), 0.006), on + d * 0.010, turn(y=40))
    side = np.array([np.cos(a), 0, -np.sin(a)])
    tail_pts = []
    for dy in (0.0, -0.022, -0.044):
        q = c + np.array([0, dy, 0]) + side * 0.010
        ray = (q + t[:, None] * d).astype(F)
        tail_pts.append(q + t[np.flatnonzero(plain(ray) < 0)[0]] * d + d * 0.006)
    tail = strand(tail_pts, 0.011, 0.0065, out=np.tile(d, (3, 1)), tip=0.8)
    pieces = trousers(plain, tris=430)
    for piece in pieces:
        piece.finish = "rubber"
    return Item({"full": [*pieces, *sides(fuse(ankle, thigh, buckle, tail, k=0.003), "secondary", "rubber", tris=330, weights=leg_weights, voxel=0.0032)]}, hides=PANTS_HIDE, around=[everything])
