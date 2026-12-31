"""Weapons and small things. Guns are made around their grip: +y runs up through the fist to the thumb, +z to where they shoot."""
import math
import numpy as np
from kit.field import *
from kit.field import F, Field
from .part import Part, rgb, step, mix, noise, draw, line


def revolver(size=1.0, long=1.0, fat=1.0, metal=0x8A90A8, grip=0x3A2028, core=0xFF5A2A, gold=None, name="gun", tris=(200, 60, 70), chambers=6, engraved=False):
    """Returns a function that places it: `gun(hand.place)` gives its parts. The drum is lit from inside."""
    s = size; z0 = 0.045; L = 0.115 * long; f = fat
    handle = strand([(0, -0.050, -0.020), (0, -0.018, -0.006), (0, 0.018, 0.004)], [0.0145, 0.0125, 0.0140], [0.0090 * f, 0.0085 * f, 0.0095 * f], out=[(1, 0, 0)] * 3, steps=7, tip=0.35)
    frame_ = fuse(box((0, 0.034, 0.030), (0.017 * f, 0.040, 0.062), 0.005), box((0, 0.0545, 0.034), (0.010 * f, 0.007, 0.070), 0.002), rod((0, 0.050, -0.008), (0, 0.064, -0.020), 0.0045, 0.0060), k=0.004); frame_ = cut(frame_, box((0, 0.034, 0.034), (0.05, 0.030, 0.034), 0.003))
    guard = move(ring((0, 0, 0), 0.0145, 0.0028), (0, 0.002, 0.028), turn(0, 0, 90))
    barrel = fuse(rod((0, 0.044, 0.056), (0, 0.044, 0.056 + L), 0.0092 * f), box((0, 0.029, 0.056 + L * 0.42), (0.0090 * f, 0.012, L * 0.80), 0.003), box((0, 0.0545, 0.056 + L * 0.5), (0.0050 * f, 0.005, L * 0.96), 0.0015), move(ring((0, 0, 0), 0.0092 * f, 0.0032 * f), (0, 0.044, 0.054 + L), turn(90, 0, 0)), box((0, 0.060, 0.050 + L), (0.0032, 0.009, 0.008), 0.001), k=0.003); barrel = cut(barrel, rod((0, 0.044, 0.050 + L), (0, 0.044, 0.09 + L), 0.0058 * f))
    drum = move(lathe([(0, -0.0165), (0.0170 * f, -0.0165), (0.0185 * f, -0.010), (0.0185 * f, 0.010), (0.0170 * f, 0.0165), (0, 0.0165)], 0.002), (0, 0.036, 0.034), turn(90, 0, 0)); a = [2 * math.pi * i / chambers for i in range(chambers)]
    flutes = [rod((math.sin(t) * 0.0205 * f, 0.036 + math.cos(t) * 0.0205 * f, 0.020), (math.sin(t) * 0.0205 * f, 0.036 + math.cos(t) * 0.0205 * f, 0.041), 0.0048 * f) for t in a]; lit = rgb(core); gold_ = None if gold is None else rgb(gold)
    def gun(place, tag=""):
        inv = _inverse(place, s)
        def glowing(t):
            q = inv(t.p); an = np.arctan2(q[:, 0], q[:, 1] - 0.036); w = np.abs(((an * chambers / (2 * math.pi)) % 1) - 0.5) * 2; r = np.hypot(q[:, 0], q[:, 1] - 0.036); on = step(0.62, 0.80, w) * (r > 0.012 * f) * step(0.0135, 0.0115, np.abs(q[:, 2] - 0.034)); t.color[:] = mix(t.color, np.minimum(lit * 1.1 + 0.12, 1), on); t.glow[:] = np.maximum(t.glow, on)
        def body(t):
            q = inv(t.p); x, y, z = q.T; line = step(0.0016, 0.0009, np.abs(y - 0.044)) * (z > 0.066) * (z < 0.046 + L) * (np.abs(x) > 0.006 * f); hot = step(0.0085 * f, 0.0070 * f, np.hypot(x, y - 0.044)) * (z > 0.052 + L); on = np.maximum(line, hot); t.color[:] = mix(t.color, np.minimum(lit * 1.1 + 0.10, 1), on); t.glow[:] = np.maximum(t.glow, on)
            if gold_ is not None: g = step(0.0032, 0.0022, np.abs((z * 1.0 + np.sin(y * 420) * 0.0018) % 0.024 - 0.012)) * (z > 0.05) * (np.abs(x) > 0.0035) * (1 - line) * (y < 0.040); g = np.maximum(g, step(0.044 + L, 0.047 + L, z) * (hot < 0.5)); t.color[:] = mix(t.color, gold_ * (0.35 + 0.95 * t.light[:, None]), g * (1 - on))
        return [Part(place(fuse(frame_, guard, barrel, k=0.002), size=s), "metal", metal, tris[0], f"{name}{tag}", 0.0030, paint=body, fine=1.5), Part(place(cut(drum, *flutes, k=0.001), size=s), "metal", metal, tris[1], f"{name}{tag}-drum", 0.0030, paint=glowing, fine=1.5), Part(place(handle, size=s), "leather", grip, tris[2], f"{name}{tag}-grip", 0.0034)]
    return gun


