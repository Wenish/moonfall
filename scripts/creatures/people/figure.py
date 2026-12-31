"""Bodies: a skeleton posed by where hands and feet are, and the shapes around it."""
import math
import numpy as np
from kit.field import *
from kit.field import F, Field, _curve

unit = lambda v: np.asarray(v, float) / max(np.linalg.norm(v), 1e-9)

"""Half widths and depths of the trunk from the crotch up: (height, half width, half depth, how far forward)."""
TRUNK = {
    "f": [(0.585, 0.088, 0.066, 0.0), (0.635, 0.114, 0.083, -0.006), (0.690, 0.102, 0.078, -0.003), (0.765, 0.073, 0.058, 0.004), (0.840, 0.082, 0.063, 0.002), (0.915, 0.092, 0.064, -0.002), (0.975, 0.082, 0.048, -0.006), (1.005, 0.048, 0.036, -0.008)],
    "m": [(0.585, 0.082, 0.068, 0.0), (0.640, 0.099, 0.078, -0.002), (0.700, 0.094, 0.071, 0.0), (0.775, 0.087, 0.065, 0.002), (0.855, 0.106, 0.073, 0.0), (0.930, 0.124, 0.078, -0.002), (0.985, 0.112, 0.056, -0.008), (1.018, 0.062, 0.044, -0.010)],
}
"""How much longer legs are than the trunk's heights above say: everything over the hips moves up by it, and hands and what they hold with it."""
LONG = {"f": 0.066, "m": 0.064}
ARM = {"f": (0.0355, 0.0300, 0.0225, 0.0275, 0.0170), "m": (0.0490, 0.0435, 0.0325, 0.0405, 0.0250)}
LEG = {"f": (0.063, 0.0580, 0.0385, 0.0445, 0.0230), "m": (0.069, 0.0660, 0.0440, 0.0500, 0.0290)}


