"""What several shoes share: both feet at once, soles of any height with treads, and things that lie on the leather."""
from kit.cloth import *

SX, SZ = float(SHOE[0]), float(SHOE[2])
LEFT, RIGHT = all_on("footL"), all_on("footR")


def both_feet(*pieces, **how):
    """The left shoe's pieces as (field, paint, finish, triangles[, more]) make both, each on its own foot."""
    return Item({"full": [Piece(side(field), paint, finish, tris, bone, **(more[0] if more else {})) for side, bone in ((lambda f: f, LEFT), (mirror, RIGHT)) for field, paint, finish, tris, *more in pieces]}, hides=["foot"], around=[legs], **how)


def slab(flat, low=0.0, high=0.036, r=0.009, out=None, most=0.12):
    """A sole whose lower and upper side are numbers or functions of (x, z), in the shoe's own place, like its outline. `out(y)` makes it wider."""
    at = lambda h, x, z: h(x, z) if callable(h) else F(h)

    def f(p):
        x, y, z = p[:, 0] - F(SX), p[:, 1], p[:, 2] - F(SZ)
        d = flat(x, z) + F(r) - (out(y) if out else 0)
        c = np.maximum(at(low, x, z) - y, y - at(high, x, z)) + F(r)
        return (np.minimum(np.maximum(d, c), 0) + np.hypot(np.maximum(d, 0), np.maximum(c, 0)) - F(r)).astype(F)
    return Field(f, v(SX + flat.low[0] - 0.02, -0.004, SZ + flat.low[1] - 0.02), v(SX + flat.high[0] + 0.02, most, SZ + flat.high[1] + 0.02))


def treads(sole_, places, high=0.014, wide=0.011):
    """Gaps between the lugs under a sole, at these places from the heel to the toe."""
    return cut(sole_, *[box((SX, high / 2 - 0.02, SZ + z), (0.4, high + 0.04, wide), 0.004) for z in places], k=0.003)


def panel(upper, points, by=0.005, r=0.006, k=0.005, outer=False):
    """A piece of leather that lies on both sides of a shoe (or only the outer one): its outline is (z, y) as seen from the side."""
    flat = outline(points, r)
    where = Field(lambda p: np.maximum(flat(p[:, 2], p[:, 1]), F(SX) - p[:, 0] if outer else F(-1)), v(-BIG, flat.low[1], flat.low[0]), v(BIG, flat.high[1], flat.high[0]))
    return both(grow(upper, by), where, k=k)


def welt(upper, y, by=0.006, high=0.009):
    """A thick edge where the leather meets the sole."""
    return both(grow(upper, by), box((0, y, 0), (BIG, high, BIG), 0.003), k=0.004)


def collar_ring(y, r=0.047, small=0.010, tilt=0):
    """A padded edge around the ankle."""
    return ring((LEG_X + 0.001, y, -0.002), r, small, turn(x=tilt))


def last(high, shaft=0.055, toe=(0.063, 0.046, 0.076), z=0.072, square=2.4, instep=None, k=0.035):
    """The upper of a shoe: a round toe that rises to a shaft around the bare shin, so it's closed on top. `instep` adds the slope of a boot's tongue."""
    return fuse(pillow((SX, toe[1], z), toe, square), leg_tube([(0.026, 0.058, 0.066, -0.004, 0.006), (high - 0.040, shaft + 0.002, shaft + 0.006, -0.004, 0.003), (high, shaft, shaft + 0.002, -0.002, 0.001)], 2.3, 0.010),
                rod((SX - 0.003, high - 0.050, 0.014), (SX, 0.048, z + 0.020), instep, instep * 0.95) if instep else None, k=k)


def strap(upper, z, y, tilt=50, wide=0.011, by=0.008, reach=0.034, low=0.05, k=0.005):
    """A fat lace or strap that lies on the slope of a shoe, through (y, z). `tilt` is how steep the slope is there. `reach` is half its length, seen from the front."""
    a, e = np.radians(tilt), F(min(wide, 0.007))
    c, s = F(np.cos(a)), F(np.sin(a))

    def f(px, py, pz):
        u, w = np.abs((pz - z) * c - (py - y) * s) - F(wide) + e, np.abs(px - SX) - F(reach) + e
        flat = np.minimum(np.maximum(u, w), 0) + np.hypot(np.maximum(u, 0), np.maximum(w, 0)) - e
        return np.maximum(flat, np.maximum(F(low) - py, F(z - 0.06) - pz))
    where = free(f, v(-BIG, -BIG, -BIG), v(BIG, BIG, BIG))
    return both(grow(upper, by), where, k=k)


def cross_laces(upper, rows, wide=0.026, r=0.0070):
    """Fat cords that cross each other from row to row (their z)."""
    def on(x, z):
        t = np.linspace(0.19, 0.02, 700, dtype=F)
        inside = np.flatnonzero(upper(np.stack([np.full(700, SX + x, F), t, np.full(700, z, F)], 1)) < 0)
        return (SX + x, (float(t[inside[0]]) if len(inside) else 0.05) + r * 0.35, z)
    return fuse(*[strand([on(-s * wide, a), on(-s * wide * 0.5, a + (b - a) * 0.25), on(0, (a + b) / 2), on(s * wide * 0.5, a + (b - a) * 0.75), on(s * wide, b)], r, steps=11, tip=0.9) for a, b in zip(rows, rows[1:]) for s in (-1, 1)], k=0.002)
