"""Clothes: grown from the body under them, so they fit every pose."""
import math
import numpy as np
from kit.field import *
from kit.field import F, Field, _curve
from .part import Part, rgb, step, mix, noise, draw, line
from .figure import unit, near_line


def folds(depth=0.0025, size=26, seed=1, along=(1, 0.35, 1)):
    """Creases for `rough`: straight ridges with sharp edges that run together, as in cloth that is pulled. The painter's flat strokes follow them."""
    def f(x, y, z):
        p = np.stack([x, y, z], 1) * np.array(along) * size; n = noise(p * 0.55, seed) * 2.6 + noise(p * 0.30, seed + 1) * 3.0; k = np.abs((n + p[:, 1] * 0.45) % 1 - 0.38); k = np.where(k < 0.38, k / 0.38, (1 - k) / 0.62); return (k * 1.5 - 1.0) * depth * (0.35 + 0.65 * step(0.30, 0.62, noise(p * 0.45, seed + 2)))
    return f


def trousers(fig, color, mat="leather", loose=0.006, top=0.735, to=0.66, tris=520, flare=0.0, paint=None, name="trousers", crease=0.0020, **more):
    """From the waist to `to` along the legs. `top` is where the waistband is on the body."""
    legs = [both(grow(fig.leg[i], loose), fig.slice("leg", i, -0.25, to)) for i in (0, 1)]
    if flare: legs += [strand([fig.spot("leg", i, t)[0] for t in (0.62, 0.82, to)], [0.036, 0.040 + flare * 0.4, 0.044 + flare], steps=8) for i in (0, 1)]
    seat = both(grow(fig.trunk, loose), half(fig.at_hip(v(0, top, 0)), fig.pelvis @ v(0, 1, 0)))
    f = fuse(seat, *legs, k=0.014); f = both(f, half(fig.at_hip(v(0, top, 0)), fig.pelvis @ v(0, 1, 0)))
    return Part(rough(f, folds(crease, 30, 3), crease), mat, color, tris, name, paint=paint, **more)


def suit(fig, color, mat="suit", loose=0.0045, low=0.98, high=1.02, arms=(0.93, 0.93), tris=1100, paint=None, name="suit", crease=0.0008, cutter=None, neck=True, **more):
    """A tight suit over the whole body. `cutter` are shapes to leave out."""
    keep = [both(grow(fig.arm[i], loose), fig.slice("arm", i, -0.35, arms[i])) for i in (0, 1) if arms[i]]; f = fuse(both(grow(fig.trunk, loose), half(fig.at_chest(v(0, high, 0)), fig.chest @ v(0, 1, 0))), *keep, *[both(grow(fig.leg[i], loose), fig.slice("leg", i, -0.25, low)) for i in (0, 1)], both(grow(fig.throat, loose), half(fig.at_chest(v(0, 1.028, 0)), fig.chest @ v(0, 1, 0))) if neck else None, k=0.014)
    if cutter: f = cut(f, *cutter, k=0.003)
    return Part(rough(f, folds(crease, 40, 5), crease), mat, color, tris, name, paint=paint, **more)


def top(fig, color, mat="cloth", low=0.80, high=0.955, loose=0.005, neck=None, tris=360, name="top", paint=None, crease=0.0012, cutter=None, **more):
    """A fitted top around the chest between two heights. `neck` = (half width, how far down) of an open neckline in front."""
    down, up = fig.chest @ v(0, -1, 0), fig.chest @ v(0, 1, 0); f = both(both(grow(fig.trunk, loose), half(fig.at_chest(v(0, low, 0)), down)), half(fig.at_chest(v(0, high, 0)), up))
    if neck: f = cut(f, move(ball((0, 0, 0), (neck[0], neck[1], 0.12)), fig.at_chest(v(0, high, 0.10)), fig.chest), k=0.004)
    if cutter: f = cut(f, *cutter, k=0.003)
    return Part(rough(f, folds(crease, 34, 5), crease), mat, color, tris, name, paint=paint, **more)


