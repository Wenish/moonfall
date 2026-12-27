from _shared import *


def build():
    # looks up to one side, one eye larger under a high brow, the mouth pushed over
    return face_item(eye(1, w=0.0260, h=0.0480, y=EYE_Y + 0.002, look=(0.003, 0.004)), eye(-1, w=0.0205, h=0.0340, y=EYE_Y - 0.006, look=(0.011, 0.004)),
                     low_brow(1, y=0.004, lean=-0.004, bow=0.012, thick=0.0068), drawn([(-0.017, -0.003), (0, -0.004), (0.016, 0.005)], x=0.022, line=0.0058))
