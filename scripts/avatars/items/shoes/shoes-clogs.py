"""Clogs: one molded dome of foam with big holes over the toes and a strap around the heel on two round buttons."""
from _shared import *

HOLES = [(-0.022, 0.124), (0.022, 0.124), (-0.022, 0.092), (0.022, 0.092)]


def top_of(field, x, z):
    t = np.linspace(0.16, 0.02, 600, dtype=F)
    inside = np.flatnonzero(field(np.stack([np.full(600, x, F), t, np.full(600, z, F)], 1)) < 0)
    return float(t[inside[0]])


def build():
    dome = pillow((SX, 0.044, 0.070), (0.070, 0.054, 0.084), 2.3)
    back = leg_tube([(0.020, 0.058, 0.064, -0.006, 0.006), (0.060, 0.055, 0.060, -0.004, 0.003), (0.094, 0.053, 0.056, -0.002, 0.001)], 2.3, 0.010)
    foot_ = slab(footprint(0.071, 0.064, 0.114), 0.0, 0.028, 0.010)
    whole = both(fuse(dome, back, foot_, k=0.022), above(0.0), k=0.002)
    tops = [(SX + x, top_of(whole, SX + x, z), z) for x, z in HOLES]
    upper = cut(whole, *[ball((x, y + 0.002, z), (0.0115, 0.020, 0.0115)) for x, y, z in tops], k=0.003)
    plugs = both(fuse(*[rod((x, y - 0.02, z), (x, y, z), 0.0125) for x, y, z in tops]), grow(whole, -0.007))
    cx, cz, y = LEG_X + 0.003, -0.004, 0.074
    pts = []
    t = np.linspace(0.12, 0.0, 600)
    for a in np.linspace(-0.15, np.pi + 0.15, 11):
        d = np.array([np.cos(a), 0, -np.sin(a)])
        c = np.array([cx, y, cz])
        ray = (c + t[:, None] * d).astype(F)
        pts.append(c + (t[np.flatnonzero(whole(ray) < 0)[0]] + 0.004) * d)
    strap_ = strand(pts, 0.012, 0.0075, out=(cx, y, cz), steps=26, tip=0.9)
    buttons = fuse(ball(pts[0], (0.011, 0.015, 0.015)), ball(pts[-1], (0.011, 0.015, 0.015)))
    return both_feet((upper, "primary", "rubber", 600, {"name": "upper", "voxel": 0.003}), (plugs, "dark", "rubber", 90, {"voxel": 0.003}), (fuse(strap_, buttons, k=0.003), "secondary", "rubber", 240, {"voxel": 0.003}))
