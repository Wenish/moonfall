"""Lucky Star: a badge no office ever gave out. In its chamber turns a galaxy that isn't on any map."""
from people import *

PINK, VIOLET, GOLD, ICE = 0xFF4FC0, 0xA06CFF, 0xE8B860, 0x9CE8FF
PERSON = p = Person(rim="nocthra"); HEIGHT = 1.8
at = v(0, 0.66, 0); m = turn(-6, -20, 6); inv = lambda t: (t.p - at) @ m; big = outline(star(0.56, 0.285)); C = lambda f, z=0.0: move(f, at + m @ v(0, 0, z), m)
def etched(t):
    x, y, z = inv(t).T; e = big(x.astype(F), y.astype(F)); r = np.hypot(x, y); a = np.arctan2(y, x); front = np.abs(z) > 0.02; draw(t, line(e + 0.036, 0.006) * front, 0x4A2A5A); draw(t, line(e + 0.060, 0.0045) * front, PINK, 1)
    draw(t, step(0.25, 0.10, np.abs(np.sin(r * 74 + np.sin(a * 5) * 2.4) * np.cos(a * 10 + r * 22))) * (e < -0.075) * (r > 0.235) * front * 0.8, 0x6A3A5A)
star_ = plate(big, 0.085, 0.016); peaks = [np.array([math.cos(a), math.sin(a), 0]) for a in [math.pi / 2 + i * 2 * math.pi / 5 for i in range(5)]]
p.add(Part(C(cut(fuse(star_, *[ball(q * 0.565, 0.046) for q in peaks], k=0.006), rod((0, 0, -0.02), (0, 0, 1), 0.196))), "gold", GOLD, 720, "star", 0.0046, paint=etched))
p.add(Part(C(cut(rod((0, 0, 0.0), (0, 0, 0.075), 0.236), rod((0, 0, -1), (0, 0, 1), 0.192)), 0.01), "metal", 0xB8AED0, 260, "chamber", 0.0042, paint=lambda t: draw(t, (np.abs(((np.arctan2(inv(t)[:, 1], inv(t)[:, 0]) / 6.2832 * 6) % 1) - 0.5) < 0.09) * 1.0, PINK, 1)))
def galaxy(t, x, y):
    r = np.hypot(x, y); a = np.arctan2(y, x); arm = 0.5 + 0.5 * np.cos(2 * a - 7.5 * np.log(r + 0.12)); n = noise(np.stack([x * 6, y * 6, r * 0], 1), 3); c = mix(np.tile(rgb(0x140A34), (len(x), 1)), rgb(VIOLET), step(0.25, 0.8, arm * (1.15 - r) + n * 0.25)); c = mix(c, rgb(PINK), step(0.62, 0.95, arm * (1.2 - r) + n * 0.2)); c = mix(c, rgb(0xFFF4E0), step(0.30, 0.05, r)); cell = np.floor(np.stack([x, y], 1) * 13); h = noise(np.stack([cell[:, 0] * 1.7, cell[:, 1] * 1.3, r * 0], 1) + 0.5, 8); q = np.stack([x, y], 1) * 13 - cell - 0.5; c = mix(c, rgb(0xFFFFFF), step(0.34, 0.12, np.linalg.norm(q, axis=1)) * (h > 0.66)); t.color[:] = c; t.glow[:] = 0.75
p.add(Part(C(rod((0, 0, -0.02), (0, 0, 0.012), 0.196)), "neon", VIOLET, 200, "galaxy", 0.0040, glow=0.8, paint=lambda t: galaxy(t, inv(t)[:, 0] / 0.196, inv(t)[:, 1] / 0.196)))
for n, q in enumerate(peaks): s = m @ (q * 0.72).astype(F); p.add(Part(move(plate(outline(star(0.034, 0.010, 4)), 0.014, 0.002), at + s + v(0, 0, 0.05), None), "neon", (ICE, PINK, 0xFFE8B0)[n % 3], 50, f"glint{n}", 0.0036, glow=1, ink=0))
p.add(Part(C(cut(move(ring((0, 0, 0), 0.66, 0.0060), (0, 0, 0), turn(78, 0, 16)), box((0, 0, 0), (0.001, 0.001, 0.001), 0)), 0.0), "neon", VIOLET, 260, "orbit", 0.0042, glow=1, ink=0, hidden=False))
