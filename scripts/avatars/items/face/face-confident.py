from _shared import *


def build():
    # stern lids and a mouth that only goes up on one side
    return face_item(both_sides(half_eye, lid=0.42, lean=-0.008), drawn([(-0.026, -0.005), (-0.006, -0.008), (0.014, -0.002), (0.031, 0.015)], x=0.006, line=0.0056))
