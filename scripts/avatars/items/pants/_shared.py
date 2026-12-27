"""What several pants share: things that lie on a leg, and long, thick hems."""
from kit.cloth import *

SHORT_HIDES = ["hip", "thigh"]


def from_side(points, r=0.008, low=0.0, high=0.3):
    """An outline of (z, y) seen from the side, pushed through a leg from `low` to `high`."""
    flat = outline(points, r)
    return Field(lambda p: np.maximum(flat(p[:, 2], p[:, 1]), np.maximum(F(low) - p[:, 0], p[:, 0] - F(high))), v(low, flat.low[1], flat.low[0]), v(high, flat.high[1], flat.high[0]))


def lying(surface, where, by=0.005, k=0.005):
    """What of `where` lies on the surface, this thick, with a round edge."""
    return both(grow(surface, by), where, k=k)


def thread(surface, line, wide=0.0045, by=0.0042):
    """Thick stitching where `line(x, y, z)` is 0."""
    return lying(surface, free(lambda x, y, z: np.abs(line(x, y, z)) - wide, v(-BIG, -BIG, -BIG), v(BIG, BIG, BIG)), by, 0.004)


def thigh_only(p):
    """For shorts and stiff things at the knee: they stay on the thigh, so they don't fold when someone sits."""
    return leg_weights(np.stack([p[:, 0], np.maximum(p[:, 1], KNEE + 0.03), p[:, 2]], 1))


def shorts(leg, **how):
    """`trousers()` that end at the knee: all of a leg stays on the thigh, so its hem doesn't fold under when someone sits."""
    seat_, *legs_ = trousers(leg, **how)
    for piece in legs_:
        piece.weights = thigh_only
    return [seat_, *legs_]


def side_pocket(leg, z=0.0, y=0.200, wide=0.040, high=0.038, out=0.020):
    """A pocket that stands out at the outer side of a leg: (the bag, its flap)."""
    bag = lying(leg, from_side([(z - wide + 0.012, y - high + 0.012), (z + wide - 0.012, y - high + 0.012), (z + wide - 0.012, y + high - 0.012), (z - wide + 0.012, y + high - 0.012)], 0.012, 0.115), out, 0.014)
    flap = lying(leg, from_side([(z - wide + 0.004, y + 0.008), (z, y - 0.002), (z + wide - 0.004, y + 0.008), (z + wide - 0.004, y + high - 0.002), (z - wide + 0.004, y + high - 0.002)], 0.008, 0.112), out + 0.009, 0.010)
    return bag, flap