def strap(fig, points, wide, thick, color, mat="leather", over=0.008, tris=90, name="strap", on=None, steps=26, closed=False, **more):
    """A strap along points near the body: each is pulled onto its surface."""
    body = on or fig.body; line = _curve(np.asarray(points, float), steps) if not closed else np.asarray(points, float); p = line.astype(F)
    from kit.mesh import gradient
    for _ in range(6): p = p - gradient(body, p, 0.004) * (body(p) - F(over))[:, None]
    n = gradient(body, p, 0.004); return Part(strand(p, wide, thick, out=n, steps=len(p) * 2, closed=closed), mat, color, tris, name, **more)


def around(fig, y, chest=False, rx=0.16, rz=0.14, count=16, tilt=(0, 0)):
    """Points around the trunk at a height, for belts: `tilt` lowers its left side or its front."""
    at = fig.at_chest if chest else fig.at_hip; return [at(v(math.sin(a) * rx, y - math.sin(a) * tilt[0] - math.cos(a) * tilt[1], math.cos(a) * rz)) for a in np.linspace(0, 2 * math.pi, count, endpoint=False)]


def belt(fig, color, y=0.715, wide=0.016, thick=0.006, tilt=(0, 0), mat="leather", on=None, chest=False, over=0.010, tris=170, name="belt", **more):
    """A band of even width around the trunk, cut out of what lies `over` it: straight edges, whatever the body does. `wide` is half its height."""
    body = on or (fig.trunk if chest else fuse(fig.trunk, *fig.leg, k=0.018)); at, m = (fig.at_chest, fig.chest) if chest else (fig.at_hip, fig.pelvis); up = m @ unit(v(tilt[0] / 0.16, 1, tilt[1] / 0.14)); c = at(v(0, y, 0))
    ring = shell(grow(body, over + thick), thick * 2); return Part(both(both(ring, half(c + v(*up) * wide, up)), half(c - v(*up) * wide, -up)), mat, color, tris, name, 0.0036, thin=thick * 0.9, **more)


def buckle(fig, thing, y=0.715, x=0.0, out=0.018, on=None, chest=False):
    """Moves a small thing, made facing +z, to the front of the body at a height."""
    body = on or fig.body; at = (fig.at_chest if chest else fig.at_hip)(v(x, y, 0.16)); m = fig.chest if chest else fig.pelvis; d = m @ v(0, 0, -1); p = at.copy()
    for _ in range(24): p = p + d * float(body(p[None].astype(F))[0]) * 0.9
    return move(thing, p - d * out, m)


def sleeve(fig, i, color, mat="leather", t0=0.0, t1=0.92, loose=0.009, tris=230, cuff=0.0, crease=0.0028, name="sleeve", paint=None, field=False, **more):
    f = both(grow(fig.arm[i], loose), fig.slice("arm", i, t0 - 0.35 if t0 <= 0 else t0, t1))
    if cuff: p, d = fig.spot("arm", i, t1 - 0.03); f = fuse(f, both(grow(fig.arm[i], loose + cuff), near_line([p - v(*d) * 0.045, p], 0.10, d, d)), k=0.004)
    return f if field else Part(rough(f, folds(crease, 34, 7 + i), crease), mat, color, tris, f"{name}{i}", paint=paint, **more)


def jacket(fig, color, mat="leather", low=0.80, high=0.985, open=0.050, spread=0.6, loose=0.012, thick=0.009, tris=560, sleeves=(0.92, 0.92), collar=0.026, name="jacket", paint=None, under=None, cuff=0.004, crease=0.0024, lining=None, **more):
    """
    A jacket to `low` on the body, open in front: `open` is half the gap at the bottom, `spread` how much wider or closer it is at the top.
    `sleeves` are how far down each arm they go, 0 for none.
    """
    base = under or fig.trunk; body = shell(grow(base, loose), thick); down, up = fig.chest @ v(0, -1, 0), fig.chest @ v(0, 1, 0)
    gap = free(lambda x, y, z: np.maximum(np.abs(x) - open * (1 + (spread - 1) * np.clip((y - low) / (high - low), 0, 1)), -z - 0.005), v(-0.2, low - 0.1, 0), v(0.2, high + 0.15, 0.3))
    body = both(both(body, half(fig.at_chest(v(0, low, 0)), down)), half(fig.at_chest(v(0, high + 0.012, 0)), up)); parts = [cut(body, move(gap, fig.at_chest(v(0, 0, 0)), fig.chest), k=0.003)]
    for i in (0, 1):
        if sleeves[i]: parts.append(sleeve(fig, i, color, t1=sleeves[i], loose=loose * 0.85, cuff=cuff, field=True))
    f = rough(fuse(*parts, k=0.008), folds(crease, 30, 11), crease)
    if collar:
        # stands up behind the neck, falls open in front and ends in points
        big = 1.25 if fig.sex == "m" else 1; turns = np.radians(np.linspace(24, 336, 15)); rows = []
        for t in (0, 0.5, 1):
            rows.append([fig.at_chest(v(math.sin(a) * (0.055 + 0.020 * t) * big, high - 0.004 - 0.052 * max(0, math.cos(a)) ** 1.5 + collar * 1.7 * t * (1 - 0.25 * max(0, math.cos(a))), math.cos(a) * (0.052 + 0.016 * t) * (1.1 if fig.sex == "m" else 1) - 0.008)) for a in turns])
        f = fuse(f, sheet(np.array(rows), 0.0085), k=0.003)
    return Part(f, mat, color, tris, name, thin=0.0040, paint=paint, **more)


