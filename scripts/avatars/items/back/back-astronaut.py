"""A toy astronaut that floats behind the left shoulder and waves. No strap and no string: it's just there."""
from _shared import *

AT, TILT = (0.435, 0.790, -0.165), turn(x=6, y=14, z=-13)


def build():
    put = lambda f: move(f, AT, TILT)
    helmet = pillow((0, 0.062, 0), (0.074, 0.068, 0.068), 2.4)
    visor_at = pillow((0, 0.060, 0.030), (0.056, 0.047, 0.045), 2.5)
    rim = cut(both(grow(helmet, 0.007), grow(pillow((0, 0.060, 0.06), (0.056, 0.047, 0.08), 2.5), 0.009), k=0.006), pillow((0, 0.060, 0.06), (0.053, 0.044, 0.10), 2.5), grow(helmet, -0.012))
    suit = fuse(pillow((0, -0.036, 0), (0.049, 0.050, 0.041), 2.4),
                rod((-0.036, -0.020, 0), (-0.082, -0.048, 0.016), 0.021, 0.025),          # an arm that hangs
                rod((0.036, -0.014, 0), (0.088, 0.022, 0.012), 0.021, 0.025),            # one that waves
                rod((-0.024, -0.070, 0), (-0.034, -0.116, 0.012), 0.025, 0.030),
                rod((0.024, -0.070, 0), (0.040, -0.108, -0.016), 0.025, 0.030), k=0.014)
    glint = move(rod((-0.028, 0.080, 0), (-0.014, 0.088, 0), 0.0065), (0, 0, 0.068))
    pack_ = pillow((0, -0.024, -0.052), (0.044, 0.052, 0.030), 3.0)
    belt = cut(band(pillow((0, -0.036, 0), (0.049, 0.050, 0.041), 2.4), -0.062, -0.044, 0.006))
    return Item({"full": [
        Piece(put(helmet), "primary", "vinyl", 380, BACK, voxel=0.0036), Piece(put(visor_at), "glass", "glass", 220, BACK, voxel=0.0034), Piece(put(rim), "gold", "metal", 200, BACK, voxel=0.003),
        Piece(put(glint), "white", "vinyl", 40, BACK, voxel=0.0024), Piece(put(suit), "primary", "vinyl", 760, BACK, voxel=0.0036),
        Piece(put(pack_), "secondary", "vinyl", 200, BACK, voxel=0.0036), Piece(put(belt), "secondary", "vinyl", 160, BACK, voxel=0.003),
    ]}, around=[])
