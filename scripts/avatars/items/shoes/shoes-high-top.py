"""Golden reference A: the measure for shoes. A thick, straight sole, a cap over the toes, two fat laces."""
from kit.cloth import *


def build():
    x = float(SHOE[0])
    whole = shoe(0.116)
    toe = both(grow(whole, 0.0055), pillow((x, 0.036, 0.158), (0.080, 0.044, 0.050), 2.3), k=0.005)
    on = all_on
    return Item({"full": [p for side, field in (("L", lambda f: f), ("R", mirror)) for p in (
        Piece(field(whole), "primary", "cloth", 330, on(f"foot{side}"), name="upper"), Piece(field(toe), "secondary", "rubber", 130, on(f"foot{side}")),
        Piece(field(sole(footprint(), 0.0, 0.036, 0.010)), "secondary", "rubber", 220, on(f"foot{side}")),
        Piece(field(fuse(shoe_bar(whole, 0.030), shoe_bar(whole, 0.058))), "accent", "rubber", 150, on(f"foot{side}"), voxel=0.0028),
    )]}, hides=["foot"], around=[legs])