def skirts(fig, color, mat="leather", top_=0.74, length=0.42, spread=0.12, back=0.10, gap=50, wave=0.012, thick=0.006, count=17, tris=520, name="coat-tails", wind=(0.0, 0.0, 0.0), paint=None, sway=0.35, rows=6, ragged=0.0, seed=2, start=0.012, phase=0.3, on=None, **more):
    """
    The lower part of a long coat or a cape around the hips: it hangs from the waist, `length` long, flares by `spread` to the sides and `back` behind. `gap` is
    half the opening in front, in degrees. `wind` pushes the hem. `ragged` tears it.
    """
    rng = np.random.default_rng(seed); angles = np.radians(np.linspace(gap, 360 - gap, count)); body = on or fig.body; grid = []
    from kit.mesh import gradient
    ring_ = np.array([fig.at_hip(v(math.sin(a) * 0.15, top_, math.cos(a) * 0.13)) for a in angles], F)
    for _ in range(6): ring_ = ring_ - gradient(body, ring_, 0.004) * (body(ring_) - F(start))[:, None]
    tear = rng.uniform(0.5, 1, count) if ragged else np.zeros(count)
    for r in range(rows):
        t = r / (rows - 1); row = []
        for j, a in enumerate(angles):
            behind = max(0, -math.cos(a)); o = v(math.sin(a), 0, math.cos(a)); w = math.sin(j * 2.4 + 0.6) * wave * t; l = length * (1 - ragged * 0.45 * tear[j])
            row.append(ring_[j] + v(0, -l * t, 0) + o * (spread * t ** 0.8 * (1 - behind) + back * behind * t ** 1.2 + w) + v(*wind) * t ** 1.6)
        grid.append(row)
    f = sheet(np.array(grid), thick); y0, y1 = float(ring_[:, 1].mean()), float(ring_[:, 1].mean() - length)
    return Part(f, mat, color, tris, name, 0.0040, thin=thick * 0.68, paint=paint, sway=(lambda x, y, z: sway * np.clip((y0 - y) / (y0 - y1), 0, 1) ** 1.6) if sway else None, phase=phase, **more)


def cape(fig, color, mat="silk", length=0.75, wide=0.16, spread=0.16, back=0.16, wind=(0, 0, 0), top_=0.985, count=13, rows=8, wave=0.020, thick=0.0055, tris=560, name="cape", ragged=0.0, seed=4, sway=0.5, paint=None, phase=0.6, **more):
    """Hangs from the shoulders behind the back."""
    rng = np.random.default_rng(seed); us = np.linspace(-1, 1, count); tear = rng.uniform(0.3, 1, count); grid = []; at0 = fig.at_chest(v(0, top_, 0))
    for r in range(rows):
        t = r / (rows - 1); row = []
        for j, u in enumerate(us):
            q = fig.at_chest(v(u * wide * (1 - 0.06 * abs(u)), top_ - 0.030 * abs(u) ** 2, -0.070 + 0.066 * abs(u) ** 2.4)); l = length * (1 - ragged * 0.5 * tear[j]); o = fig.chest @ v(u * spread, 0, -back * (1.1 - 0.5 * abs(u)))
            row.append(q + v(0, -l * t, 0) + o * t ** 0.75 + v(0, 0, 1) * math.sin(j * 1.9 + 0.4) * wave * (0.25 + 0.75 * t) + v(*wind) * t ** 1.5)
        grid.append(row)
    y0 = float(at0[1]); return Part(sheet(np.array(grid), thick), mat, color, tris, name, 0.0040, thin=thick * 0.68, paint=paint, sway=(lambda x, y, z: sway * np.clip((y0 - y) / length, 0, 1) ** 1.6) if sway else None, phase=phase, **more)


