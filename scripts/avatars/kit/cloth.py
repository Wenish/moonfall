"""What clothes are made from. Everything is solid: sleeves and hems are closed inside, so nothing shows from below or behind."""
import numpy as np
from .body import *
from .field import *
from .mesh import Item, Piece
from .rig import ANKLE, ARM, ELBOW, HAND, HIP, KNEE, LEG_X, NECK, SHOULDER, WRIST, all_on, along_arm, arm_weights, body_weights, leg_weights, on_arm, trunk_weights

UP = (0, 1, 0)


def loft(levels, square=2.4, r=0.010, x=0.0):
    """A soft tube around y, or around a line beside it: levels of (height, half width, half depth[, middle z[, middle x]]), from the bottom up."""
    lv = np.array([tuple(l) + (0, 0)[: 5 - len(l)] if len(l) < 5 else l for l in levels], float)
    ys, n = lv[:, 0], F(square)
    slope = [np.gradient(lv[:, k], ys) for k in range(1, 5)]

    def at(k, y):
        # smooth between the levels
        i = np.clip(np.searchsorted(ys, y) - 1, 0, len(ys) - 2)
        h = ys[i + 1] - ys[i]
        t = np.clip((y - ys[i]) / h, 0, 1)
        a, b, m, q = lv[i, k], lv[i + 1, k], slope[k - 1][i] * h, slope[k - 1][i + 1] * h
        return ((2 * t ** 3 - 3 * t ** 2 + 1) * a + (t ** 3 - 2 * t ** 2 + t) * m + (-2 * t ** 3 + 3 * t ** 2) * b + (t ** 3 - t ** 2) * q).astype(F)

    def f(p):
        y = p[:, 1]
        c = np.clip(y, ys[0], ys[-1])
        rx, rz, cz, cx = at(1, c), at(2, c), at(3, c), at(4, c)
        a, b = np.abs((p[:, 0] - x - cx) / rx) + F(1e-5), np.abs((p[:, 2] - cz) / rz) + F(1e-5)
        s = a ** n + b ** n
        k = s ** (1 / n)
        g = np.sqrt((a ** (n - 1) / rx) ** 2 + (b ** (n - 1) / rz) ** 2) * s ** (1 / n - 1)
        side = (k - 1) / np.maximum(g, F(1e-4)) * np.where(k < 1, np.minimum(1, k + F(0.35)), 1) + F(r)
        cap = np.maximum(ys[0] - y, y - ys[-1]).astype(F) + F(r)
        return np.minimum(np.maximum(side, cap), 0) + np.hypot(np.maximum(side, 0), np.maximum(cap, 0)) - F(r)
    wide, deep, cz, cx = lv[:, 1].max(), lv[:, 2].max(), lv[:, 3], lv[:, 4]
    return Field(f, v(x + cx.min() - wide, ys[0], cz.min() - deep), v(x + cx.max() + wide, ys[-1], cz.max() + deep))


def tube_on_arm(levels, flat=1.0, r=0.008):
    """The same as `loft`, along the arm: (distance from the shoulder, radius)."""
    if levels[0][0] < 0:
        # round where it goes into the shoulder, so no corner shows there
        (t, rad), rest = levels[0], levels[1:]
        levels = [(t - 0.018, rad * 0.35), (t - 0.006, rad * 0.78), (t + 0.012, rad), *[l for l in rest if l[0] > t + 0.012]]
    lv = sorted((-t, rad, rad * flat) for t, rad in levels)
    return move(loft(lv, 2.1, r), SHOULDER, frame(-ARM, (0, 0, 1)))


def leg_tube(levels, square=2.2, r=0.010):
    """The left leg of pants: (height, half width, half depth[, z[, how much further out]])."""
    return loft(levels, square, r, x=LEG_X)


def ribs(field, count, depth=0.0022, around=(0, 0), only=None):
    """Knitted ribs that run up and down around a middle (x, z)."""
    def f(x, y, z):
        a = np.arctan2(x - around[0], z - around[1])
        d = depth * np.cos(a * count)
        return d if only is None else d * only(x, y, z)
    return rough(field, f, depth)


