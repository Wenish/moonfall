"""A small crown with five fat points, a little askew."""
from _shared import *

R, POINTS = 0.128, 5


def build():
    def wall(x, y, z):
        a = np.arctan2(x, z) * POINTS / (2 * np.pi)
        point = 1 - 2 * np.abs(a - np.round(a))     # 1 in the middle of each point, 0 between
        r = np.hypot(x, z) - (R + 0.16 * (y - 0.02))
        side, top = np.abs(r) - 0.014 + 0.006, (y - (0.034 + 0.064 * point)) * 0.70 + 0.006
        low = -0.045 - y + 0.006
        q = np.maximum(top, low)
        return np.minimum(np.maximum(side, q), 0) + np.hypot(np.maximum(side, 0), np.maximum(q, 0)) - 0.006
    ring_ = free(wall, (-0.18, -0.05, -0.18), (0.18, 0.115, 0.18))
    around = [np.radians(i * 360 / POINTS) for i in range(POINTS)]
    at = lambda a, y, r: (np.sin(a) * r, y, np.cos(a) * r)
    balls = [ball(at(a, 0.102, R + 0.014), 0.0235) for a in around]
    rim = ring((0, -0.012, 0), R - 0.004, 0.021)
    gems = [move(pillow((0, 0, 0), (0.020, 0.025, 0.013), 2.2), at(a, 0.032, R + 0.014), turn(y=np.degrees(a))) for a in around]
    place = lambda f: move(f, (0.004, 1.022, -0.004), turn(z=-7, x=-3))
    return Item({"full": [Piece(place(fuse(ring_, rim, *balls, k=0.008)), "primary", "metal", 1300, head_only, voxel=0.003, name="gold"),
                          Piece(place(fuse(*gems)), "secondary", "vinyl", 300, head_only, voxel=0.0028, name="gems")]}, about={"fit": "top"})
