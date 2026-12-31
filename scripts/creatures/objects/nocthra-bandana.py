"""Outlaw's Bandana: black cloth with half a skull on it. In the dark only the skull is there."""
from people import *

PINK, VIOLET, BONE = 0xFF4FC0, 0xA06CFF, 0xF0E4FF
PERSON = p = Person(rim="nocthra"); HEIGHT = 1.8
fig = Figure("m", look=(2, -14, 0)); head = Head(fig, skin=0x2A2438, jaw=1.12); S = 3.7; c = np.asarray(fig.hat((0, 0.5, 0)))
def jaw_(t, q):
    x, y, z = q.T; ax = np.abs(x); near_ = z > -0.05; grin = np.abs(y - 0.165 - 0.35 * ax ** 2) ; teeth = step(0.085, 0.075, grin) * (np.abs(((x / 0.062) % 1) - 0.5) < 0.40) * step(0.30, 0.27, ax) * (grin > 0.008)
    nose = step(0.012, -0.006, np.maximum(ax * 1.4 + (y - 0.40) * 0.55, 0.315 - y)); cheek = step(0.02, 0.0, np.abs(np.hypot((ax - 0.27) * 1.0, (y - 0.33) * 1.2) - 0.075) - 0.012)
    draw(t, teeth * near_, BONE, 1); draw(t, (line(grin - 0.105, 0.008) * step(0.33, 0.30, ax) + cheek) * near_, PINK, 1); draw(t, nose * near_, PINK, 1)
cloth_ = mask(head, 0x1C1626, "cloth", muzzle=False, filters=False, loose=0.055, top=0.46, tris=620, paint=jaw_)
p.add(shifted([cloth_], np.array([0, 0.76, 0]) - c * S, None, S))
# it ends in a point below, and is tied behind
at = lambda x, y, z: np.array([0, 0.76, 0]) + (np.asarray(fig.hat((x, y, z))) - c) * S
rows = np.array([[at(x * (1 - 0.0 * u), 0.24 - u * (0.70 - 1.35 * abs(x)) , 0.30 - 0.35 * abs(x) ** 1.3 * 2 + 0.16 * min(1, u * 2.5) + 0.03 * math.sin(x * 14 + u * 3)) for x in np.linspace(-0.36, 0.36, 13)] for u in np.linspace(0, 1, 6)]); front = sheet(rows, 0.022)
def fringe(t): a, b = front.uv(t.p).T; draw(t, step(0.90, 0.95, a), PINK, 1); draw(t, line(a - 0.80, 0.03) * (np.abs(((b * 16) % 1) - 0.5) < 0.25), VIOLET, 1)
p.add(Part(front, "cloth", 0x1C1626, 260, "front", 0.0060, paint=fringe, thin=0.015))
for k, way in ((1, ((0.56, 0.50), (0.72, 0.54), (0.90, 0.46))), (-1, ((0.54, 0.34), (0.66, 0.18), (0.76, -0.04)))): pts = [at(0.40, 0.42, -0.30)] + [at(x, y, -0.30) for x, y in way]; p.add(Part(strand(pts, [0.05, 0.085, 0.080, 0.012], 0.014, out=[(0, 0, 1)] * 4, steps=16), "cloth", 0x2A2038, 120, f"tail{k}", 0.0050, paint=lambda t, e=pts[-1]: draw(t, step(0.10, 0.04, np.linalg.norm(t.p - e, axis=1)), PINK, 1)))
# above it there's nothing but two lights
for k in (1, -1): p.add(Part(fuse(strand([at(k * 0.07, 0.56, 0.36), at(k * 0.16, 0.60, 0.36), at(k * 0.25, 0.655, 0.32)], [0.008, 0.026, 0.006], 0.012, out=[(0, 0, 1)] * 3, steps=10), k=0), "neon", PINK, 70, f"eye{k}", 0.0040, glow=1, ink=0))