def on_surface(surface, flat, at, raised=0.005, turned=0.0, deep=0.006, back=False, size=1.0):
    """Something flat laid on a curved surface, like a print or a pocket. `flat` is an outline, `at` its (x, y). It looks to the front."""
    c, s, ox, oy = np.cos(np.radians(turned)), np.sin(np.radians(turned)), F(at[0]), F(at[1])
    sign = -1 if back else 1

    def f(p):
        x, y = (p[:, 0] * sign - ox) / F(size), (p[:, 1] - oy) / F(size)
        d = flat((x * c + y * s).astype(F), (-x * s + y * c).astype(F)) * F(size)
        near = np.where(p[:, 2] * sign < 0, F(0.05), F(-1))
        skin = surface(p)
        e = F(raised * 0.55)
        a, b = d + e, skin - F(raised) + e
        lid = np.minimum(np.maximum(a, b), 0) + np.hypot(np.maximum(a, 0), np.maximum(b, 0)) - e
        return np.maximum(np.maximum(lid, -skin - F(deep)), near)
    m = max(np.abs(flat.low).max(), np.abs(flat.high).max()) * size * 1.42
    low, high = surface.low.copy() - raised, surface.high.copy() + raised
    cx = at[0] * sign
    low[:2], high[:2] = np.maximum(low[:2], (cx - m, at[1] - m)), np.minimum(high[:2], (cx + m, at[1] + m))
    if back: high[2] = 0
    else: low[2] = 0
    return Field(f, low, high)


def band(field, low, high, raised=0.006, deep=0.010):
    """A stripe around something between two heights."""
    return cut(both(grow(field, raised), box((0, (low + high) / 2, 0), (2, high - low, 2), 0.004), k=0.004), grow(field, -deep))


def seam(*lines, wide=0.004):
    """For `shade`: dark along these places. Each is a function of (x, y, z) that's 0 on the line."""
    return lambda x, y, z: np.max([np.exp(-(l(x, y, z) / wide) ** 2) for l in lines], 0)


square = lambda w, h, r: outline([(-w / 2 + r, -h / 2 + r), (w / 2 - r, -h / 2 + r), (w / 2 - r, h / 2 - r), (-w / 2 + r, h / 2 - r)], r)


def groove(field, line, depth=0.0035, wide=0.004):
    """A seam pressed into something, where `line(x, y, z)` is 0. Give the piece `shade=seam(line)` too."""
    return rough(field, lambda x, y, z: -depth * np.exp(-(line(x, y, z) / wide) ** 2), depth)


def sides(field, paint="primary", finish="cloth", tris=400, weights=arm_weights, **how):
    """The same piece on the left and on the right, each by itself: sleeves, cuffs, legs, shoes."""
    return [Piece(f, paint, finish, tris, weights, **how) for f in (field, mirror(field))]


# ---------------------------------------------------------------- tops
#
# Clothes hang on guests like a bell on a stick: narrow at the shoulders, widest at the hem, and well away from the body. Trunk and
# sleeves are pieces of their own that press against each other, so there's a real seam at the shoulder, and arms turn freely.

def trunk_of(hem=0.298, wide=0.158, deep=0.126, neck=0.066, top=0.556, chest=0.120, r=0.014):
    """The trunk of a top, a trapezoid that gets wider down to the hem. `chest` is half its width under the arms."""
    return loft([(hem, wide, deep), (hem + 0.05, wide - 0.004, deep - 0.002), (0.42, chest + 0.014, deep - 0.012), (0.475, chest, 0.098), (0.512, chest - 0.016, 0.086), (0.536, chest - 0.036, 0.076), (top, neck, neck - 0.002)], 2.5, r)


def sleeve(end=0.100, start_r=0.050, end_r=0.074, r=0.012, flat=0.98):
    """A sleeve like a cone, from the shoulder to `end` along the arm, wider and wider. The left one."""
    return tube_on_arm([(-0.020, start_r), (0.030, start_r + (end_r - start_r) * 0.45), (end - 0.02, end_r - 0.001), (end, end_r)], flat, r)


def open_sleeve(end=0.100, start_r=0.050, end_r=0.074, thick=0.013, deep=0.022):
    """A short sleeve: a thick edge, and dark inside, where the thinner arm comes out."""
    whole = sleeve(end, start_r, end_r)
    return cut(whole, tube_on_arm([(end - deep, end_r - thick - 0.003), (end + 0.03, end_r - thick)], 0.98, 0.006), k=0.006)


