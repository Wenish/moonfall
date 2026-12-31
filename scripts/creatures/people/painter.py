"""Paints people: soft planes of light like a painted poster, not the hewn planes of the creatures, but with the same plum shadows, cream light and ink."""
import numpy as np
from kit.field import F
from .part import MATERIALS, rgb, step, mix, noise, settle

unit = lambda a: a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-9)
KEY = unit(np.array([0.34, 0.72, 0.62])); VIEW = unit(np.array([0.0, 0.18, 1.0])); HALF = unit(KEY + VIEW)
"""Neon from behind: pink on its right, cyan on its left, as in every picture of the game."""
PINK, CYAN = (unit(np.array([-0.90, 0.18, -0.36])), rgb(0xFF3F9E)), (unit(np.array([0.90, 0.24, -0.34])), rgb(0x35D8E8))
CREAM, PLUM = np.array([1.0, 0.94, 0.84]), np.array([0.13, 0.07, 0.24])


class Paint:
    """What `paint` functions of parts get: `p` places, `n` directions, `light` 0 to 1, `open` how open it lies, and `color` and `glow` to change."""
    def __init__(self, p, n): self.p, self.n = p, n


def near(part, fields, p, n, reach=0.012):
    """How far each point is from other parts that rise above it there: that's where the ink goes."""
    out = np.full(len(p), reach, F)
    for f in fields:
        if f is part.field: continue
        ok = ((p > f.low - reach) & (p < f.high + reach)).all(1)
        if not ok.any(): continue
        i = np.flatnonzero(ok); d = f(p[i]); close = (d < reach) & (d > -reach); i, d = i[close], d[close]
        if not len(i): continue
        above = f(p[i] + n[i] * F(0.006)) < d - 0.0008; out[i] = np.where(above, np.minimum(out[i], np.maximum(d, 0)), out[i])
    return out


def openness(p, n, fields):
    """How open each point is to the light, 0 to 1."""
    shut = np.zeros(len(p), F)
    for reach, weight in ((0.010, 0.55), (0.026, 0.60), (0.060, 0.50)):
        q = p + n * F(reach); d = np.full(len(p), reach, F)
        for f in fields:
            ok = ((q > f.low - reach) & (q < f.high + reach)).all(1)
            if ok.any(): i = np.flatnonzero(ok); d[i] = np.minimum(d[i], f(q[i]))
        shut += np.clip(reach - d, 0, reach * 1.5) / reach * weight
    return np.clip(1 - shut * 0.62, 0.05, 1)


