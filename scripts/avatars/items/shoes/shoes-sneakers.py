"""Golden reference B: low, with a seam over the toes and two fat laces."""
from kit.cloth import *


def build():
    whole = shoe(0.100)
    line = lambda x, y, z: z - 0.112 - (y - 0.05) * 0.4 + ((np.abs(x) - SHOE[0]) / 0.06) ** 2 * 0.020
    upper = groove(cut(whole, shoe_hole(0.100), k=0.006), line, 0.003)
    return Item({"full": [p for side, field in (("L", lambda f: f), ("R", mirror)) for p in (
        Piece(field(upper), "primary", "cloth", 360, all_on(f"foot{side}"), shade=seam(line), name="upper"),
        Piece(field(sole(footprint(), 0.0, 0.036, 0.010)), "secondary", "rubber", 220, all_on(f"foot{side}")),
        Piece(field(fuse(shoe_bar(whole, 0.028), shoe_bar(whole, 0.054))), "accent", "rubber", 150, all_on(f"foot{side}"), voxel=0.0028),
        Piece(field(both(grow(shoe_hole(0.096), 0.001), below(0.092))), "dark", "cloth", 40, all_on(f"foot{side}"), hidden=False),
    )]}, hides=["foot"], around=[legs])
