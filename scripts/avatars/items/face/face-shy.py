from _shared import *


def build():
    # small eyes that look down and away, worried brows close over them, a mouth that wavers
    return face_item(both_sides(eye, w=0.0205, h=0.0330, y=EYE_Y - 0.014, look=(-0.012, -0.030)), both_sides(low_brow, y=-0.022, lean=0.008, wide=0.022),
                     drawn([(-0.024, 0.005), (-0.013, -0.005), (0.0, 0.004), (0.013, -0.005), (0.024, 0.005)], y=MOUTH_Y - 0.004, line=0.0050, tris=130))