def paint(part, person, p, seed=0, n=None):
    """Color and glow of points on a part. The order is a painter's: planes of light, reflected light, highlights, details, ink."""
    fields = [q.field for q in person.parts if q.mat not in ("holo",) or q is part]
    p = np.asarray(p, F); f = part.field
    if n is None: p, n = settle(f, p, 0.006)
    n = n.astype(float); m = MATERIALS[part.mat]; base = np.tile(rgb(part.color), (len(p), 1)) if not callable(part.color) else part.color(p); t = Paint(p, n)
    solid = part.mat not in ("neon", "holo"); ao = openness(p, n.astype(F), fields).astype(float) if solid else np.ones(len(p)); t.open = ao; q = p.astype(float)
    grain = noise(q * [46, 20, 46], seed) - 0.5; fine = noise(q * [120, 46, 120], seed + 1) - 0.5; rough = grain * 0.65 + fine * 0.35
    way = strands = None
    if part.guide is not None:
        from scipy.spatial import cKDTree
        g = part.guide; d, i = cKDTree(g.at).query(p); way, along, which = g.way[i], g.along[i], g.which[i]; o = q - g.at[i]; side = np.cross(n, way); across = (o * unit(side)).sum(1)
        strands = noise(np.stack([across * 760 + which * 17.3, along * 2.2 + which * 3.1, which * 1.0], 1), seed + 2) * 0.6 + noise(np.stack([across * 1700 + which * 7.7, along * 4, which * 2.0], 1), seed + 3) * 0.4; bent = unit(n + unit(side) * ((strands - 0.5) * 0.9)[:, None])
        if g.tips is not None: base = mix(base, np.tile(rgb(g.tips), (len(p), 1)), step(0.45, 0.95, along + (strands - 0.5) * 0.3) * step(0.18, 0.26, g.long[i]))
        n_ = bent
    else: n_ = n
    L = 0.5 + 0.5 * (n_ @ KEY); L = L * (0.62 + 0.38 * ao) + rough * m["grain"]; t.light = np.clip(L, 0, 1); s = m["soft"]
    # three planes: shade, color, light. Skin has a warm border between shade and color, where light shines through
    dark = base * np.array(m["shadow"]) * m["deep"] * 1.15 + PLUM * 0.10; lit = np.clip(base * 1.14 + 0.02, 0, 1) * 0.86 + CREAM * 0.14 * base.max(1, keepdims=True) ** 0.5; a = step(0.52 - s, 0.52 + s, L); b = step(0.80 - s * 0.8, 0.80 + s * 0.8, L)
    out = mix(mix(dark, base, a), lit, b * 0.85)
    if m.get("warm"): out = mix(out, np.clip(base * [1.04, 0.66, 0.58], 0, 1), np.exp(-((L - 0.50) / 0.10) ** 2) * m["warm"])
    deep = step(0.62, 0.18, ao); out = mix(out, base * np.array(m["shadow"]) * m["deep"] * 0.45 + PLUM * 0.10, deep * (0.62 if part.mat == "skin" else 0.80))
    if person.ground and solid: low = step(0.55, 0.0, q[:, 1]); out = mix(out, out * [0.62, 0.52, 0.78], low * 0.55)
    # highlights: where the light would shine back to someone in front of it
    if strands is not None:
        sh = np.sqrt(np.clip(1 - (way @ HALF) ** 2, 0, 1)); band = sh ** (m["tight"] * 2.4) * step(-0.05, 0.35, n @ KEY) * step(0.30, 0.75, ao); streak = band * (0.35 + 0.9 * step(0.42, 0.72, strands)); out = mix(out, np.clip(base * 1.55 + CREAM * 0.22, 0, 1), np.clip(streak * m["shine"] * 1.25, 0, 0.85)); out = out * (0.80 + 0.40 * strands)[:, None]
    elif m["shine"]:
        r = np.clip(n @ HALF, 0, 1) ** m["tight"]; tone = CREAM * (1 - m["tint"]) + np.clip(base * 1.7 + 0.08, 0, 1) * m["tint"]; hard = step(0.30, 0.62, r + rough * 0.18) if part.mat in ("metal", "gold", "suit", "leather") else r; out = mix(out, np.clip(tone, 0, 1), hard * m["shine"] * step(0.25, 0.7, ao))
        if part.mat in ("metal", "gold"):
            # metal mirrors a horizon: dark ground, bright line, sky
            up = n[:, 1] + n[:, 0] * 0.25 + rough * 0.06; out = mix(out, out * [0.45, 0.42, 0.62], step(-0.02, -0.16, up) * step(-0.75, -0.35, up) * 0.55); out = mix(out, np.clip(base * 1.35 + 0.16, 0, 1), np.exp(-((up - 0.10) / 0.07) ** 2) * 0.60 * ao)
    for (way_, tone), k in ((PINK, 1.0), (CYAN, 0.95)):
        e = n @ way_ + rough * 0.10; e = (step(0.80, 0.97, e) * 0.75 + step(0.45, 0.95, e) * 0.10) * m["edge"] * k * (0.25 + 0.75 * ao); out = mix(out, np.clip(tone * (0.62 + 0.40 * base.mean(1, keepdims=True)) + base * 0.30, 0, 1), e * 0.80)
    glow = np.full(len(p), float(part.glow)); 
    if part.glow: hot = np.clip(base * (0.92 + 0.16 * fine[:, None] + 0.10), 0, 1); out = mix(out, hot, np.full(len(p), min(1, part.glow * 1.2)))
    if strands is not None and part.guide.glow_tips: k = step(0.55, 0.95, along) * part.guide.glow_tips; glow = np.maximum(glow, k); out = mix(out, np.clip(rgb(part.guide.tips) * 1.1, 0, 1), k * 0.7)
    t.color, t.glow = out, glow
    if part.paint: part.paint(t)
    out, glow = np.clip(t.color, 0, 1), np.clip(t.glow, 0, 1)
    # ink where something lies on it, thin and broken by the brush
    if part.ink and solid:
        d = near(part, fields, p, n.astype(F)); w = 0.0022 + 0.0016 * (1 - t.light) + grain * 0.0012; line = step(w * 1.5, w * 0.7, d); halo = step(0.0105, 0.001, d) * 0.42; k = np.clip(np.maximum(line * 0.92, halo) * part.ink, 0, 1) * (1 - glow * 0.7); out = mix(out, base * 0.10 + PLUM * 0.35, k)
    # purer colors, deeper darks
    gray = out.mean(1, keepdims=True); rich = np.clip(gray + (out - gray) * 1.12, 0, 1); return np.clip(rich, 0, 1), glow, ao, n
