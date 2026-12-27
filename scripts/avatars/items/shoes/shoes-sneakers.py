from kit.cloth import *


def build():
    x = float(SHOE[0])
    upper = fuse(pillow((x, 0.038, 0.050), (0.056, 0.043, 0.064), 2.4), pillow((x, 0.046, -0.004), (0.050, 0.046, 0.056), 2.5), k=0.034)
    lip = move(ring((0, 0, 0), 0.041, 0.010), (x - 0.002, 0.086, -0.010), turn(x=-10))
    rim = sole(footprint(), 0.0, 0.028, 0.010)
    laces = [shoe_bar(upper, at, wide, 0.0066, 0.006) for at, wide in (((0.083, 0.044), 0.028), ((0.074, 0.074), 0.028))]
    return Item({"full": [
        Piece(pair(fuse(upper, lip, k=0.014)), "primary", "cloth", 760, name="upper"), Piece(pair(rim), "secondary", "rubber", 440), Piece(pair(fuse(*laces)), "accent", "rubber", 240, voxel=0.0026),
    ]}, hides=["foot"], around=[legs])
