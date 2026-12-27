from _shared import *


def build():
    # flat lids and a flat mouth
    return face_item(both_sides(half_eye, lid=0.55, over=0.013, thick=0.0085), drawn([(-0.026, 0), (0, 0), (0.026, 0)], line=0.0060))