class Figure:
    """
    Grown people: about seven heads tall. `sex` is "f" or "m". `muscle` makes arms, shoulders and chest bigger, `heavy` the trunk. `tall` scales everything: 1 is 1.31 to the crown.

    The pose: `hips` moves the pelvis, `lean`, `sway` and `turn` bend and turn the chest in degrees (forward, to its left, to its left),
    `hip` = (tilt, turn) of the pelvis, `look` = (down, left, tilt) of the head. `hands` and `feet` are (left, right): where wrists and ankles are, in
    the figure's own space before `tall`. `elbows` and `knees` say which way they point. `toes` is the turn of each foot. `heel` lifts the heels.
    """
    def __init__(self, sex="f", muscle=1.0, heavy=1.0, tall=1.0, head=None, hips=(0, 0, 0), hip=(0, 0), lean=0, sway=0, turn=0, look=(0, 0, 0),
                 hands=((0.26, 0.60, 0.05), (-0.26, 0.60, 0.05)), elbows=((0.6, -0.2, -1), (-0.6, -0.2, -1)), feet=((0.10, 0.02), (-0.10, 0.02)), lift=(0, 0),
                 toes=(18, -18), knees=((0.25, 0, 1), (-0.25, 0, 1)), heel=0.0, bust=1.0, neck=1.0, shoulders=1.0):
        s = self; s.sex, s.muscle, s.heavy, s.tall, s.size, s.heel, s.bust = sex, muscle, heavy, tall, head or {"f": 0.194, "m": 0.198}[sex], heel, bust; s.long = LONG[sex]
        up = heel * 0.75; s.hips = v(*hips) + v(0, up + s.long, 0)
        bend = globals()["turn"]
        s.pelvis = bend(0, hip[1], hip[0]); s.chest = bend(lean, turn, 0) @ bend(0, 0, sway)
        waist = v(0, 0.735, 0)
        s.at_hip = lambda p: (np.asarray(p, F) - v(0, 0.64, 0)) @ s.pelvis.T + v(0, 0.64, 0) + s.hips
        middle = s.at_hip(waist)
        s.at_chest = lambda p: (np.asarray(p, F) - waist) @ s.chest.T + middle
        wide = {"f": 0.110, "m": 0.152}[sex] * shoulders * (0.75 + 0.25 * muscle); high = {"f": 0.965, "m": 0.964}[sex]
        s.shoulder = [s.at_chest(v(k * wide, high, -0.006)) for k in (1, -1)]
        s.hipjoint = [s.at_hip(v(k * {"f": 0.056, "m": 0.055}[sex], 0.605, 0)) for k in (1, -1)]
        s.neck = s.at_chest(v(0, {"f": 1.000, "m": 1.012}[sex], -0.010))
        s.head = bend(look[0], look[1], look[2])
        # the chin is over the front of the neck
        s.chin = s.neck + v(*(s.chest @ v(0, 0.053 * neck, 0.010))); s.reach = 0.206 if sex == "f" else 0.220; s.fore = 0.188 if sex == "f" else 0.202
        s.wrist, s.elbow = [], []
        for i in (0, 1):
            a, b = s.shoulder[i], v(*hands[i]) + v(0, s.long, 0); s.elbow.append(None); s.wrist.append(None); s.elbow[i], s.wrist[i] = bent_at(a, b, s.reach, s.fore, elbows[i])
        s.ankle, s.knee, s.foot = [], [], []
        for i in (0, 1):
            f = feet[i]; at = v(f[0], 0.066 + up + lift[i], f[1]); k, w = bent_at(s.hipjoint[i], at, 0.288 + s.long * 0.54, 0.272 + s.long * 0.52, knees[i]); s.knee.append(k); s.ankle.append(w); s.foot.append(bend(0, toes[i], 0))
        s.trunk = s._trunk(); s.arm = [s._arm(i) for i in (0, 1)]; s.leg = [s._leg(i) for i in (0, 1)]; s.throat = s._throat()
        s.body = fuse(s.trunk, s.throat, *s.arm, *s.leg, k=0.018)

    # ------------------------------------------------ shapes
    def _trunk(self):
        s = self; rows = TRUNK[s.sex]; parts = []; pts, wide, deep, outs = [], [], [], []
        for y, w, d, z in rows:
            chest = y > 0.735; m = s.muscle if y > 0.84 else 1; m = 1 + (m - 1) * 0.35
            pts.append((s.at_chest if chest else s.at_hip)(v(0, y, z))); wide.append(w * m * s.heavy); deep.append(d * (1 + (m - 1) * 0.6) * s.heavy); outs.append((s.chest if chest else s.pelvis) @ v(0, 0, 1))
        core = strand(pts, wide, deep, out=outs, steps=26, tip=0.5); C = lambda p: s.at_chest(v(*p)); H = lambda p: s.at_hip(v(*p))
        if s.sex == "f":
            for k in (1, -1):
                parts.append(ball(C((k * 0.040, 0.890, 0.046)), 0.0385 * s.bust)); parts.append(ball(H((k * 0.050, 0.625, -0.038)), 0.056))
                parts.append(rod(C((0, 0.990, -0.008)), s.shoulder[0 if k > 0 else 1], 0.026, 0.029))
        else:
            for k in (1, -1):
                parts.append(ball(C((k * 0.053, 0.918, 0.040)), (0.058 * s.muscle, 0.040 * s.muscle, 0.038 * s.muscle))); parts.append(ball(H((k * 0.046, 0.628, -0.036)), 0.052))
                parts.append(rod(C((0, 1.006, -0.016)), s.shoulder[0 if k > 0 else 1], 0.034, 0.040 * s.muscle)); parts.append(ball(C((k * 0.085, 0.905, -0.022)), (0.045 * s.muscle, 0.075, 0.045)))
        return fuse(core, *parts, k=0.024)

    def _throat(self):
        s = self; r = {"f": 0.0290, "m": 0.0430}[s.sex] * (0.6 + 0.4 * s.muscle); up = s.chin + v(*(s.head @ v(0, 0.075, -0.030)))
        return fuse(rod(s.neck - v(0, 0.02, 0), up, r * 1.12, r), rod(s.at_chest(v(0.045, 0.99, 0.012)), up, r * 0.42, r * 0.5), rod(s.at_chest(v(-0.045, 0.99, 0.012)), up, r * 0.42, r * 0.5), k=0.016)

    def _arm(self, i):
        s = self; m = s.muscle; a, b, c = s.shoulder[i], s.elbow[i], s.wrist[i]; d, bi, e, fo, w = ARM[s.sex]; L = lambda p, q, t: p + (q - p) * t
        side = 1 if i == 0 else -1; out = unit(s.chest @ v(side, 0.2, 0))
        upper = strand([a, L(a, b, 0.33), L(a, b, 0.7), b], [d * 0.92 * m, bi * 1.05 * m, bi * 0.86 * m, e], [d * m, bi * 1.12 * m, bi * 0.92 * m, e], out=[(0, 0, 1)] * 4, steps=9)
        fore = strand([b, L(b, c, 0.28), L(b, c, 0.65), c], [e, fo * (0.4 + 0.6 * m), fo * 0.76, w], [e, fo * (0.4 + 0.6 * m), fo * 0.70, w * 0.86], out=[out] * 4, steps=9)
        return fuse(ball(a + out * 0.002, d * 0.97 * m), upper, fore, k=0.014)

    def _leg(self, i):
        s = self; a, b, c = s.hipjoint[i], s.knee[i], s.ankle[i]; t, th, kn, ca, an = LEG[s.sex]; m = 0.7 + 0.3 * s.muscle; h = s.heavy; L = lambda p, q, k: p + (q - p) * k
        back = v(*unit(np.cross(np.cross(c - a, b - (a + c) / 2 + v(0, 0, 0.001)), c - a))) if np.linalg.norm(np.cross(c - a, b - a)) > 1e-4 else v(0, 0, 1)
        thigh = strand([a, L(a, b, 0.35), L(a, b, 0.75), b], [t * h, th * m * h, th * 0.82 * m, kn], [t * 1.05 * h, th * 1.08 * m * h, th * 0.86 * m, kn], out=[(0, 0, 1)] * 4, steps=10)
        calf = b + (c - b) * 0.32 - back * 0.012; shin = strand([b, calf, L(b, c, 0.68), c], [kn * 0.96, ca * m, ca * 0.74 * m, an], [kn, ca * 1.06 * m, ca * 0.80 * m, an * 1.1], out=[(0, 0, 1)] * 4, steps=10)
        return fuse(thigh, shin, k=0.012)

    # ------------------------------------------------ places
    def hat(self, p): return self.chin + (self.head @ (v(*p) * self.size)).astype(F)
    def spot(self, limb, i, t, up=0.0):
        """A point along a limb, 0 to 1 from the body outwards, and the way it goes there."""
        a, b, c = {"arm": (self.shoulder[i], self.elbow[i], self.wrist[i]), "leg": (self.hipjoint[i], self.knee[i], self.ankle[i])}[limb]
        p, q, u = (a, b, t * 2) if t < 0.5 else (b, c, t * 2 - 1); return p + (q - p) * u, unit(q - p)
    def chest_of(self, p):
        """Places as if the chest stood straight: for seams and lights painted on clothes."""
        w = v(0, 0.735, 0); return (np.asarray(p, float) - self.at_hip(w)) @ self.chest + w
    def hips_of(self, p): w = v(0, 0.64, 0); return (np.asarray(p, float) - w - self.hips) @ self.pelvis + w
    def form(self, t, much=1.0):
        """Paints soft shade where muscles meet, on a bare trunk: for `paint` of a skin part."""
        q = self.chest_of(t.p); x, y, z = q.T; ax = np.abs(x); f = np.clip(z / 0.03, 0, 1); g = lambda a, w: np.exp(-(a / w) ** 2); on = lambda a, b: np.clip((y - a) / 0.012, 0, 1) * np.clip((b - y) / 0.012, 0, 1)
        if self.sex == "m":
            on_ = 0.55 * g(x, 0.0045) * on(0.745, 0.955); on_ = np.maximum(on_, 0.60 * g(y - 0.880 - 0.10 * np.maximum(ax - 0.02, 0) ** 1.2 * 2.2, 0.0065) * (ax < 0.105)); on_ = np.maximum(on_, 0.42 * sum(g(y - h + ax * 0.05, 0.0045) for h in (0.780, 0.812, 0.845)) * (ax < 0.043) * (ax > 0.006)); on_ = np.maximum(on_, 0.42 * g(ax - 0.047 - (y - 0.80) * 0.12, 0.0055) * on(0.745, 0.872))
        else: on_ = 0.40 * g(x, 0.0040) * on(0.785, 0.850); on_ = np.maximum(on_, 0.34 * g(ax - 0.030 - (y - 0.80) * 0.10, 0.0060) * on(0.755, 0.850)); on_ = np.maximum(on_, 0.55 * g(np.hypot(x, (y - 0.768) * 0.8), 0.0045))
        on_ = np.maximum(on_, 0.24 * g(y - 0.974 - ax * 0.20, 0.0070) * np.clip((ax - 0.010) / 0.020, 0, 1) * np.clip((0.100 - ax) / 0.040, 0, 1)); k = np.clip(on_ * f * much, 0, 1)[:, None]; t.color[:] = t.color * (1 - k) + t.color * np.array([0.60, 0.40, 0.46]) * k
        k = np.clip(0.30 * f * much * (np.exp(-(((ax - 0.022) / 0.012) ** 2)) * on(0.760, 0.870) if self.sex == "m" else 0 * ax), 0, 1)[:, None]; t.color[:] = t.color * (1 - k) + np.minimum(t.color * 1.15 + 0.02, 1) * k
    def limb_of(self, limb, i, p):
        """How far along a limb places are (0 to 1), and the angle around it in degrees: 0 is its outer side, 90 its front."""
        a, b, c = {"arm": (self.shoulder[i], self.elbow[i], self.wrist[i]), "leg": (self.hipjoint[i], self.knee[i], self.ankle[i])}[limb]; p = np.asarray(p, float); k = 1 if i == 0 else -1; best = None
        for n, (q, r) in enumerate(((a, b), (b, c))):
            d = (r - q).astype(float); u = np.clip(((p - q) @ d) / (d @ d), 0 if n else -0.3, 1 if n == 0 else 1.2); o = p - q - u[:, None] * d; far = np.linalg.norm(o, axis=1); w = unit(d); out = np.array([k, 0, 0.0]); out = unit(out - w * (out @ w)); front = np.cross(w, out) * -k * (1 if k > 0 else 1); front = front if front[2] > 0 else -front; ang = np.degrees(np.arctan2(o @ front, o @ out)); t = (u + n) / 2
            best = (t, ang, far) if best is None else tuple(np.where(far < best[2], x, y) for x, y in zip((t, ang, far), best))
        return best[0], best[1]
    def slice(self, limb, i, t0, t1):
        """The part of a limb between two places, to keep only that of something grown from it."""
        a, da = self.spot(limb, i, t0); b, db = self.spot(limb, i, t1)
        if t0 < 0.5 < t1:
            return near_line([a, {"arm": self.elbow, "leg": self.knee}[limb][i], b], 0.17, da, db)
        return near_line([a, b], 0.17, da, db)
    def hand(self, i, fingers=(0, -1, 0), palm=None, pose="fist", size=1.0):
        """`fingers` is where they point, `palm` where the inside looks. Returns the hand, and `grip`: the middle of what it holds and the way that runs."""
        f = unit(fingers); side = 1 if i == 0 else -1; palm = unit(palm if palm is not None else (-side, 0, 0)); palm = unit(palm - f * (palm @ f)); across = np.cross(palm, f) * 1.0
        w = self.wrist[i]; k = size * {"f": 1.0, "m": 1.22}[self.sex] * (0.8 + 0.2 * self.muscle); thumb = across * side
        P = lambda x, y, z: w + v(*(thumb * x + f * y + palm * z)) * k
        parts = [strand([P(0, -0.004, 0), P(0, 0.018, 0.001), P(0, 0.038, 0.002)], np.array([0.0135, 0.0190, 0.0195]) * k, np.array([0.0115, 0.0110, 0.0095]) * k, out=[palm] * 3, steps=6)]
        rows = [(0.0145, 1.0), (0.005, 1.08), (-0.0045, 1.02), (-0.0135, 0.86)]
        for n, (x, long) in enumerate(rows):
            r = np.array([0.0062, 0.0058, 0.0050]) * k
            if pose == "fist" or (pose in ("trigger", "point") and n > 0) or (pose == "card" and n > 1):
                pts = [P(x, 0.038, 0.004), P(x, 0.050 * (0.6 + 0.4 * long), 0.013), P(x, 0.040, 0.026), P(x, 0.026, 0.024)]; r = np.array([0.0064, 0.0064, 0.0060, 0.0056]) * k
            elif pose in ("trigger", "point"): pts = [P(x, 0.038, 0.002), P(x + 0.001, 0.056, 0.004), P(x + 0.002, 0.074, 0.007 if pose == "trigger" else 0.002)]
            elif pose == "relaxed": pts = [P(x, 0.037, 0.002), P(x, 0.037 + 0.018 * long, 0.007), P(x, 0.037 + 0.031 * long, 0.018)]
            else: pts = [P(x, 0.037, 0.001), P(x * 1.25, 0.037 + 0.018 * long, 0.001 if pose != "claw" else 0.008), P(x * 1.45, 0.037 + 0.036 * long, 0.002 if pose != "claw" else 0.020)]
            parts.append(strand(pts, r, steps=7))
        tip = {"fist": [(0.021, 0.028, 0.016), (0.012, 0.038, 0.029)], "trigger": [(0.022, 0.030, 0.010), (0.018, 0.046, 0.018)], "point": [(0.021, 0.028, 0.016), (0.012, 0.038, 0.029)], "relaxed": [(0.023, 0.026, 0.008), (0.024, 0.040, 0.013)]}.get(pose, [(0.028, 0.024, 0.006), (0.038, 0.036, 0.009)])
        parts.append(strand([P(0.012, 0.010, 0.005), P(*tip[0]), P(*tip[1])], np.array([0.0085, 0.0072, 0.0056]) * k, steps=7))
        return fuse(*parts, k=0.0045), Grip(P(0, 0.036, 0.0155), v(*thumb), v(*f), v(*palm))


