"""Closed hats are modeled around their own middle: y is 0 on the band's plane and up through the hat, z looks to the front.
`worn` puts them on the head, where that plane rises to the front."""
from kit.cloth import *
from kit.body import HAT_TILT, HAT_Y, over_hat_line
from kit.rig import HEAD, head_only

PLACE = turn(x=-HAT_TILT)


def worn(field):
    return move(field, (0, HAT_Y, 0), PLACE)


def holds(field, room=0.012):
    """Stops when hair under the hat would come through: `field` is all that covers it, around its own middle."""
    a, b = np.meshgrid(np.radians(np.arange(0, 360, 6)), np.radians(np.arange(10, 90, 5)))
    way = np.stack([np.sin(a) * np.cos(b), np.sin(b), np.cos(a) * np.cos(b)], -1).reshape(-1, 3).astype(F)
    r = np.full(len(way), 0.2, F)
    for _ in range(12):
        r -= head(HEAD + way * r[:, None])
    p = HEAD + way * (r + F(room))[:, None]
    p = p[over_hat_line(p) > 0.006]
    out = worn(field)(p)
    if out.max() > 0:
        raise ValueError(f"the head comes through at {p[out.argmax()]} by {out.max():.3f}")


def part(field, paint="primary", tris=600, finish="cloth", line=None, **how):
    """One piece of a closed hat. `line` is where it's sewn, around the hat's own middle."""
    if line is not None:
        how["shade"] = _placed(seam(line))
    return Piece(worn(field), paint, finish, tris, head_only, **how)


def _placed(f):
    def g(x, y, z):
        q = (np.stack([x, y, z], 1) - v(0, HAT_Y, 0)) @ PLACE
        return f(q[:, 0], q[:, 1], q[:, 2])
    return g


def closed(*pieces, **about):
    """`ear=0` when a brim hangs down in front of the ears: headphones go under it, instead of being moved out around it."""
    return Item({"full": list(pieces)}, around=[head], about={"fit": "closed", **about})


def dome(wide=0.268, high=0.200, deep=0.250, square=2.5, low=-0.006, z=-0.004, r=0.010):
    """A round crown that goes straight up from the band."""
    return both(pillow((0, 0, z), (wide, high, deep), square), below_up(low), k=r)


def below_up(low):
    """Everything over a height."""
    return half((0, low, 0), (0, -1, 0))


def spun(field, degrees):
    """Turned around the hat's middle."""
    return move(field, by=turn(y=degrees))


def on_side(surface, flat, turned, y, raised=0.007, **how):
    """`on_surface` anywhere around the hat: 0 is the front, 90 its left."""
    return spun(on_surface(spun(surface, -turned), flat, (0, y), raised, **how), turned)


def flat_brim(wide, deep, thick, lift, z=0.0, margin=0.07, r=0.009):
    """A thick oval disc, bent up by `lift(x, z)`."""
    disc = lathe([(0, -thick / 2 + r), (wide - r, -thick / 2 + r), (wide - r, thick / 2 - r), (0, thick / 2 - r)], r, deep / wide)
    return bent(move(disc, (0, 0, z)), lambda x, y, zz: (x, y - lift(x, zz), zz), margin)


def visor(long=0.385, wide=0.215, thick=0.022, drop=0.055, dip=0.008):
    """The brim of a cap, to the front: round, and bent down at its sides."""
    line = smooth_line([(0, long), (wide * 0.60, long - 0.022), (wide * 0.97, long - 0.105), (wide * 0.98, 0.10), (0, 0.06), (-wide * 0.98, 0.10), (-wide * 0.97, long - 0.105), (-wide * 0.60, long - 0.022)], 40)
    lying = move(plate(outline(line), thick, thick * 0.46), (0, 0, 0), turn(x=90))
    # plate's y becomes z
    return bent(lying, lambda x, y, z: (x, y + (drop * np.minimum(np.abs(x) / wide, 1.2) ** 2 + dip) * smooth(0.245, 0.36, np.hypot(x, z * 1.06)), z), 0.06)


def cap_pieces(crown, brim, turned=0, brim_tris=420, crown_tris=900):
    """What every cap has: six sewn panels, a brim and a button."""
    def panels(x, y, z):
        a = np.degrees(np.arctan2(x, z)) % 60
        return np.minimum(a, 60 - a) * np.pi / 180 * np.hypot(x, z)
    # not over the forehead, where prints go
    front = lambda x, y, z: panels(x, y, z) + 0.05 * ((np.abs(np.degrees(np.arctan2(x, z))) < 20) & (y > 0))
    return [part(groove(crown, front, 0.0045, 0.006), "primary", crown_tris, line=front, name="crown"),
            part(spun(brim, turned), "secondary", brim_tris, name="visor")]
