from kit.cloth import *


def build():
    x = float(SHOE[0])
    upper = fuse(pillow((x, 0.040, 0.050), (0.056, 0.043, 0.064), 2.4), pillow((x, 0.052, -0.002), (0.049, 0.052, 0.056), 2.4), leg_tube([(0.050, 0.050, 0.056), (0.104, 0.047, 0.050), (0.120, 0.045, 0.047)], r=0.008), k=0.030)
    toe = both(grow(upper, 0.0035), pillow((x, 0.030, 0.103), (0.060, 0.040, 0.043), 2.2), k=0.004)
    rim = grow(sole(footprint(), 0.0, 0.026, 0.009), 0.0)
    laces = [shoe_bar(upper, at, wide, 0.0066, 0.006) for at, wide in (((0.078, 0.076), 0.028), ((0.100, 0.050), 0.028))]
    return Item({"full": [
        Piece(pair(upper), "primary", "cloth", 760, name="upper"), Piece(pair(toe), "secondary", "rubber", 260), Piece(pair(rim), "secondary", "rubber", 420), Piece(pair(fuse(*laces)), "accent", "rubber", 260, voxel=0.0026),
    ]}, hides=["foot"], around=[legs])
