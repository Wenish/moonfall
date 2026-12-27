from _shared import *


def build():
    # eyes wide open, with a large light in each, and a tall mouth
    return face_item(both_sides(eye, w=0.0265, h=0.0510, y=EYE_Y + 0.004), open_mouth(0.0170, 0.0240, y=MOUTH_Y - 0.010))
