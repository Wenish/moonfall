"""Reinforced Holster: bark-brown leather, two steel clamps, and a gun that only comes out for its owner."""
from people import *

ACID, AMBER = 0x9CFF5A, 0xFFB84A
PERSON = p = Person(rim="mosshara"); HEIGHT = 1.8
at = Spot((0.02, 0.60, 0), (-0.10, 1, 0.04), (0.10, -0.03, 1)); inv = lambda t: (t.p - at.at) @ at.m
flat = [(-0.20, 0.30), (0.10, 0.34), (0.23, 0.22), (0.20, -0.10), (0.10, -0.46), (0.02, -0.54), (-0.10, -0.46), (-0.18, -0.10)][::-1]; edge = outline(flat)
def stitched(t): x, y, z = inv(t).T; e = edge(x.astype(F), y.astype(F)); draw(t, line(e + 0.026, 0.0050) * (np.abs(((x + y) / 0.034) % 1 - 0.5) < 0.32) * (z > 0.03), ACID, 1); draw(t, line(e + 0.008, 0.004), 0xB88A54)
low_ = [(-0.19, 0.02), (0.215, 0.10), (0.20, -0.10), (0.10, -0.46), (0.02, -0.54), (-0.10, -0.46), (-0.18, -0.10)][::-1]
p.add(Part(at(plate(outline(low_), 0.10, 0.022), (0, 0, 0.13)), "leather", 0x7C5636, 380, "pocket", 0.0050, paint=lambda t: (lambda q, e: (draw(t, line(e + 0.026, 0.0050) * (np.abs(((q[:, 0] + q[:, 1]) / 0.034) % 1 - 0.5) < 0.32) * (q[:, 2] > 0.1), ACID, 1), draw(t, line(e + 0.008, 0.004), 0xC89A60)))(inv(t), outline(low_)(inv(t)[:, 0].astype(F), inv(t)[:, 1].astype(F)))))
p.add(Part(at(plate(edge, 0.12, 0.026), (0, 0, -0.10)), "leather", 0x6A4A30, 420, "holster", 0.0050, paint=stitched))
p.add(gun("heavy", metal=0x8A9A84, body=0x26302A, core=ACID, trim=AMBER, size=3.3, fat=1.15)(Spot((0.215, 0.84, 0.01), (-0.98, 0.12, 0.05), (-0.10, -0.98, 0.0))))
# straps with magnetic locks
for n, (y, w) in enumerate(((0.10, 0.27), (-0.22, 0.24))):
    p.add(Part(at(box((0, y, 0.0), (w * 2, 0.085, 0.42), 0.012)), "leather", 0x3A2E24, 160, f"strap{n}", 0.0048), Part(at(plate(outline([(-0.085, -0.060), (0.085, -0.060), (0.105, 0.0), (0.085, 0.060), (-0.085, 0.060), (-0.105, 0.0)]), 0.48, 0.012), (0.0, y, 0.0)), "metal", 0xA8B49A, 130, f"lock{n}", 0.0042, paint=lambda t, y=y: draw(t, step(0.030, 0.022, np.hypot(inv(t)[:, 0], inv(t)[:, 1] - y)) + line(np.abs(inv(t)[:, 0]) - 0.066, 0.006), ACID, 1)))
    for k in (1, -1): p.add(Part(at(strand([(k * w * 0.98, y, 0), (k * (w + 0.16), y + 0.05, -0.05), (k * (w + 0.30), y + 0.02, -0.02)], 0.040, 0.012, out=[(0, 0, 1)] * 3, steps=12)), "leather", 0x3A2E24, 90, f"end{n}{k}", 0.0046))
p.add(Part(at(plate(outline([(-0.13, 0.36), (0.02, 0.40), (0.02, 0.56), (-0.13, 0.52)][::-1]), 0.045, 0.01), (-0.03, -0.06, -0.05)), "leather", 0x553A28, 90, "loop", 0.0046))
