"""The bald character without clothes. Both bodies are this one: the game makes shoulders and waist narrower for the feminine one, with all clothes."""
from kit.body import *
from kit.mesh import Item, Piece
from kit.rig import head_only


def build():
    return Item({"full": [
        Piece(head, "skin", "skin", 620, head_only, region=True, hidden=False),
        Piece(trunk, "skin", "skin", 260, region=True, hidden=False),
        Piece(arms, "skin", "skin", 640, region=True, hidden=False),
        Piece(legs, "skin", "skin", 520, region=True, hidden=False),
    ]}, around=[everything])
