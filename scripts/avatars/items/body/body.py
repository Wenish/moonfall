"""The bald character without clothes. Both bodies are this one: the game makes shoulders and waist narrower for the feminine one, with all clothes."""
from kit.body import *
from kit.mesh import Item, Piece
from kit.rig import arm_weights, head_only


def build():
    return Item({"full": [
        Piece(head, "skin", "skin", 620, head_only, region="body", hidden=False),
        Piece(trunk, "skin", "skin", 460, region="body", hidden=False),
        Piece(arms, "skin", "skin", 640, arm_weights, region="arms", hidden=False),
        Piece(legs, "skin", "skin", 520, region="body", hidden=False),
    ]}, around=[everything])
