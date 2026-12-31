"""Covering Fire: a crate, a rifle on top of it, and three bolts to keep every head down."""
from people import *

ACID, AMBER = 0x9CFF5A, 0xFFB84A
PERSON = p = Person(rim="mosshara"); HEIGHT = 1.8
# somebody kneels behind the crate
A = dict(sex="f", lean=14, look=(4, 8, 0), hands=((0.22, 0.86, 0.26), (-0.16, 0.78, 0.16)), elbows=((1, -0.4, -0.3), (-1, -0.4, -0.3)))
fig, held = two_hands(A, 1, gun("carbine", metal=0x7A8A70, body=0x26302A, core=ACID, trim=AMBER, size=1.7), (0.55, 0.06, 0.83)); head = Head(fig, skin=0x9A6A48)
S = 1.12; body = [suit(fig, 0x3A4A34, "cloth", low=0.60, tris=700), helmet(head, 0x4A5A3C, trim=ACID, slit=ACID, kind="closed", fin=False), cowl(fig, 0x6A5A3A), pauldron(fig, 0, 0x5A6A48, trim=AMBER), pauldron(fig, 1, 0x5A6A48, layers=2), held]
p.add(shifted(body, (-0.12, -0.34, -0.22), turn(0, 6, 0), S))
def crate(c, size, m, color, tag, lit):
    inv = lambda q: (q - v(*c)) @ m
    def f(t):
        q = inv(t.p); x, y, z = q.T / (size / 2); draw(t, (np.maximum(np.minimum(np.abs(x), np.abs(y)), np.minimum(np.maximum(np.abs(x), np.abs(y)), np.abs(z))) > 0.80) * 0.9, 0x20281E); draw(t, line(np.abs(x) - np.abs(y), 0.05) * (z > 0.9) * (np.abs(x) < 0.78) * 0.8, 0x20281E); draw(t, step(0.30, 0.26, np.abs(x)) * step(0.09, 0.06, np.abs(y - 0.55)) * (z > 0.9), lit, 1)
    p.add(Part(move(box((0, 0, 0), (size, size, size), 0.018), c, m), "suit", color, 260, f"crate{tag}", 0.0056, paint=f))
crate((0.02, 0.23, 0.26), 0.46, turn(0, -14, 0), 0x6A7A4A, "a", AMBER); crate((0.46, 0.17, 0.10), 0.34, turn(0, 20, 0), 0x8A6A3A, "b", ACID)
crate((-0.44, 0.15, 0.20), 0.30, turn(0, 8, 0), 0x5A6A52, "c", ACID)
for n, (a, b) in enumerate((((0.30, 0.86, 0.30), (0.70, 1.02, 0.52)), ((0.34, 1.10, 0.10), (0.72, 1.24, 0.24)), ((0.36, 0.66, 0.34), (0.74, 0.72, 0.56)))): p.add(glow_line([a, b], 0.017, (ACID, AMBER, ACID)[n], f"bolt{n}", ends=(0.1, 1), tris=50))
