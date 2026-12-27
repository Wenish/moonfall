"""What several faces need beyond kit/face.py: eyes under a lid, brows low enough to be seen under bangs, and drawn mouths."""
import numpy as np
from kit.face import *
from kit.face import _line, _on

_bone = lambda side: "eyeL" if side > 0 else "eyeR"


def half_eye(side, lid=0.45, lean=0.0, bow=0.0, w=0.0225, h=0.0470, x=EYE_X, y=EYE_Y, look=(0, 0), over=0.008, thick=0.0062, shine=True):
    """An eye under a lid: a thick line, `bow` bends its ends down. `lid` is how high it is, from -1 to 1 of the eye's half height. `lean` below 0 is stern (its inner end lower)."""
    t = np.linspace(0, 2 * np.pi, 44, endpoint=False)
    c, s = np.cos(t), np.sin(t)
    px, py = np.sign(c) * np.abs(c) ** 0.8 * w, np.sign(s) * np.abs(s) ** 0.8 * h
    edge = lambda x: h * lid + side * -lean * x / w - bow * (x / w) ** 2
    py = np.minimum(py, edge(px))
    far, bone = w + over, _bone(side)
    out = [_on(outline(np.stack([px, py], 1)), (side * x, y), "ink", "eye", 90, 0.0060, bone, "eye"),
           _on(_line([(u * far, edge(u * far)) for u in (-1, -0.5, 0, 0.5, 1)], thick), (side * x, y), "ink", "eye", 70, 0.0074, bone, "lid")]
    if shine:
        out.append(_on(_oval_of(w * 0.36, w * 0.42), (side * x + w * 0.26 + look[0], y + h * lid - 0.0205 + look[1]), "white", "glow", 24, 0.0092, bone, "shine", 0.0016))
    return out


def _oval_of(w, h):
    t = np.linspace(0, 2 * np.pi, 24, endpoint=False)
    return outline(np.stack([np.cos(t) * w, np.sin(t) * h], 1))


def arch(side, bow=0.026, wide=0.031, line=0.0070, x=EYE_X, y=EYE_Y, lean=0.0):
    """A closed eye as a round bow: up is a laughing one, a `bow` below 0 one that rests."""
    t = np.linspace(np.pi - 0.12, 0.12, 9)
    points = [(np.cos(a) * wide, bow * (np.sin(a) - 0.5) + side * lean * np.cos(a)) for a in t]
    return [_on(_line(points, line), (side * x, y), "ink", "eye", 100, 0.0056, "head", "shut")]


def low_brow(side, y=0.0, lean=0.0, wide=0.026, bow=0.004, thick=0.0062, x=EYE_X):
    """A brow close over the eye. `y` is from the eye's upper edge, `lean` above 0 is worried."""
    return [_on(_line([(-side * wide, lean), (0, bow), (side * wide, -lean)], thick), (side * x, EYE_Y + 0.060 + y), "brow", "hair", 56, 0.0056, "head", "brow")]


def drawn(points, line=0.0052, x=0.0, y=MOUTH_Y, tris=110):
    """A mouth that's one line through these points."""
    return [_on(_line(points, line), (x, y), "ink", "eye", tris, 0.0046, "head", "mouth", 0.0018)]


def open_mouth(w, h, y=MOUTH_Y):
    """A round, open mouth."""
    return [_on(_oval_of(w, h), (0, y), "mouth", "eye", 110, 0.0048, "head", "mouth", 0.0018)]