def rifle(size=1.0, long=1.0, metal=0xA8B4CC, body=0x3A4460, core=0x40E5F0, scope=True, stock=True, fat=1.0, double=False, gold=None, tris=(150, 90, 60), name="rifle", drum=False):
    """A long gun around its grip, like `revolver`. `double` has two barrels side by side."""
    L, f = 0.30 * long, fat; xs = (-0.0085 * f, 0.0085 * f) if double else (0,); lit = rgb(core); g_ = None if gold is None else rgb(gold)
    pipes = fuse(*[rod((x, 0.040, 0.05), (x, 0.040, 0.06 + L), 0.0078 * f) for x in xs], *[move(ring((0, 0, 0), 0.0078 * f, 0.0035 * f), (x, 0.040, 0.055 + L), turn(90, 0, 0)) for x in xs], box((0, 0.040, 0.06 + L * 0.94), (0.017 * f + 2 * max(xs), 0.020, 0.030), 0.004) if not double else None, k=0.002)
    hull = fuse(box((0, 0.034, 0.030), (0.022 * f, 0.034, 0.120), 0.006), box((0, 0.028, 0.055 + L * 0.28), (0.024 * f + max(xs), 0.026, L * 0.42), 0.007), strand([(0, 0.020, 0.0), (0, -0.018, -0.010), (0, -0.044, -0.022)], [0.0135, 0.0120, 0.0135], [0.0095, 0.0085, 0.0090], out=[(1, 0, 0)] * 3, steps=6), move(ring((0, 0, 0), 0.0140, 0.0028), (0, 0.004, 0.026), turn(0, 0, 90)), k=0.004)
    if stock: hull = fuse(hull, strand([(0, 0.032, -0.025), (0, 0.020, -0.075), (0, 0.006, -0.135)], [0.013, 0.014, 0.026], [0.0095 * f, 0.0095 * f, 0.0110 * f], out=[(1, 0, 0)] * 3, steps=7, tip=0.25), k=0.005)
    if drum: hull = fuse(hull, move(lathe([(0, -0.018), (0.024, -0.018), (0.026, -0.010), (0.026, 0.010), (0.024, 0.018), (0, 0.018)], 0.002), (0, 0.012, 0.075), turn(90, 0, 0)), k=0.002)
    def gun(place, tag=""):
        inv = _inverse(place, size)
        def shine(t):
            x, y, z = inv(t.p).T; r = np.min([np.hypot(x - c, y - 0.040) for c in xs], 0); draw(t, np.maximum(step(0.0070 * f, 0.0058 * f, r) * (z > 0.053 + L), line(y - 0.040, 0.0016) * (np.abs(x) > 0.006) * (z > 0.07) * (z < 0.04 + L)), lit, 1)
            if g_ is not None: draw(t, step(0.050 + L, 0.053 + L, z) * (r > 0.0070 * f), g_)
        def panel(t): x, y, z = inv(t.p).T; draw(t, np.maximum(line(y - 0.036, 0.0024) * (z > -0.01) * (z < 0.05 + L * 0.45), step(0.45, 0.65, np.abs(((z * 60) % 1) - 0.5) * 2) * (np.abs(y - 0.022) < 0.0035) * (z > 0.07) * (z < 0.04 + L * 0.45)) * (np.abs(x) > 0.006), lit, 1)
        parts = [Part(place(pipes, size=size), "metal", metal, tris[1], f"{name}{tag}-barrel", 0.0032, paint=shine), Part(place(hull, size=size), "suit", body, tris[0], f"{name}{tag}", 0.0034, paint=panel)]
        if scope:
            glass = fuse(rod((0, 0.066, 0.005), (0, 0.066, 0.075), 0.0095), rod((0, 0.066, 0.068), (0, 0.066, 0.085), 0.0095, 0.0125), box((0, 0.056, 0.04), (0.007, 0.014, 0.030), 0.002), k=0.002); parts.append(Part(place(glass, size=size), "metal", metal, tris[2], f"{name}{tag}-scope", 0.0034, paint=lambda t: draw(t, step(0.083, 0.0855, inv(t.p)[:, 2]), lit, 1)))
        return parts
    return gun