def sheet(grid, thick):
    """A piece of cloth through a grid of points (rows, columns, 3). `uv` says where on it a point is: 0 to 1 down, 0 to 1 across."""
    from scipy.interpolate import RectBivariateSpline
    from scipy.spatial import cKDTree
    m, n, _ = grid.shape; us, vs = np.linspace(0, 1, m), np.linspace(0, 1, n); size = lambda axis: np.linalg.norm(np.diff(grid, axis=axis), axis=-1).sum(axis).max(); M, N = (int(np.clip(size(k) / 0.0042, 40, 300)) for k in (0, 1)); uu, vv = np.linspace(0, 1, M), np.linspace(0, 1, N)
    P = np.stack([RectBivariateSpline(us, vs, grid[..., k], kx=min(3, m - 1), ky=min(3, n - 1))(uu, vv) for k in range(3)], -1); du, dv = np.gradient(P, axis=0), np.gradient(P, axis=1); one = lambda a: a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-9); W = one(np.cross(du, dv)); du, dv = one(du), one(dv)
    out = np.zeros((M, N, 3)); out[0] -= du[0]; out[-1] += du[-1]; out[:, 0] -= dv[:, 0]; out[:, -1] += dv[:, -1]; E = (np.abs(out).sum(-1) > 0).ravel(); O = one(out).reshape(-1, 3); Q, W = P.reshape(-1, 3), W.reshape(-1, 3); tree = cKDTree(Q)
    def f(p):
        d, i = tree.query(p, k=3); w = 1 / (d + 1e-4); w /= w.sum(1, keepdims=True); j = i[:, 0]; o = p[:, None] - Q[i]; W_ = W[i] * np.sign((W[i] * W[j][:, None]).sum(-1, keepdims=True)); across = np.abs(((o * W_).sum(-1) * w).sum(1)); beside = np.where(E[j], (o[:, 0] * O[j]).sum(1), -1.0)
        x, y = across - thick / 2, beside; close = np.minimum(np.maximum(x, y), 0) + np.hypot(np.maximum(x, 0), np.maximum(y, 0)); return np.where(d[:, 0] < 0.03, close, d[:, 0] - thick / 2).astype(F)
    made = Field(f, Q.min(0) - thick, Q.max(0) + thick)
    def uv(p): i = tree.query(p)[1]; return np.stack([(i // N) / (M - 1), (i % N) / (N - 1)], 1)
    made.uv = uv; return made


def boot(fig, i, color, mat="leather", t=0.62, loose=0.010, tris=330, sole=0x1A141C, toe=1.0, cuff=0.006, name="boot", paint=None, field=False, **more):
    """A western boot up to `t` along the leg (0.5 is the knee). The heel follows the figure's."""
    m = fig.foot[i]; an = fig.ankle[i]; k = {"f": 1.0, "m": 1.18}[fig.sex]; h = fig.heel; base = an[1] - 0.066 - h * 0.75; P = lambda x, y, z: v(an[0], base, an[2]) + (m @ v(x * k, 0, z * k)) + v(0, y, 0)
    shaft = both(grow(fig.leg[i], loose), fig.slice("leg", i, t, 1.0)); foot = strand([P(0, 0.046 + h * 0.85, -0.026), P(0, 0.044 + h * 0.62, 0.012), P(0, 0.031 + h * 0.16, 0.056), P(0, 0.021, 0.098 * toe), P(0, 0.016, 0.125 * toe)], np.array([0.024, 0.0255, 0.0290, 0.0225, 0.0085]) * k, np.array([0.032, 0.033, 0.0245, 0.0165, 0.0090]) * k, out=[(0, 1, 0)] * 5, steps=16)
    ankle = strand([an, P(0, 0.050 + h * 0.80, -0.010)], [0.030 * k, 0.030 * k], steps=4); f = fuse(shaft, foot, ankle, k=0.016); f = both(f, half((0, base + 0.002, 0), (0, -1, 0)))
    heel = strand([P(0, 0.034 + h * 0.8, -0.030), P(0, 0.004, -0.026)], [0.019 * k, 0.012 * k + 0.004], [0.020 * k, 0.013 * k + 0.004], out=[(0, 0, 1)] * 2, steps=4); f = fuse(f, both(heel, half((0, base + 0.001, 0), (0, -1, 0))), k=0.004)
    if cuff: p, d = fig.spot("leg", i, t); f = fuse(f, both(grow(fig.leg[i], loose + cuff), near_line([p, p + v(*d) * 0.020], 0.12, d, d)), k=0.003)
    dark = rgb(sole)
    def under(t_):
        y = t_.p[:, 1] - base; q = step(0.0125, 0.0095, y); t_.color[:] = mix(t_.color, dark, q)
        if paint: paint(t_)
    return f if field else Part(rough(f, lambda x, y, z: folds(0.0022, 15, 13 + i, (0.8, 2.2, 0.8))(x, y, z) * np.exp(-((y - base - h - 0.115) / 0.040) ** 2), 0.0022), mat, color, tris, f"{name}{i}", paint=under, **more)


def hat(head, color, mat="leather", brim=0.50, crown=0.34, tilt=(-7, 0, 0), curl=0.10, at=0.78, dent=0.05, tris=430, band=0x201820, rim=None, name="hat", paint=None, wide=1.0, dip=0.05, badge=None, **more):
    """A western hat. Sizes in heads: `brim` is how far it reaches from the middle, beyond the head. `curl` lifts its sides, `dip` lowers front and back. `rim` is a color that glows along the edge."""
    B = 0.385 * wide + brim * 0.62; H = crown
    def shape(x, y, z):
        r = np.hypot(x / B, z / (B * 1.06)); lift = curl * np.clip(np.abs(x) / B, 0, 1) ** 2.2 * 1.6 - dip * np.clip(np.abs(z) / B, 0, 1) ** 2; d = np.abs(y - lift) - 0.017; e = (r - 1) * B * 0.96; plate_ = np.minimum(np.maximum(d, e), 0) + np.hypot(np.maximum(d, 0), np.maximum(e, 0)) - 0.007; return plate_ * 0.86
    brim_ = Field(lambda p: shape(p[:, 0], p[:, 1], p[:, 2]).astype(F), v(-B - 0.05, -0.12, -B * 1.1 - 0.05), v(B + 0.05, curl * 1.7 + 0.06, B * 1.1 + 0.05))
    body = both(fuse(strand([(0, -0.03, -0.03), (0, H * 0.55, -0.03), (0, H, -0.02)], [0.385 * wide, 0.345 * wide, 0.265 * wide], [0.440 * wide, 0.395 * wide, 0.330 * wide], out=[(0, 0, 1)] * 3, steps=8, tip=0.22), k=0), half((0, -0.02, 0), (0, -1, 0)))
    body = cut(body, ball((0, H + 0.115, -0.02), (0.085, 0.115 + dent, 0.36)), pair(ball((0.235, H + 0.02, 0.27), (0.085, 0.15, 0.16))), k=0.05); f = fuse(brim_, body, k=0.035)
    m = turn(*tilt); place = lambda g: head.put(move(g, (0, at, -0.02), m)); inv = lambda p: (head.inside(p) - np.array([0, at, -0.02])) @ m; bandc, rimc = rgb(band), None if rim is None else rgb(rim)
    def painted(t):
        q = inv(t.p); r = np.hypot(q[:, 0] / B, q[:, 2] / (B * 1.06)); on = step(0.030, 0.040, q[:, 1]) * step(0.112, 0.102, q[:, 1]) * (np.hypot(q[:, 0] / 0.385, q[:, 2] / 0.440) < 1.10 * wide); t.color[:] = mix(t.color, bandc * (0.45 + 0.75 * t.light[:, None]), on)
        if rimc is not None: e = step(0.955, 0.985, r); t.color[:] = mix(t.color, rimc, e); t.glow[:] = np.maximum(t.glow, e)
        if paint: paint(t, q, r)
    part = Part(place(f), mat, color, tris, name, 0.0040, paint=painted, **more); part.place, part.inv = place, inv; return part


# ---------------------------------------------------------------- short ways to the usual
def bare(fig, head, arms=(1.02, 1.02), low=0.735, legs=None, tris=520, paint=None, name="skin", muscles=True, **more):
    """Skin that shows: neck, the trunk down to `low`, arms as far as `arms` (0 for none). `paint` draws tattoos over the muscles."""
    parts = [fig.throat, both(fig.trunk, half(fig.at_chest(v(0, low, 0)), fig.chest @ v(0, -1, 0)))] + [both(fig.arm[i], fig.slice("arm", i, -0.35, arms[i])) for i in (0, 1) if arms[i]] + ([both(fig.leg[i], fig.slice("leg", i, -0.25, legs)) for i in (0, 1)] if legs else [])
    def drawn(t):
        if muscles: fig.form(t)
        if paint: paint(t)
    return Part(fuse(*parts, k=0.014), "skin", head.c["skin"], tris, name, paint=drawn, **more)


def paints(*all_):
    """Several paint functions one after the other."""
    def f(t):
        for one in all_:
            if one: one(t)
    return f


def stripe(fig, color, limb="leg", angle=12, wide=5, t0=0.02, t1=0.98, glow=1, sides=(0, 1)):
    """A line of light down the outside of arms or legs. `angle` moves it to the front (90)."""
    def f(t):
        for i in sides:
            u, a = fig.limb_of(limb, i, t.p); side = (t.p[:, 0] - (fig.hips[0] if limb == "leg" else fig.shoulder[i][0])) * (1 - 2 * i); draw(t, line(a - angle, wide) * (u > t0) * (u < t1) * (side > (0 if limb == "leg" else -0.05)), color, glow)
    return f


def bands(fig, color, limb="arm", at=(0.86,), wide=0.012, glow=1, sides=(0, 1)):
    """Rings of light or color around arms or legs, at these places along them."""
    def f(t):
        for i in sides:
            u, _ = fig.limb_of(limb, i, t.p); far = np.linalg.norm(np.cross(t.p - fig.spot(limb, i, 0.25)[0], fig.spot(limb, i, 0.25)[1]), axis=1); on = (t.p[:, 0] - fig.at_chest(v(0, 0.9, 0))[0]) * (1 - 2 * i) > (0.085 if limb == "arm" else 0)
            for a in at: draw(t, line(u - a, wide) * on, color, glow)
    return f


def piping(fig, color, open=0.062, low=None, high=0.985, wide=0.006, glow=1, slope=0.0):
    """Light along the open front of a jacket, and along its lower edge if `low` is given."""
    def f(t):
        q = fig.chest_of(t.p); draw(t, line(np.abs(q[:, 0]) - open - (q[:, 1] - 0.9) * slope, wide) * (q[:, 2] > 0) * (q[:, 1] < high), color, glow)
        if low: draw(t, line(q[:, 1] - low, wide), color, glow)
    return f


def edges(part_field, color, wide=0.03, hem=0.04, glow=1):
    """The rim of a cloth made with `sheet`: coat tails, capes, scarves."""
    def f(t): a, b = part_field().uv(t.p).T; draw(t, np.maximum(step(1 - hem, 1 - hem * 0.55, a), step(wide, wide * 0.6, np.minimum(b, 1 - b))), color, glow)
    return f


def scarf(points, wide=0.05, thick=0.007, color=0xC03040, mat="cloth", tris=200, name="scarf", twist=0.0, sway=0.6, phase=0.4, **more):
    """A band of cloth in the air through these places, for scarf ends and ribbons. It trails behind as the figure moves."""
    c = _curve(np.array(points, float), 14); d = np.gradient(c, axis=0); d /= np.linalg.norm(d, axis=1, keepdims=True); s = np.cross(d, np.array([0.25, 0.1, 1.0])); s /= np.maximum(np.linalg.norm(s, axis=1, keepdims=True), 1e-6); o = np.cross(s, d); a = np.linspace(0, twist * 2 * np.pi, len(c))[:, None]; s = s * np.cos(a) + o * np.sin(a)
    f = sheet(np.stack([c + s * wide * k for k in (-1, -0.33, 0.33, 1)], 1), thick); start = np.array(points[0], float); long = np.linalg.norm(np.diff(c, axis=0), axis=1).sum()
    return Part(f, mat, color, tris, name, 0.0040, thin=thick * 0.68, sway=lambda x, y, z: sway * np.clip(np.linalg.norm(np.stack([x, y, z], -1) - start, axis=-1) / long, 0, 1) ** 1.4, phase=phase, **more)


def neckcloth(fig, color, mat="cloth", thick=0.018, high=1.012, tris=200, name="neckcloth", drop=0.05, **more):
    """A bandana or a scarf lying around the neck, with a corner in front."""
    big = 1.22 if fig.sex == "m" else 1; ring_ = [fig.at_chest(v(math.sin(a) * 0.052 * big, high - 0.018 * math.cos(a), math.cos(a) * 0.050 * big - 0.004)) for a in np.linspace(0, 2 * math.pi, 14, endpoint=False)]; f = strand(ring_, thick * 0.8, thick, steps=28, closed=True)
    if drop: f = fuse(f, strand([fig.at_chest(v(0, high - 0.014, 0.052 * big)), fig.at_chest(v(0, high - 0.03 - drop * 0.4, 0.062 * big)), fig.at_chest(v(0, high - 0.03 - drop, 0.068 * big))], [0.034 * big, 0.028 * big, 0.005], [0.010, 0.009, 0.005], out=[(0, 0, 1)] * 3, steps=8), k=0.008)
    return Part(rough(f, folds(0.003, 34, 21), 0.003), mat, color, tris, name, **more)


"""Ways to stand: arguments for `Figure`. Change hands and look for each character, so no two stand the same."""
POSES = {
    "hip": dict(hips=(0.018, 0, 0), hip=(-6, -8), sway=7, turn=10, hands=((0.225, 0.700, 0.010), (-0.300, 0.720, 0.120)), elbows=((1, 0, -1), (-1, -0.3, -0.6)), feet=((0.110, -0.020), (-0.115, 0.065)), toes=(28, -20), knees=((0.25, 0, 1), (-0.35, 0, 1))),
    "wide": dict(hips=(0.010, -0.016, 0), hip=(-3, -8), sway=4, turn=12, lean=2, hands=((0.300, 0.700, 0.075), (-0.340, 0.800, 0.210)), elbows=((1, 0.1, -0.7), (-1, -0.35, -0.4)), feet=((0.180, -0.040), (-0.150, 0.070)), toes=(36, -22), knees=((0.4, 0, 1), (-0.3, 0, 1))),
    "calm": dict(hips=(0.012, 0, 0), hip=(-4, -6), sway=4, turn=6, lean=-3, hands=((0.300, 0.840, 0.200), (-0.240, 0.640, 0.060)), elbows=((1, -0.6, -0.5), (-1, -0.3, -0.7)), feet=((0.100, -0.030), (-0.115, 0.055)), toes=(22, -24), knees=((0.2, 0, 1), (-0.3, 0, 1))),
    "stride": dict(hips=(0, -0.012, 0.02), hip=(2, 10), sway=-4, turn=-12, lean=6, hands=((0.280, 0.780, 0.190), (-0.270, 0.690, -0.090)), elbows=((0.8, -0.5, -0.8), (-0.8, 0.1, -1)), feet=((0.070, 0.150), (-0.085, -0.150)), lift=(0, 0.02), toes=(8, -14), knees=((0.1, 0, 1), (-0.15, 0, 1))),
    "crouch": dict(hips=(0, -0.110, -0.01), hip=(0, -14), sway=3, turn=16, lean=16, hands=((0.250, 0.700, 0.260), (-0.230, 0.660, 0.230)), elbows=((1, -0.4, -0.3), (-1, -0.4, -0.3)), feet=((0.190, 0.070), (-0.170, -0.090)), toes=(30, -36), knees=((0.7, 0, 1), (-0.8, 0, 0.8))),
}
