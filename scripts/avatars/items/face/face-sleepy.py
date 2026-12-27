from _shared import *


def build():
    # eyes half shut under heavy lids, and a yawn
    return face_item(both_sides(half_eye, lid=0.02, lean=0.005, bow=0.004, w=0.0245, y=EYE_Y - 0.006, over=0.004, thick=0.0072, shine=False), open_mouth(0.0200, 0.0190, y=MOUTH_Y - 0.010))