class Grip:
    """What a hand can hold: `at` is the middle of the fist, `up` runs through it to the thumb's side, `out` is where the fingers point, `palm` where the inside looks."""
    def __init__(self, at, up, out, palm): self.at, self.up, self.out, self.palm = at, unit(up), unit(out), unit(palm)
    def place(self, thing, at=(0, 0, 0), up=None, out=None, size=1.0):
        """Puts a thing made around its handle there: its +y along `up`, its +z along `out`."""
        m = frame(self.up if up is None else up, self.out if out is None else out); return move(thing, self.at + (m @ v(*at)), m, size)
    def frame(self, up=None, out=None): return frame(self.up if up is None else up, self.out if out is None else out)


def bent_at(a, b, one, two, hint):
    """Where the joint between two bones is, if they go from `a` towards `b`. Returns it, and how far they get."""
    d = b - a; far = np.linalg.norm(d); d = d / max(far, 1e-6); long = min(far, (one + two) * 0.997); long = max(long, abs(one - two) * 1.02)
    x = (one * one - two * two + long * long) / (2 * long); h = math.sqrt(max(one * one - x * x, 0)); o = np.asarray(hint, float); o = unit(o - d * (o @ d))
    return v(*(a + d * x + o * h)), v(*(a + d * long))


def near_line(points, r, first, last):
    """All that is within `r` of a line, cut straight off at both ends."""
    tube = [rod(points[i], points[i + 1], r) for i in range(len(points) - 1)]; a, b = v(*points[0]), v(*points[-1]); da, db = v(*unit(first)), v(*unit(last)); near = fuse(*tube)
    def f(p):
        d = near.f(p); q = p - a; w = p - b
        # only near its own end does a cut count, or it would go through a bent limb twice
        c1 = np.where(dots(q, q) < 0.045, -(q @ da), -1); c2 = np.where(dots(w, w) < 0.045, w @ db, -1); return np.maximum(np.maximum(d, c1), c2)
    return Field(f, near.low, near.high)