def puffy_sleeve(end=0.122, start_r=0.050, bulge=0.080, end_r=0.058):
    """A long sleeve that falls over its cuff."""
    return tube_on_arm([(-0.020, start_r), (0.030, start_r + (bulge - start_r) * 0.50), (end - 0.034, bulge), (end - 0.012, bulge - 0.004), (end, end_r)], 0.98, 0.014)


def cuff(start=0.112, end=0.150, r=0.060, ribbed=False):
    """A thick ring of cloth around the wrist."""
    c = tube_on_arm([(start, r - 0.003), ((start + end) / 2, r), (end, r - 0.002)], 1.0, 0.010)
    if not ribbed:
        return c
    side = np.cross(ARM, (0, 0, 1)); side = (side / np.linalg.norm(side)).astype(F); other = np.cross(ARM, side).astype(F)

    def f(x, y, z):
        q = np.stack([x, y, z], 1) - SHOULDER
        return 0.0026 * np.cos(np.arctan2(q @ side, q @ other) * 16)
    return rough(c, f, 0.0026)


def waistband(hem=0.290, wide=0.152, deep=0.121, high=0.036, ribbed=False):
    """The thick band a hoodie, sweater or jacket ends with."""
    b = loft([(hem, wide - 0.003, deep - 0.003), (hem + high / 2, wide, deep), (hem + high, wide - 0.003, deep - 0.003)], 2.5, 0.011)
    return ribs(b, 34, 0.0028) if ribbed else b


def collar(y=0.550, big=0.066, small=0.013, tilt=9, flat=1.0):
    """A thick ring around the neck."""
    return ring((0, y, 0.002), big, small, turn(x=tilt), flat)


def hem_line(y, up=0.020):
    """The stitching over a hem, for `groove` and `seam`."""
    return lambda x, yy, z: yy - y - up


def sleeve_line(end, up=0.020):
    """The same on a sleeve."""
    return lambda x, y, z: along_arm(np.stack([x, y, z], 1)) - end + up


TOP_HIDES = ["torso", "upperArm"]
LONG_HIDES = ["torso", "upperArm", "foreArm"]


def shirt(paint="primary", sleeves="primary", hem=0.298, end=0.100, **how):
    """All pieces of a T-shirt but its collar: (pieces, the trunk's shape to put a print on)."""
    trunk_ = groove(trunk_of(hem, **how), hem_line(hem))
    arm_ = groove(open_sleeve(end), sleeve_line(end))
    return [Piece(trunk_, paint, "cloth", 800, trunk_weights, shade=seam(hem_line(hem)), name="trunk"), *sides(arm_, sleeves, tris=330, shade=seam(sleeve_line(end)))], trunk_


def hood(big=1.0):
    """A hood that lies open on the shoulders: a fat roll around the neck that meets in a V in front, and its bag behind. (hood, its inside)"""
    line = np.array([(0.0, 0.516, 0.108), (0.058, 0.548, 0.096), (0.110, 0.582, 0.036), (0.108, 0.598, -0.045), (0.058, 0.604, -0.104), (0, 0.605, -0.118), (-0.058, 0.604, -0.104), (-0.108, 0.598, -0.045), (-0.110, 0.582, 0.036), (-0.058, 0.548, 0.096)])
    roll = strand(line, np.array([0.027, 0.033, 0.038, 0.041, 0.042, 0.042, 0.042, 0.041, 0.038, 0.033]) * big, out=(0, 0.50, 0), steps=44, closed=True)
    bag = fuse(ball((0, 0.548, -0.110), (0.108, 0.060, 0.056)), ball((0, 0.500, -0.118), (0.070, 0.056, 0.040)), k=0.04)
    inside = loft([(0.535, 0.066, 0.070, -0.012), (0.566, 0.086, 0.084, -0.020), (0.580, 0.092, 0.088, -0.026)], 2.0, 0.004)
    return fuse(roll, bag, k=0.030), inside


def drawstrings(trunk_, x=0.038, top=0.514, long=0.056, r=0.0098):
    """Two short, thick cords that lie on the chest."""
    def z(y):
        t = np.linspace(0.2, 0, 400, dtype=F)
        return float(t[np.flatnonzero(trunk_(np.stack([np.full(400, x, F), np.full(400, y, F), t], 1)) < 0)[0]]) + r * 0.45
    return pair(strand([(x - 0.002, top, z(top) + 0.010), (x, top - long * 0.5, z(top - long * 0.5)), (x + 0.002, top - long, z(top - long))], r, r * 0.8))


