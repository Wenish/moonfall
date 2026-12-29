"""A comet that flies towards the face, its tail sweeping back over the head. The effect starts at the end of the tail."""
from kit.hair import *

TAIL_END = (0.050, 0.026, 0.0)


def build():
    at = on_head(*CLIP, 0.006)
    by = frame(np.array([-0.10, 1, 0.1]), at - HEAD)
    head_ = (-0.026, -0.014)
    comet = move(plate(outline(star(0.027, 0.016), 0.006), 0.024, 0.010), (*head_, 0.003), turn(z=-12))
    comet = fuse(comet, ball((*head_, 0.006), (0.019, 0.019, 0.013)), k=0.006)
    front = np.tile((0.0, 0.0, 1.0), (4, 1))
    main = strand([(-0.020, -0.010, 0), (0.004, 0.002, 0), (0.028, 0.014, 0), TAIL_END], [0.020, 0.017, 0.012, 0.007], [0.011, 0.011, 0.010, 0.008], out=front, steps=16, tip=0.6)
    upper = strand([(-0.022, -0.004, -0.002), (-0.002, 0.018, -0.002), (0.018, 0.034, -0.002)], [0.011, 0.009, 0.006], [0.008, 0.008, 0.0065], out=front[:3], steps=10, tip=0.6)
    lower = strand([(-0.016, -0.018, -0.002), (0.010, -0.014, -0.002), (0.032, -0.006, -0.002)], [0.011, 0.009, 0.006], [0.008, 0.008, 0.0065], out=front[:3], steps=10, tip=0.6)
    tail = fuse(main, upper, lower, k=0.006)
    return Item({"full": [
        Piece(move(comet, at, by), "primary", "vinyl", 240, head_only, voxel=0.0026, name="comet"),
        Piece(move(tail, at, by), "secondary", "vinyl", 240, head_only, voxel=0.0026, name="tail"),
    ]}, around=[])
