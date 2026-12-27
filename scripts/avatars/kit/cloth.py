"""What clothes are made from. Everything is solid: sleeves and hems are closed inside, so nothing shows from below or behind."""
import numpy as np
from .body import *
from .field import *
from .mesh import Item, Piece
from .rig import ANKLE, ARM, ELBOW, HAND, HIP, KNEE, LEG_X, NECK, SHOULDER, WRIST, all_on, body_weights, on_arm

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


def sleeve(end, start_r, end_r, bulge=0.0, start=0.0, flat=1.0):
    """Around an arm, from the shoulder to `end` along it. `bulge` is how much it's blown up just before its end."""
    return tube_on_arm([(start - 0.02, start_r), ((start + end) * 0.42, (start_r + end_r) / 2 + bulge * 0.3), (end - 0.03, end_r + bulge), (end, end_r + bulge * 0.35)], flat)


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


def band(field, low, high, raised=0.004, deep=0.008):
    """A stripe around something between two heights."""
    return cut(both(grow(field, raised), box((0, (low + high) / 2, 0), (2, high - low, 2), min(raised, (high - low) / 3))), grow(field, -deep))


def seam(*lines, wide=0.004):
    """For `shade`: dark along these places. Each is a function of (x, y, z) that's 0 on the line."""
    return lambda x, y, z: np.max([np.exp(-(l(x, y, z) / wide) ** 2) for l in lines], 0)


square = lambda w, h, r: outline([(-w / 2 + r, -h / 2 + r), (w / 2 - r, -h / 2 + r), (w / 2 - r, h / 2 - r), (-w / 2 + r, h / 2 - r)], r)


# ---------------------------------------------------------------- tops

def shirt(hem=0.285, wide=0.128, deep=0.104, chest=0.114, sleeve_end=0.098, sleeve_r=0.066, flare=0.0, sleeve_from=0.046):
    """Trunk and sleeves of a T-shirt in one. `wide` is at the hem, `chest` under the arms."""
    trunk_ = loft([(hem, wide + flare, deep + flare * 0.6), (hem + 0.06, wide, deep), (0.44, chest + 0.004, deep - 0.008), (0.490, chest - 0.004, 0.084), (0.522, 0.096, 0.074), (0.550, 0.066, 0.064)], 2.35, 0.010)
    arm_ = tube_on_arm([(-0.022, sleeve_from), (0.03, sleeve_from + 0.005), (sleeve_end - 0.02, sleeve_r), (sleeve_end, sleeve_r - 0.002)], 0.96)
    whole = fuse(trunk_, pair(arm_), k=0.050)
    if sleeve_end < WRIST - 0.02:
        # the sleeve is open below, so the arm comes out of a dark hollow
        hollow = tube_on_arm([(sleeve_end - 0.016, sleeve_r - 0.013), (sleeve_end + 0.02, sleeve_r - 0.011)], 0.96, 0.004)
        whole = cut(whole, pair(hollow), k=0.006)
    return whole


def collar(y=0.545, big=0.064, small=0.011, tilt=9, flat=1.0):
    """A ribbed ring around the neck."""
    return ring((0, y, 0.000), big, small, turn(x=tilt), flat)


TOP_HIDES = ["torso", "upperArm"]
LONG_HIDES = ["torso", "upperArm", "foreArm"]