def pocket(trunk_, y=0.352, size=1.0):
    """The pouch in front of a hoodie."""
    flat = outline([(-0.048, 0.030), (0.048, 0.030), (0.084, -0.014), (0.082, -0.030), (-0.082, -0.030), (-0.084, -0.014)], 0.009)
    return on_surface(trunk_, flat, (0, y), 0.011, size=size)


# ---------------------------------------------------------------- pants

PANTS_HIDE = ["hip", "thigh", "shin"]


def seat(wide=0.116, deep=0.086, low=0.256, top=0.345):
    """What's between the legs of pants and goes up under the top."""
    return loft([(low, wide - 0.030, deep - 0.024), (low + 0.030, wide - 0.006, deep - 0.004), (0.300, wide, deep), (top, wide - 0.016, deep - 0.012)], 2.6, 0.018)


def trousers(leg, paint="primary", tris=420, seat_=None, shade=None):
    """Two wide legs that nearly touch, each by itself, and the seat. `leg` is a `leg_tube`: let it end inside the seat, around 0.31."""
    return [Piece(seat_ or seat(), paint, "cloth", 260, lambda p: body_weights(np.stack([p[:, 0], np.maximum(p[:, 1], HIP + 0.04), p[:, 2]], 1)), name="seat"), *sides(leg, paint, tris=tris, weights=leg_weights, shade=shade)]


# ---------------------------------------------------------------- shoes

SHOE = v(LEG_X + 0.008, 0, 0.040)


def footprint(wide=0.070, heel=0.062, long=0.116, toe=0.0):
    """The outline of a sole around `SHOE`, seen from below: x out, y to the front. Its inner side is a little straighter."""
    return outline(smooth_line([(-wide * 0.80, 0.006), (-wide * 0.90, long * 0.52), (-wide * 0.42, long * 0.98), (wide * 0.36, long + toe), (wide * 0.98, long * 0.54), (wide * 0.86, 0.0), (heel * 0.86, -long * 0.58), (0, -long * 0.90), (-heel * 0.82, -long * 0.58)], 40))


def sole(flat, low, high, r=0.006):
    """A slab under the foot between two heights."""
    return move(plate(flat, high - low, r), SHOE + v(0, (low + high) / 2, 0), turn(x=90))


def shoe(upper_high=0.108, toe_long=0.0, shaft=0.052):
    """The upper of a shoe, left: a round toe that rises to a collar."""
    x = float(SHOE[0])
    return fuse(pillow((x, 0.046, 0.072 + toe_long), (0.063, 0.046, 0.076), 2.4), leg_tube([(0.030, 0.058, 0.066, -0.004, 0.007), (upper_high - 0.035, shaft + 0.003, shaft + 0.007, -0.008, 0.005), (upper_high, shaft, shaft + 0.002, -0.010, 0.004)], 2.3, 0.012), k=0.040)


def shoe_hole(upper_high=0.108, r=0.038):
    """The dark opening on top."""
    return leg_tube([(upper_high - 0.010, r, r + 0.002, -0.010, 0.004), (upper_high + 0.03, r + 0.004, r + 0.006, -0.010, 0.004)], 2.2, 0.004)


def shoe_bar(upper, z, wide=0.032, thick=0.0100, raised=0.0075):
    """A fat lace or strap over the front of a shoe, `z` in front of its middle: it lies on `upper` and has round ends."""
    x, at = float(SHOE[0]), F(SHOE[2] + z)
    t = np.linspace(0.16, 0.02, 500, dtype=F)
    points = []
    for off in (-1, -0.5, 0, 0.5, 1):
        px = x + off * wide
        inside = np.flatnonzero(upper(np.stack([np.full(500, px, F), t, np.full(500, at, F)], 1)) < 0)
        points.append((px, float(t[inside[0]]) if len(inside) else 0.05, float(at)))
    e = 0.004
    slope = float(upper(v(x, points[2][1], at + e)[None])[0] - upper(v(x, points[2][1], at - e)[None])[0])
    up = np.array([0, 1, max(0, slope / (2 * e))]); up /= np.linalg.norm(up)
    return strand([np.array(p) + up * raised * 0.3 for p in points], thick, raised, out=np.tile(up, (5, 1)), steps=12, tip=0.9)
