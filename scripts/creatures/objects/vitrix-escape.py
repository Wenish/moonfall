"""Emergency Escape: a hover bike with everything it has, and an explosion that comes too late."""
from people import *

ICE, SNOW, FIRE = 0x4AE4FF, 0xD0F8FF, 0xFFA04A
PERSON = p = Person(rim="vitrix"); HEIGHT = 1.8
# the bike flies to the left, seen from the side and a little from the front
m = turn(4, 24, 9); at = v(-0.02, 0.62, 0.05); P = lambda x, y, z=0.0: at + m @ v(x, y, z); inv = lambda q: (q - at) @ m
hull = [(-0.60, 0.02), (-0.44, 0.13), (-0.16, 0.17), (0.02, 0.10), (0.22, 0.09), (0.46, 0.20), (0.52, 0.12), (0.40, -0.02), (0.12, -0.10), (-0.30, -0.10), (-0.52, -0.04)][::-1]
def painted(t): x, y, z = inv(t.p).T; e = outline(hull)(x.astype(F), y.astype(F)); draw(t, line(e + 0.022, 0.005) * (np.abs(z) > 0.05), ICE, 1); draw(t, line(x * 0.8 + y - 0.02, 0.004) * (np.abs(z) > 0.05), 0x101828); draw(t, step(0.02, 0.012, np.abs(y - 0.02 + x * 0.05)) * (x > -0.30) * (x < 0.18) * (np.abs(z) > 0.05), 0xD8E4F4)
p.add(Part(move(plate(outline(hull), 0.17, 0.018), at, m), "suit", 0x34549C, 420, "hull", 0.0050, paint=painted))
p.add(Part(move(plate(outline([(-0.10, 0.17), (0.02, 0.105), (0.24, 0.10), (0.44, 0.19), (0.46, 0.24), (0.22, 0.165), (0.02, 0.17)][::-1]), 0.13, 0.014), at, m), "leather", 0x1A2036, 140, "seat", 0.0046), Part(move(plate(outline([(-0.42, 0.14), (-0.20, 0.30), (-0.16, 0.28), (-0.24, 0.16)][::-1]), 0.12, 0.008), at, m), "neon", 0x7CE8FF, 90, "glass", 0.0044, glow=0.6))
for n, (x, r) in enumerate(((-0.36, 0.135), (0.30, 0.150))):
    turned_ = m @ turn(0, 0, 0); p.add(Part(move(ring((0, 0, 0), r, 0.034, flat=0.8), P(x, -0.145), turned_), "metal", 0x8AA0C8, 200, f"lift{n}", 0.0046), Part(move(ring((0, -0.022, 0), r, 0.022, flat=0.8), P(x, -0.150), turned_), "neon", ICE, 160, f"light{n}", 0.0046, glow=1, ink=0, hidden=False), Part(fuse(rod(P(x, -0.13), P(x, -0.05), 0.035), k=0), "metal", 0x4A5A80, 40, f"post{n}"))
p.add(Part(fuse(rod(P(-0.22, 0.20, 0.0), P(-0.17, 0.32, 0.14), 0.014), rod(P(-0.22, 0.20, 0.0), P(-0.17, 0.32, -0.14), 0.014), k=0.01), "metal", 0x2A3450, 90, "bars"))
# its engine
for k in (1, -1): p.add(Part(rod(P(0.38, 0.05, k * 0.075), P(0.56, 0.07, k * 0.075), 0.048, 0.058), "metal", 0x7A8CB4, 90, f"engine{k}"), Part(rod(P(0.55, 0.07, k * 0.075), P(0.92, 0.10, k * 0.075), 0.050, 0.006), "neon", ICE, 90, f"jet{k}", glow=1, ink=0, hidden=False, paint=lambda t: draw(t, step(0.72, 0.56, inv(t.p)[:, 0]), 0xFFFFFF, 1)))
# who sits on it: low over the bars
rider = Figure("f", lean=52, hips=(0, 0, 0), look=(-46, 0, 0), hands=((0.10, 0.80, 0.42), (-0.10, 0.80, 0.42)), elbows=((1, -0.3, -0.2), (-1, -0.3, -0.2)), feet=((0.10, -0.22), (-0.10, -0.22)), lift=(0.18, 0.18), knees=((0.5, 0, 1), (-0.5, 0, 1)))
rh = Head(rider); parts = [suit(rider, 0xC4D2EA, "suit", low=0.0, tris=600, paint=lambda t: draw(t, line(t.p[:, 0], 0.010) * (t.n[:, 2] < 0.2), ICE, 1)), helmet(rh, 0x24386E, trim=ICE, slit=ICE, kind="closed", tris=300), *[combat(rider, i, 0x1C2440, tris=220) for i in (0, 1)], pauldron(rider, 1, 0x4A6AB0, tris=60), pauldron(rider, 0, 0x4A6AB0, tris=60)]
S = 0.66; base = m @ turn(0, -90, 0); p.add(shifted(parts, P(0.13, 0.17) - (base @ np.asarray(rider.at_hip(v(0, 0.60, 0)), F)) * S, base, S, "r"))
for n in range(4): y = 0.36 + 0.24 * n; p.add(glow_line([(0.72, y, -0.25), (0.40 - 0.05 * n, y - 0.05, -0.25)], 0.010, (ICE, FIRE)[n % 2], f"wind{n}", ends=(0.1, 1), tris=30))
p.add(bits([(0.66, 1.06, -0.2), (0.58, 0.94, -0.1), (0.72, 0.86, -0.2), (0.60, 0.28, -0.1), (0.70, 0.40, -0.2)], 0.030, "suit", 0x3A2A30, "debris"))
