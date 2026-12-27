from _shared import *


def build():
    # a wink and a laugh
    return face_item(eye(-1), arch(1, bow=0.029, wide=0.031), laugh(wide=0.037, high=0.042, x=0.004, y=MOUTH_Y - 0.002))
