"""
Heads. Sizes are in heads: the chin is at y = 0, the crown at y = 1, the face looks along +z. `Head.field` is the shape, `Head.paint` draws eyes,
brows, lips and make-up on it: they are painted, not modeled, because a face on the table is only as large as a fingernail.
"""
import numpy as np
from kit.field import *
from kit.field import F, Field
from .part import Part, rgb, step, mix, noise

"""What makes a face its own. All of these can be given to `Head`."""
LOOKS = {
    "f": dict(wide=1.0, jaw=1.00, chin=0.98, cheek=1.18, nose=1.0, bridge=0.95, brow=0.25, lips=0.92, eye=0.98, tilt=0.016, eyes_at=0.462, apart=0.146, open=0.74, lash=0.8, wing=0.7),
    "m": dict(wide=1.03, jaw=1.24, chin=1.35, cheek=0.9, nose=1.16, bridge=1.15, brow=1.0, lips=0.82, eye=0.88, tilt=0.004, eyes_at=0.474, apart=0.150, open=0.62, lash=0.40, wing=0.0),
}


class Head:
    def __init__(self, fig, skin=0xE8B394, eyes=0x3FA0E8, brows=0x2A1A20, lip=0xB8404E, shadow=None, blush=None, glow_eyes=0, gaze=(0, 0), smile=0.0, stubble=0.0, freckles=0.0, marks=None, liner=0x1A1018, brow_shape=(0, 0), old=0.0, **look):
        self.fig, self.sex = fig, fig.sex; fig.skin = skin; self.look = {**LOOKS[fig.sex], **look}
        self.c = dict(skin=rgb(skin), eyes=rgb(eyes), brows=rgb(brows), lip=rgb(lip), shadow=None if shadow is None else rgb(shadow), blush=rgb(blush) if blush is not None else rgb(skin) * [1.0, 0.72, 0.70], liner=rgb(liner))
        self.glow_eyes, self.gaze, self.smile, self.stubble, self.freckles, self.marks, self.brow_shape, self.old = glow_eyes, gaze, smile, stubble, freckles, marks, brow_shape, old
        self.local = self._shape(); self.field = self.put(self.local)
        self.skull = self.put(ball((0, 0.615, -0.075), (0.372 * self.look["wide"], 0.400, 0.452)))

    def put(self, field):
        """From heads to where the head is."""
        return move(field, self.fig.chin, self.fig.head, self.fig.size)
    def at(self, *p): return self.fig.hat(p)
    def inside(self, p): return ((np.asarray(p) - self.fig.chin) @ self.fig.head) / self.fig.size

    def _shape(self):
        L = self.look; w, j, m = L["wide"], L["jaw"], self.sex == "m"; e = L["eyes_at"]; a = L["apart"]
        skull = fuse(ball((0, 0.615, -0.075), (0.345 * w, 0.385, 0.430)), ball((0, 0.56, 0.10), (0.285 * w, 0.32, 0.29)), k=0.10)
        jaw = fuse(ball((0, 0.285, 0.115), ((0.262 if not m else 0.246) * w * (0.72 + 0.28 * j), 0.215, 0.245)), ball((0, 0.064, 0.262), (0.066 * L["chin"], 0.062, 0.070)), *[rod((k * 0.222 * w * (0.40 + 0.60 * j), 0.245, -0.01), (k * 0.056, 0.058, 0.250), 0.056, 0.046) for k in (1, -1)], k=0.085)
        f = fuse(skull, jaw, *[ball((k * 0.192 * w, 0.360, 0.205), (0.096, 0.085 * L["cheek"], 0.098)) for k in (1, -1)], k=0.075)
        # brow, and the hollow the eyes lie in
        f = fuse(f, *[rod((k * 0.045, e + 0.095, 0.352), (k * 0.215 * w, e + 0.108, 0.265), 0.030 + 0.012 * L["brow"]) for k in (1, -1)], k=0.055)
        f = cut(f, *[ball((k * a, e, 0.455), (0.098, 0.058, 0.115)) for k in (1, -1)], k=0.060)
        f = fuse(f, *[ball((k * a * 1.0, e - 0.004, 0.258), (0.104, 0.074, 0.082)) for k in (1, -1)], k=0.016)
        n = L["nose"]; b = L["bridge"]
        nose = fuse(rod((0, e + 0.055, 0.345), (0, 0.318, 0.424 + 0.016 * n), 0.020 * b, 0.028 * n), ball((0, 0.309, 0.428 + 0.016 * n), (0.036 * n, 0.031, 0.037)), *[ball((k * 0.036 * n, 0.295, 0.398), (0.023 * n, 0.020, 0.032)) for k in (1, -1)], k=0.026)
        f = fuse(f, nose, k=0.030); l = L["lips"]
        f = fuse(f, strand([(-0.088, 0.181 + 0.012 * self.smile, 0.335), (-0.032, 0.199, 0.390), (0, 0.193, 0.396), (0.032, 0.199, 0.390), (0.088, 0.181 + 0.012 * self.smile, 0.335)], np.array([0.006, 0.017, 0.016, 0.017, 0.006]) * l, np.array([0.006, 0.018, 0.018, 0.018, 0.006]), out=[(0, 0, 1)] * 5, steps=13), ball((0, 0.155, 0.370), (0.066, 0.023 * l, 0.034)), k=0.018)
        f = cut(f, strand([(-0.085, 0.178 + 0.014 * self.smile, 0.352), (0, 0.175, 0.416), (0.085, 0.178 + 0.014 * self.smile, 0.352)], 0.0045, 0.012, out=[(0, 0, 1)] * 3, steps=11), k=0.010)
        ears = [fuse(cut(pillow((k * 0.352 * w, 0.425, -0.055), (0.030, 0.092, 0.058), 2.4), ball((k * 0.388 * w, 0.432, -0.040), (0.020, 0.060, 0.034)), k=0.012)) for k in (1, -1)]
        return fuse(f, *ears, k=0.018)

    # ------------------------------------------------ paint
    def paint(self, t):
        """Draws the face. `t` is a Paint, see painter.py: `t.p` places, `t.color` and `t.glow` to change, all after the light."""
        q = self.inside(t.p); L, c = self.look, self.c; x, y, z = q.T; ax = np.abs(x); side = np.sign(x); front = step(0.06, 0.16, z)
        e = L["eyes_at"]; a = L["apart"]; out = t.color; n = noise(q * 26, 5) - 0.5
        # the dark side of a woman's cheeks and chin keeps some of her skin's color, or it looks like a beard
        if self.sex == "f": out = mix(out, np.maximum(out, c["skin"] * [0.80, 0.58, 0.54]), step(0.46, 0.36, y) * step(-0.05, 0.06, z) * 0.85)
        # warmth where blood is close: cheeks, nose, ears, lips
        blush = np.exp(-(((ax - 0.205) / 0.095) ** 2 + ((y - 0.335) / 0.070) ** 2)) * (0.22 if self.sex == "f" else 0.14); blush = np.maximum(blush, np.exp(-((x / 0.05) ** 2 + ((y - 0.312) / 0.045) ** 2)) * 0.30) * front
        out = mix(out, out * 0.35 + c["blush"] * t.light[:, None] * 0.65, blush)
        # cheekbones: shade below, light above
        out = mix(out, out * [0.72, 0.52, 0.60], np.exp(-(((ax - 0.225 - (y - 0.26) * 0.35) / 0.050) ** 2 + ((y - 0.255) / 0.070) ** 2)) * (0.34 if self.sex == "f" else 0.44) * front)
        out = mix(out, np.minimum(out * 1.16 + 0.035, 1), np.exp(-(((ax - 0.190) / 0.070) ** 2 + ((y - 0.395 - (ax - 0.19) * 0.5) / 0.022) ** 2)) * 0.55 * front)
        # the nose: a light down its ridge, shade beside and under it
        ridge = step(0.28, 0.34, y) * (1 - step(e + 0.02, e + 0.09, y)); out = mix(out, np.minimum(out * 1.17 + 0.03, 1), np.exp(-(x / 0.012) ** 2) * ridge * front * 0.65)
        out = mix(out, out * [0.74, 0.54, 0.62], np.exp(-((ax - 0.040) / 0.014) ** 2) * ridge * front * 0.42)
        under = np.exp(-((x / (0.050 * L["nose"])) ** 2 + ((y - 0.276) / 0.012) ** 2)); out = mix(out, out * [0.58, 0.36, 0.44], under * front * 0.75)
        nostril = np.exp(-(((ax - 0.021 * L["nose"]) / 0.011) ** 2 + ((y - 0.286) / 0.0070) ** 2)); out = mix(out, rgb(0x3A1420), nostril * front * 0.85)
        if self.freckles: spots = step(0.70, 0.78, noise(q * 62, 9)) * np.exp(-((ax / 0.24) ** 4 + ((y - 0.345) / 0.075) ** 2)) * front; out = mix(out, self.c["blush"] * 0.72, spots * self.freckles)
        if self.old:
            # laughter lines and tired eyes, as few strokes
            fold = np.exp(-((ax - 0.098 - (0.28 - y) * 0.42) / 0.0075) ** 2) * step(0.155, 0.185, y) * (1 - step(0.255, 0.285, y)); crow = sum(np.exp(-((y - e - k * 0.022 + (ax - a - 0.105) * k * 0.35) / 0.0045) ** 2) for k in (-1, 0, 1)) * step(a + 0.105, a + 0.118, ax) * (1 - step(a + 0.135, a + 0.155, ax)); lines = sum(np.exp(-((y - h - 0.008 * np.cos(x * 14)) / 0.005) ** 2) for h in (0.665, 0.705)) * (1 - step(0.10, 0.17, ax)) * 0.6
            out = mix(out, out * [0.62, 0.42, 0.48], np.clip(fold + crow * 0.8 + lines, 0, 1) * self.old * front)
        if self.stubble:
            beard = np.maximum(1 - step(0.02, 0.10, np.abs(y - 0.232) + step(0.10, 0.12, ax)), step(0.0, 0.10, 0.215 - y + np.maximum(ax - 0.10, 0) * 1.4)) * step(-0.12, 0.04, z); beard = beard * (1 - np.exp(-((x / 0.085) ** 4 + ((y - 0.177) / 0.032) ** 4))); out = mix(out, c["brows"] * 0.9 * (0.6 + 0.5 * t.light[:, None]), beard * self.stubble * (0.62 + 0.5 * n))
        # ---------------- lips
        s = self.smile; l = L["lips"]; mouth = 0.176 + 0.030 * s * (ax / 0.088) ** 2; w = 0.086 + 0.010 * s; u = np.clip(ax / w, 0, 1.2)
        top = mouth + (0.031 * l * (1 - u ** 2.2) - 0.0070 * np.exp(-(x / 0.018) ** 2)); low = mouth - 0.036 * l * np.maximum(1 - u ** 2.4, 0); soft = 0.0035
        upper = step(-soft, soft, top - y) * step(-soft, soft, y - mouth) * (u < 1.05) * front; lower = step(-soft, soft, mouth - y) * step(-soft, soft, y - low) * (u < 1.02) * front
        lip = c["lip"] * (0.62 + 0.45 * t.light[:, None]); strong = 0.92 if self.sex == "f" else 0.60
        out = mix(out, lip * 0.76, upper * strong); out = mix(out, lip * 1.10, lower * strong); out = mix(out, np.minimum(lip * 1.25 + 0.20, 1), np.exp(-(((x + 0.012) / 0.030) ** 2 + ((y - mouth + 0.017 * l) / 0.0055) ** 2)) * (0.75 if self.sex == "f" else 0.20) * front)
        out = mix(out, rgb(0x451420), np.exp(-((y - mouth) / 0.0046) ** 2) * (1 - step(w * 0.96, w * 1.10, ax)) * front * 0.92); out = mix(out, out * [0.62, 0.42, 0.50], np.exp(-(((ax - w * 1.05) / 0.010) ** 2 + ((y - mouth) / 0.010) ** 2)) * 0.7 * front)
        out = mix(out, out * [0.72, 0.52, 0.60], np.exp(-((x / 0.050) ** 2 + ((y - 0.114) / 0.012) ** 2)) * 0.55 * front)
        # ---------------- eyes
        hw, hu, hl = 0.088 * L["eye"], 0.047 * L["eye"] * L["open"], 0.030 * L["eye"] * (0.6 + 0.4 * L["open"]); k = (ax - a) / hw; tilt = L["tilt"] * k; kk = np.abs(np.clip(k, -1.5, 1.5))
        up = e + tilt + hu * (1 - np.minimum(kk, 1.4) ** 2.3) * (1 - 0.10 * k); dn = e + tilt - hl * (1 - np.minimum(kk, 1.4) ** 2.0) * (1 + 0.18 * k); soft = 0.0040
        if c["shadow"] is not None: sh = np.exp(-(((ax - a - 0.018) / 0.105) ** 2 + ((y - e - tilt - 0.045) / 0.036) ** 2)) * front * step(-0.02, 0.01, y - up); out = mix(out, c["shadow"] * (0.55 + 0.5 * t.light[:, None]), sh * 0.78)
        socket = np.exp(-(((ax - a + 0.030) / 0.100) ** 2 + ((y - e - 0.052) / 0.026) ** 2)) * front; out = mix(out, out * [0.70, 0.48, 0.56], socket * (0.62 if self.sex == "f" else 0.78))
        out = mix(out, out * [0.70, 0.50, 0.60], np.exp(-((y - dn + 0.020) / 0.0095) ** 2) * (kk < 1.0) * front * (0.30 + 0.4 * self.old))
        inside = step(-soft, soft, up - y) * step(-soft, soft, y - dn) * (kk < 1.02) * front
        white = rgb(0xDCD6E0) * (1 - 0.50 * step(0.030, 0.0, up - y))[:, None] * (1 - 0.18 * kk ** 3)[:, None]; out = mix(out, white, inside)
        gx, gy = self.gaze; ix = ax * side - (a * side + gx); iy = y - (e + 0.006 + gy); r = np.hypot(ix, iy); R = 0.0435 * (0.55 + 0.45 * L["eye"]) if self.sex == "f" else 0.0385
        spoke = 0.88 + 0.24 * (noise(np.stack([np.arctan2(iy, ix) * 5, r * 0, r * 0], 1), 3)); iris = mix(c["eyes"] * 0.40, np.minimum(c["eyes"] * 1.25 + 0.10, 1), step(0.030, -0.030, iy)) * spoke[:, None]; iris = mix(iris, c["eyes"] * 0.22, step(R * 0.76, R * 0.96, r)); disc = inside * step(R + soft, R - soft, r)
        out = mix(out, iris, disc); glow = disc * self.glow_eyes; out = mix(out, rgb(0x0C0810) if self.glow_eyes < 0.8 else np.minimum(c["eyes"] * 0.4 + 0.75, 1), inside * step(R * 0.46 + soft, R * 0.46 - soft, r) * (1 if self.glow_eyes < 0.8 else 0.8))
        shine = step(0.0100, 0.0070, np.hypot(ix + 0.013, iy - 0.010)); out = mix(out, np.array([1.0, 1.0, 1.0]), np.clip(shine, 0, 1) * inside)
        # lids: a thick line above that runs out into a wing, a fine one below, a crease
        thick = (0.0085 + 0.0055 * L["lash"]) * (0.55 + 0.75 * step(-1.0, 0.9, k)); lid = step(-thick, -thick * 0.55, y - up - thick * 0.6) * step(thick * 0.9, thick * 0.45, y - up - thick * 0.35) * (kk < 1.04)
        wing = L["wing"] * step(0.92, 1.02, k) * step(1.0 + 0.36 * L["wing"], 1.0 + 0.30 * L["wing"], k) * step(0.0085, 0.0040, np.abs(y - (e + L["tilt"] + 0.004 + (k - 1) * 0.052)) + np.maximum(k - 1, 0) * 0.012)
        out = mix(out, c["liner"], np.clip(np.maximum(lid, wing), 0, 1) * front); glow = glow * (1 - np.clip(np.maximum(lid, wing), 0, 1))
        out = mix(out, c["liner"] * 0.5 + c["skin"] * 0.28, step(0.0055, 0.0020, np.abs(y - dn + 0.001)) * (kk < 1.0) * step(-1.0, 0.2, k) * front * (0.75 if self.sex == "f" else 0.6))
        out = mix(out, out * [0.52, 0.32, 0.40], np.exp(-((y - up - 0.026 * L["open"] - 0.004) / 0.0042) ** 2) * (kk < 0.98) * front * 0.75)
        # brows: hairs over a soft base, thicker at the inner end
        lift, frown = self.brow_shape; b = (ax - 0.058) / (0.200 - 0.010 * (self.sex == "m")); by = e + (0.084 if self.sex == "f" else 0.076) + 0.030 * np.sin(np.clip(b, 0, 1) * 2.35) * (1 if self.sex == "f" else 0.55) + lift * 0.02 - frown * 0.030 * (1 - np.clip(b, 0, 1)); bt = (0.0175 if self.sex == "f" else 0.0240) * (1 - 0.62 * step(0.45, 1.0, b)) * step(-0.05, 0.10, b)
        hairs = 0.80 + 0.40 * (noise(np.stack([ax * 90 + y * 60, y * 18, z * 0], 1), 7) - 0.5); out = mix(out, c["brows"] * (0.75 + 0.35 * t.light[:, None]), step(bt * 1.25, bt * 0.75, np.abs(y - by)) * (b > -0.05) * step(1.05, 0.97, b) * front * hairs)
        t.color[:] = out; t.glow[:] = np.maximum(t.glow, glow)
        if self.marks: self.marks(t, q)

    def part(self, tris=900, **more):
        return Part(self.field, "skin", self.c["skin"], tris, "head", 0.0026, paint=self.paint, fine=2.3, ink=0.6, line=0.30, **more)