def floating(at, up, out):
    """A place in the air for a thing, like `grip.place`: its +y along `up`, its +z along `out`."""
    m = frame(up, out); return lambda thing, at_=(0, 0, 0), size=1.0, **_: move(thing, v(*at) + (m @ v(*at_)), m, size)


def _inverse(place, size):
    """What undoes a placement, found by trying: placing only turns, scales and moves."""
    probe = [place(ball(p, 0.01), size=size) for p in ((0, 0, 0), (1, 0, 0), (0, 1, 0), (0, 0, 1))]; c = [np.asarray((b.low + b.high) / 2, float) for b in probe]; m = np.stack([c[i + 1] - c[0] for i in range(3)], 1); inv = np.linalg.inv(m); return lambda p: (np.asarray(p, float) - c[0]) @ inv.T


def holster(fig, i, color, t=0.17, size=1.0, gun=None, mat="leather", tris=110, trim=0xFFB45E, side=1.0):
    """On the outside of the thigh, with two straps around it."""
    p, d = fig.spot("leg", i, t); k = 1 if i == 0 else -1; out = v(k, 0, 0.15); out = out - v(*d) * (out @ v(*d)); out = out / np.linalg.norm(out); r = 0.071 if fig.sex == "f" else 0.076; at = p + out * r * side; m = frame(-v(*d), out); lit = rgb(trim)
    pouch = move(fuse(strand([(0, 0.052, 0.002), (0, 0, 0.002), (0, -0.062, -0.002)], [0.024, 0.021, 0.013], [0.0125, 0.0115, 0.0085], steps=7, tip=0.4), k=0), at, m, size); inv = lambda q: ((np.asarray(q) - at) @ m) / size
    def paint(t_):
        q = inv(t_.p); e = step(0.0030, 0.0018, np.abs(np.abs(q[:, 0]) - (0.0165 + q[:, 1] * 0.07))) * (q[:, 2] > 0.004); t_.color[:] = mix(t_.color, lit, e); t_.glow[:] = np.maximum(t_.glow, e * 0.9)
    parts = [Part(pouch, mat, color, tris, f"holster{i}", 0.0036, paint=paint)]
    for u in (t - 0.055, t + 0.045):
        q, e = fig.spot("leg", i, u); parts.append(Part(both(grow(fig.leg[i], 0.0125), near_line_([q - v(*e) * 0.006, q + v(*e) * 0.006], 0.12, e)), mat, color, 70, f"strap{i}{u:.2f}", 0.0040))
    if gun: parts += gun(lambda f, at_=(0, 0, 0), up=None, out=None, size=1.0: move(f, at + (m @ v(0, 0.052, 0.006)), m @ turn(90 + 14, 0, 0) @ turn(0, 0, 0), size), f"h{i}")
    return parts


def near_line_(points, r, way):
    from .figure import near_line
    return near_line(points, r, way, way)


def badge(size=0.02, points=5, thick=0.006, inner=0.5, hole=0.0):
    """A sheriff star that faces +z, with little balls on its tips."""
    f = fuse(plate(outline(star(size, size * inner, points)), thick, 0.001), *[ball((math.cos(a) * size, math.sin(a) * size, 0), size * 0.13) for a in [math.pi / 2 + i * 2 * math.pi / points for i in range(points)]], k=0.0015)
    return cut(f, rod((0, 0, -1), (0, 0, 1), size * hole)) if hole else f
