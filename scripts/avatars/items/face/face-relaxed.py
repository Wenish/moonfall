from _shared import *


def build():
    # eyes closed downwards, like a cat in the sun
    return face_item(both_sides(arch, bow=-0.022, wide=0.031, y=EYE_Y - 0.008), smile(wide=0.028, deep=0.017, line=0.0054))
