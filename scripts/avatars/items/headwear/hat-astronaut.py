"""An astronaut's helmet: a big round shell, wide open in front, with a fat frame around the face."""
from _shared import *

AT = v(0, 0.790, -0.004)


def build():
    outside = pillow(AT, (0.305, 0.292, 0.290), 2.25)
    room = pillow(AT, (0.262, 0.252, 0.250), 2.5)
    face = pillow((0, 0.765, 0.30), (0.216, 0.176, 0.22), 2.8)       # the opening
    shell_ = cut(both(outside, above(0.560), k=0.012), room, face, k=0.012)
    # a panel line around each ear
    panel = lambda x, y, z: np.hypot(y - 0.770, z + 0.030) - 0.098 + 1.0 * (np.abs(x) < 0.15)
    shell_ = groove(shell_, panel, 0.0045, 0.006)
    # the frame runs around the opening, on the shell
    t = np.linspace(0, 2 * np.pi, 20, endpoint=False)
    e = lambda c: np.sign(c) * np.abs(c) ** (2 / 2.8)
    x, y = 0.216 * e(np.sin(t)), 0.765 + 0.176 * e(np.cos(t))
    z = AT[2] + 0.290 * np.maximum(1e-3, 1 - np.abs(x / 0.305) ** 2.25 - np.abs((y - AT[1]) / 0.292) ** 2.25) ** (1 / 2.25)
    frame_ = strand(np.stack([x, y, z - 0.006], 1), 0.024, 0.024, out=AT, steps=60, closed=True)
    stripe = both(both(grow(outside, 0.012), box((0, 1.0, 0), (0.086, 0.90, 0.90), 0.01), k=0.005), above(0.62))
    stripe = cut(stripe, grow(outside, -0.012), grow(face, 0.004))
    ears = pair(move(lathe([(0, -0.03), (0.076, -0.03), (0.076, 0.014), (0.050, 0.018), (0.046, 0.034), (0, 0.034)], 0.010), (0.300, 0.770, -0.030), turn(z=-90)))
    base = loft([(0.548, 0.196, 0.186), (0.568, 0.206, 0.196), (0.592, 0.204, 0.194)], 2.2, 0.018)
    base = cut(base, loft([(0.50, 0.15, 0.14), (0.65, 0.17, 0.16)], 2.2, 0.004))
    return Item({"full": [Piece(shell_, "primary", "vinyl", 1020, head_only, seam(panel), name="shell"), Piece(frame_, "primary", "vinyl", 400, head_only, name="frame"),
                          Piece(stripe, "secondary", "vinyl", 260, head_only, voxel=0.0032, name="stripe"), Piece(ears, "accent", "rubber", 260, head_only, name="ears"),
                          Piece(base, "accent", "rubber", 200, head_only, name="base")]}, about={"fit": "all"})
