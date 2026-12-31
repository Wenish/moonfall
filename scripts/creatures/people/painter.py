"""Paints people as with a flat brush: every surface breaks into strokes of one tone with hard borders, dark cloth, one hard light from behind. Shadows are plum, light is cream, as everywhere in the game."""
import numpy as np
from kit.field import F
from .part import MATERIALS, rgb, step, mix, noise, settle

unit = lambda a: a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-9)
KEY = unit(np.array([0.52, 0.66, 0.55])); VIEW = unit(np.array([0.0, 0.18, 1.0])); HALF = unit(KEY + VIEW)
"""The light from behind, one color for each planet, so a dark figure still says where it's from."""
RIMS = {"cindra": 0xFF4638, "vitrix": 0x2FC4FF, "mosshara": 0x7EF25A, "nocthra": 0xC44CFF, "cafe": 0xFFB23E}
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


def strokes(p, n, size, tall=1.5, seed=0):
    """
    Groups places into flat brush strokes, by where they are and which way they face. Returns the way each stroke faces, a random number for it, and how close
    each place is to the next stroke: 0 on the border.
    """
    from scipy.spatial import cKDTree
    q = np.column_stack([p / (size * np.array([1, tall, 1])), n * 1.35]); drift = noise(p * 21, seed + 40)[:, None] * 0.9 + np.arange(6) * 0.37
    _, own = np.unique(np.floor(q * [1, 1, 1, 0.8, 0.8, 0.8] + drift).astype(np.int64), axis=0, return_inverse=True); own = own.ravel(); many = np.bincount(own); mean = lambda a: np.stack([np.bincount(own, a[:, c], len(many)) for c in range(a.shape[1])], 1) / many[:, None]
    seeds = mean(q)[many >= max(3, np.median(many) * 0.12)]
    if len(seeds) < 3: return n, np.full(len(p), 0.5), np.ones(len(p))
    d, i = cKDTree(seeds).query(q, k=2, workers=2); own = i[:, 0]; many = np.maximum(np.bincount(own, minlength=len(seeds)), 1); flat = unit(np.stack([np.bincount(own, n[:, c], len(seeds)) for c in range(3)], 1) / many[:, None]); luck = noise(seeds[:, :3] * 7.3 + seeds[:, 3:] * 3.1, seed + 41)
    return flat[own], luck[own], d[:, 1] - d[:, 0]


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
        strands = noise(np.stack([across * 330 + which * 17.3, along * 1.2 + which * 3.1, which * 1.0], 1), seed + 2) * 0.6 + noise(np.stack([across * 900 + which * 7.7, along * 4, which * 2.0], 1), seed + 3) * 0.4; bent = unit(n + unit(side) * ((strands - 0.5) * 0.7)[:, None])
        if g.tips is not None: base = mix(base, np.tile(rgb(g.tips), (len(p), 1)), step(0.45, 0.95, along + (strands - 0.5) * 0.3) * step(0.18, 0.26, g.long[i]))
        n_ = bent
    else: n_ = n
    # broken into flat strokes, each of one tone. A face is only cut a little: what it's made of says where its planes are
    cut = m.get("cut", 0) * (0.45 if part.name == "head" else 1); luck, border = np.full(len(p), 0.5), np.ones(len(p)); flat = n_
    if cut and len(p) > 20: flat, luck, border = strokes(q, n_, m["plane"] * part.stroke, 2.6 if strands is not None else 1.5, seed); flat = unit(n_ * (1 - cut) + flat * cut)
    L = 0.5 + 0.5 * (flat @ KEY); L = L * (0.55 + 0.45 * ao) + rough * m["grain"] + (luck - 0.5) * 0.15 * cut; t.light = np.clip(L, 0, 1); s = m["soft"]
    # three planes: shade, color, light. Skin has a warm border between shade and color, where light shines through
    dark = base * np.array(m["shadow"]) * m["deep"] * 1.15 + PLUM * 0.10; lit = np.clip(base * 1.14 + 0.02, 0, 1) * 0.86 + CREAM * 0.14 * base.max(1, keepdims=True) ** 0.5; a = step(0.56 - s, 0.56 + s, L); b = step(0.75 - s * 0.8, 0.75 + s * 0.8, L); c = step(0.86 - s * 0.6, 0.86 + s * 0.6, L); half = step(0.40 - s, 0.40 + s, L)
    out = mix(mix(mix(dark * 0.62, dark, half), base * 0.94, a), lit, b * 0.85); out = mix(out, np.clip(base * 1.45 + CREAM * 0.07, 0, 1), c * (0.0 if part.mat == "skin" else 0.30 if part.mat in ("metal", "gold") else 0.65)); out = out * (1 + (luck - 0.5) * 0.26 * cut)[:, None]
    # a brush leaves a lighter edge where one stroke meets the next
    out = mix(out, np.clip(out * 1.35 + 0.025, 0, 1), step(0.07, 0.01, border) * step(0.50, 0.70, L) * cut * 0.22)
    if m.get("warm"): out = mix(out, np.clip(base * [1.04, 0.66, 0.58], 0, 1), np.exp(-((L - 0.50) / 0.10) ** 2) * m["warm"])
    deep = step(0.62, 0.18, ao); out = mix(out, base * np.array(m["shadow"]) * m["deep"] * 0.45 + PLUM * 0.10, deep * (0.62 if part.mat == "skin" else 0.80))
    if person.ground and solid: low = step(0.55, 0.0, q[:, 1]); out = mix(out, out * [0.62, 0.52, 0.78], low * 0.55)
    # highlights: where the light would shine back to someone in front of it
    if strands is not None:
        sh = np.sqrt(np.clip(1 - (way @ HALF) ** 2, 0, 1)); band = sh ** (m["tight"] * 2.4) * step(-0.05, 0.35, n @ KEY) * step(0.30, 0.75, ao); streak = band * (0.35 + 0.9 * step(0.42, 0.72, strands)); out = mix(out, np.clip(base * 1.55 + CREAM * 0.22, 0, 1), np.clip(streak * m["shine"] * 1.25, 0, 0.85)); out = out * (0.82 + 0.34 * step(0.30, 0.70, strands))[:, None]
    elif m["shine"]:
        r = np.clip(unit(n * 0.45 + flat * 0.55) @ HALF, 0, 1) ** m["tight"]; tone = CREAM * (1 - m["tint"]) + np.clip(base * 1.7 + 0.08, 0, 1) * m["tint"]; hard = step(0.30, 0.62, r + rough * 0.18) if part.mat in ("metal", "gold", "suit", "leather") else r; out = mix(out, np.clip(tone, 0, 1), hard * m["shine"] * step(0.25, 0.7, ao))
        if part.mat in ("metal", "gold"):
            # metal mirrors a horizon: dark ground, bright line, sky
            up = n[:, 1] + n[:, 0] * 0.25 + rough * 0.06; out = mix(out, out * [0.45, 0.42, 0.62], step(-0.02, -0.16, up) * step(-0.75, -0.35, up) * 0.55); out = mix(out, np.clip(base * 1.35 + 0.16, 0, 1), np.exp(-((up - 0.10) / 0.07) ** 2) * 0.60 * ao)
    # one hard light from behind, and a little cool light on the other side
    side = person.side; hard = rgb(RIMS.get(person.rim, person.rim)); e = unit(n * 0.55 + flat * 0.45) @ unit(np.array([0.95 * side, 0.24, -0.26])) + rough * 0.08; e = step(0.74, 0.81, e) * step(-0.80, -0.50, n[:, 2]) * step(0.62, 0.40, n[:, 2]) * m["edge"] * (0.30 + 0.70 * ao)
    # from above behind, for the game's camera looks down: shoulders, hair and arms catch it
    over = unit(n * 0.5 + flat * 0.5) @ unit(np.array([0.42 * side, 0.80, -0.42])); e = np.maximum(e, step(0.80, 0.86, over) * m["edge"] * step(0.35, 0.75, ao) * (0.45 if part.mat == "skin" else 0.80)); out = mix(out, np.clip(hard * (0.62 + 0.55 * luck[:, None] + 0.25 * base.mean(1, keepdims=True)), 0, 1), np.clip(e * 1.05, 0, 0.90))
    e = flat @ unit(np.array([-0.85 * side, 0.10, 0.10])); e = step(0.74, 0.80, e) * m["edge"] * ao * (1 - a * 0.7); out = mix(out, out * 0.6 + rgb(person.fill) * 0.34, e * 0.60)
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