def hoodie(hem=0.283, wide=0.134, deep=0.112, chest=0.121, arm_r=0.062, bulge=0.012, cuff_at=0.136):
    """The parts of a hoodie, by name, to paint and to add to."""
    trunk_ = loft([(hem + 0.012, wide - 0.012, deep - 0.010), (hem + 0.04, wide + 0.004, deep + 0.002), (0.40, chest + 0.008, deep - 0.002), (0.46, chest, 0.096), (0.500, chest - 0.012, 0.086), (0.560, 0.074, 0.066)], 2.3, 0.012)
    arm_ = sleeve(cuff_at, 0.047, arm_r, bulge)
    main = fuse(trunk_, pair(arm_), k=0.055)
    # soft folds where sleeves and belly are pushed together
    main = rough(main, lambda x, y, z: 0.0035 * np.sin(((np.stack([np.abs(x), y, z], 1) - SHOULDER) @ ARM) * 105) * smooth(0.13, 0.17, np.abs(x)) * smooth(0.03, 0.09, ((np.stack([np.abs(x), y, z], 1) - SHOULDER) @ ARM)), 0.0035)
    waist = ribs(loft([(hem - 0.010, wide - 0.008, deep - 0.007), (hem + 0.010, wide - 0.001, deep), (hem + 0.024, wide - 0.008, deep - 0.007)], 2.3, 0.008), 38, 0.0014)
    cuffs = pair(tube_on_arm([(cuff_at - 0.008, arm_r - 0.012), (cuff_at + 0.008, arm_r - 0.009), (cuff_at + 0.022, arm_r - 0.014)], 1.0, 0.007))
    # the hood lies open on the back: a thick soft roll around the neck that meets in front, and a bag behind
    line = [(0.0, 0.522, 0.102), (0.056, 0.546, 0.090), (0.106, 0.574, 0.034), (0.104, 0.592, -0.045), (0.056, 0.598, -0.102), (0, 0.599, -0.116), (-0.056, 0.598, -0.102), (-0.104, 0.592, -0.045), (-0.106, 0.574, 0.034), (-0.056, 0.546, 0.090)]
    roll = strand(line, [0.024, 0.029, 0.033, 0.036, 0.038, 0.038, 0.038, 0.036, 0.033, 0.029], out=(0, 0.50, 0), steps=44, closed=True)
    bag = fuse(ball((0, 0.545, -0.098), (0.090, 0.052, 0.050)), ball((0, 0.505, -0.104), (0.056, 0.050, 0.034)), k=0.04)
    hood = fuse(roll, bag, k=0.030)
    inside = loft([(0.535, 0.066, 0.070, -0.012), (0.566, 0.084, 0.082, -0.020), (0.578, 0.090, 0.086, -0.026)], 2.0, 0.004)
    pocket = outline([(-0.040, 0.030), (0.040, 0.030), (0.068, -0.014), (0.066, -0.032), (-0.066, -0.032), (-0.068, -0.014)], 0.008)
    pocket = on_surface(main, pocket, (0, hem + 0.066), 0.0075)
    strings = pair(fuse(strand([(0.028, 0.520, 0.118), (0.031, 0.505, 0.121), (0.032, 0.486, 0.1205)], 0.0062, 0.0055), rod((0.032, 0.490, 0.1205), (0.032, 0.480, 0.1200), 0.0085)))
    return dict(main=main, waist=waist, cuffs=cuffs, hood=hood, inside=inside, pocket=pocket, strings=strings)


# ---------------------------------------------------------------- pants

def trousers(leg, hips=(0.112, 0.098), top=0.345):
    """Two legs and what's between them. `leg` is a `leg_tube`."""
    seat = loft([(0.228, 0.060, 0.074), (0.258, hips[0] - 0.006, hips[1] - 0.006), (0.300, *hips), (top, hips[0] - 0.006, hips[1] - 0.006)], 2.5, 0.014)
    return fuse(seat, pair(leg), k=0.020)


PANTS_HIDE = ["hip", "thigh", "shin"]


# ---------------------------------------------------------------- shoes

SHOE = v(LEG_X + 0.006, 0, 0.022)


def footprint(wide=0.060, heel=0.053, long=0.092, toe=0.0):
    """The outline of a sole around `SHOE`, seen from below: x out, y to the front. Its inner side is a little straighter."""
    return outline(smooth_line([(-wide * 0.80, 0.006), (-wide * 0.90, long * 0.52), (-wide * 0.42, long * 0.98), (wide * 0.36, long + toe), (wide * 0.98, long * 0.54), (wide * 0.86, 0.0), (heel * 0.86, -long * 0.58), (0, -long * 0.90), (-heel * 0.82, -long * 0.58)], 40))


def sole(flat, low, high, r=0.006):
    """A slab under the foot between two heights."""
    return move(plate(flat, high - low, r), SHOE + v(0, (low + high) / 2, 0), turn(x=90))


def shoe_bar(upper, y_z, wide, thick=0.0075, raised=0.004):
    """A lace or strap laid over the front of a shoe: a short bar across it at (height, z), pressed onto `upper`."""
    y, z = y_z
    bar = rod(SHOE * v(1, 0, 0) + v(-wide, y, z), SHOE * v(1, 0, 0) + v(wide, y, z), thick * 1.35)
    return both(cut(grow(upper, raised + thick * 0.4), grow(upper, -0.006)), Field(bar.f, bar.low, bar.high), k=0.004)
