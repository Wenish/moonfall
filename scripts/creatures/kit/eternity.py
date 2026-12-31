"""Vault geometry, ordered motion and shipyards for Echoes of Eternity."""
from .anatomy import *

IRON, INKSTONE, BONE, GOLD = 0x514960, 0x262033, 0xDDCBAB, 0xC57929
FLARE, HEAT, ROSE, TIDE = 0xFFD65B, 0xFF531A, 0xC22E40, 0x2EF4D9
PAIR = (-1, 1)


def drift(speed, phase=0):
    """Rigid motion for pieces suspended on the same field."""
    return dict(mode="hover", follow=lambda p: speed, phase=phase)


def orbit(speed):
    return dict(mode="orbit", follow=lambda p: speed)


def hoop(r, width, depth, color, n=16, start=0, end=TAU):
    """An annular channel on the XY plane, open arcs have solid end faces."""
    angles = np.linspace(start, end, n + 1)
    rings = np.array([[(np.sin(a) * radius, np.cos(a) * radius, z)
                       for radius, z in ((r, depth), (r - width, depth),
                                         (r - width, -depth), (r, -depth))]
                      for a in angles])
    v, f = grid(rings, end - start < TAU)
    return Mesh(v, f, color)


def rod(a, b, r, color, taper=1, sides=5):
    return block([(*a, r), (*b, r * taper)], color, sides=sides, cap=(0, 0))


def tower(x, y, z, h, w, color):
    return box((x, y + h / 2, z), (w, h, w), shades(color), taper=0.66)


def claw(c, label, root, joint, heel, foot, r, trim=HEAT):
    """A hydraulic leg with two stages and a digging shoe."""
    c.add(label + " ram", rod(root, joint, r, IRON, 1.16), rod(joint, heel, r*.57, INKSTONE),
          rod(heel, foot, r*.64, IRON, 1.3), mat="metal", rough=.03)
    c.add(label + " shoe", box(foot, (r*2.1, r*1.16, r*2.4), IRON, taper=.72),
          block([(*joint, r*1.25), (*(vec(joint)*.3 + vec(heel)*.7), r*.75)], INKSTONE,
                sides=5, cap=(.32, 0)), mat="ceramic", rough=.035)
    c.add(label + " seam", rod(vec(joint)*.32 + vec(heel)*.68, vec(joint)*.22 + vec(heel)*.78,
                                r*.84, trim), mat="glow", glow=.64)
