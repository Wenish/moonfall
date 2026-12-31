"""Quick Reload: a gloved hand slams a ring of six lit rounds into an open drum. No time to look."""
from people import *

SUN, HOT = 0xFFB44A, 0xFF5A2A
PERSON = p = Person(rim="cindra"); HEIGHT = 1.8
up, out = (-0.10, 0.97, 0.20), (-0.80, -0.02, 0.60); at = Spot((-0.10, 0.20, 0), up, out); p.add(gun("revolver", metal=0x8A7C84, body=0x3A2630, core=HOT, trim=0xB0402A, size=4.4, fat=1.35, tris=1.5)(at))
# the loader: six rounds in a ring, pushed in from the right
way = unit(v(-0.78, -0.52, -0.10)); c0 = np.array([0.10, 0.60, 0.26]); s, h = unit(np.cross(way, (0, 1, 0))), None; h = np.cross(s, way)
p.add(Part(fuse(move(lathe([(0, -0.022), (0.092, -0.022), (0.100, -0.010), (0.100, 0.012), (0.092, 0.022), (0, 0.022)], 0.004), c0, frame(way, h)), rod(c0 - way * 0.09, c0, 0.026), k=0.006), "metal", 0x5A4A56, 120, "loader", 0.0036))
for n in range(6):
    a = 2 * np.pi * n / 6; q = c0 + (s * np.cos(a) + h * np.sin(a)) * 0.066; p.add(Part(rod(q, q + way * 0.075, 0.0235), "gold", 0xE09A44, 46, f"case{n}", 0.0034), Part(rod(q + way * 0.075, q + way * 0.140, 0.022, 0.006), "neon", SUN, 46, f"round{n}", 0.0034, glow=1))
fig = Figure("m", hands=((0.42, 0.86, 0.02), (-0.3, 0.6, 0)), elbows=((1, -0.4, 0), (-1, 0, 0))); hand, g = fig.hand(0, way + v(0, -0.15, 0), (-0.5, -0.8, 0.25), "claw", 4.6); shift = (c0 - way * 0.10) - g.at
p.add(Part(move(hand, shift), "leather", 0x3A2A36, 420, "hand", 0.0038, stroke=0.8)); wrist = fig.wrist[0] + shift; b = wrist - way * 0.30 + v(0.02, 0.10, -0.05)
p.add(Part(fuse(rod(wrist - way * 0.01, b, 0.072, 0.092), k=0), "leather", 0x6A2A2C, 160, "sleeve", 0.0044), Part(move(ring((0, 0, 0), 0.080, 0.014), wrist - way * 0.06 + v(0.004, 0.02, -0.01), frame(unit(b - wrist), (0, 0, 1))), "neon", HOT, 90, "cuff", 0.0040, glow=1))
for n in range(3): o = s * (0.10 * (n - 1)) + h * (0.09 - 0.05 * n); p.add(glow_line([c0 - way * (0.16 + 0.03 * n) + o * 1.6, c0 - way * (0.42 + 0.04 * n) + o * 2.2], 0.010, HOT, f"speed{n}", ends=(1, 0.1), tris=30))
