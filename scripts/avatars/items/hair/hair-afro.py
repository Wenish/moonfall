"""A curly afro: one huge round cloud, twice as wide as the face, made of broad soft curls."""
from kit.hair import *
from kit.body import HAT_TILT

MIDDLE, R = np.array([0, 0.865, -0.030]), np.array([0.325, 0.300, 0.290])


def build():
    count, curls = 54, []
    for i in range(count):
        # evenly over a ball, each a little different
        y = 1 - 2 * (i + 0.5) / count
        a = i * 2.39996 + 0.4
        way = np.array([np.sin(a) * np.sqrt(1 - y * y), y, np.cos(a) * np.sqrt(1 - y * y)])
        size = 0.084 + 0.010 * np.sin(i * 2.3)
        curls.append(ball(MIDDLE + way * (R - 0.060), size))
    cloud = fuse(ball(MIDDLE, R - 0.012), fuse(*curls, k=0.012), k=0.008)
    # smaller ones along the nape and the cheeks, so it's closed behind
    edge = [ball(on_head(t, up, 0.020), 0.058) for t, up in ((180, -31), (156, -31), (-156, -31), (133, -30), (-133, -30), (111, -26), (-111, -26), (90, -20), (-90, -20), (168, -14), (-168, -14), (145, -12), (-145, -12), (121, -9), (-121, -9), (82, -4), (-82, -4))]
    cloud = fuse(cloud, cap(0.046, front=20, side=-24, nape=-36, temple=66), fuse(*edge, k=0.010), k=0.010)
    # open for the face
    window = pillow((0, 0.610, 0.260), (0.196, 0.262, 0.262), 3.4)
    cloud = cut(cloud, window, k=0.036)
    whole = cut(cloud, grow(head, 0.0015), k=0.004)
    # under a hat it's squeezed out below the band, round on top too
    band = half((0, HAT_Y - 0.030, 0), (0, -np.cos(np.radians(HAT_TILT)), np.sin(np.radians(HAT_TILT))))
    puffs = both(cut(whole, band, k=0.080), grow(head, 0.100), k=0.040)
    return hair_item([Piece(whole, "primary", "hair", 3000, head_only, name="hair", hidden=False)],
                     hat=[Piece(fuse(under_hat(cut(cap(0.030, front=20, side=-24, nape=-36, temple=66), grow(head, 0.0015))), puffs, k=0.012), "primary", "hair", 2200, head_only, name="hair", hidden=False)])
