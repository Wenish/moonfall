"""Phantom Spurs: boots worth more than most ships. Their spurs are light, and turn a little before their wearer does."""
from people import *

ICE, SNOW, VIOLET = 0x4AE4FF, 0xE4FCFF, 0x8A7CFF
PERSON = p = Person(rim="vitrix"); HEIGHT = 1.8
for n, (x, y, z, turned, tag) in enumerate(((0.20, 0.08, -0.16, -62, "a"), (-0.16, 0.0, 0.14, -48, "b"))):
    fig = Figure("f", feet=((0.06, 0.0), (-0.06, 0.0)), toes=(0, 0), knees=((0, 0, 1), (0, 0, 1))); S = 2.55; m = turn(0, turned, 0); foot = np.array([fig.ankle[1][0], 0, fig.ankle[1][2]])
    boot_ = [combat(fig, 1, 0x2A3A6A, t=0.60, plate=0xC4D2EE, accent=ICE, tris=640, laces=0x9AC4E8), guard(fig, "leg", 1, 0.60, 0.68, 0xC4D2EE, face=90, span=179, taper=(1, 1), loose=0.020, thick=0.008, trim=ICE, tris=120, name="rim")]
    put = lambda q: v(x, y, z) + m @ ((v(*q) - foot.astype(F)) * S); p.add(shifted(boot_, v(x, y, z) - (m @ foot.astype(F)) * S, m, S, tag))
    up_ = p.parts[-1]; was = up_.paint; up_.paint = lambda t, was=was: (was(t), draw(t, step(0.55, 0.75, t.n[:, 1]), 0x0A0E1C))[0]
    heel = put((foot[0], 0.075, foot[2] - 0.115)); side = m @ v(1, 0, 0); mm = np.stack([m @ v(0, 0, 1), m @ v(0, 1, 0), -(m @ v(1, 0, 0))], 1).astype(F)
    p.add(Part(fuse(rod(put((foot[0] - 0.034, 0.085, foot[2] - 0.02)), put((foot[0] - 0.020, 0.080, foot[2] - 0.085)), 0.016), rod(put((foot[0] + 0.034, 0.085, foot[2] - 0.02)), put((foot[0] + 0.020, 0.080, foot[2] - 0.085)), 0.016), k=0.004), "metal", 0xC4D2EE, 90, f"yoke{tag}", 0.0042))
    wheel = fuse(plate(outline(star(0.170, 0.080, 8)), 0.018, 0.004), k=0); p.add(Part(move(cut(wheel, rod((0, 0, -1), (0, 0, 1), 0.045)), heel, mm), "neon", ICE, 260, f"spur{tag}", 0.0040, glow=1, hidden=False, paint=lambda t, h=heel: draw(t, step(0.10, 0.05, np.linalg.norm(t.p - h, axis=1)), SNOW, 1)), Part(move(ring((0, 0, 0), 0.205, 0.0075), heel, mm @ turn(90, 0, 0)), "neon", VIOLET, 160, f"halo{tag}", 0.0040, glow=1, ink=0, hidden=False))
    back = m @ v(0, 0, -1)
    for k in range(3): q = heel + v(0, 0.10 * (k - 1), 0) + back * 0.20; p.add(glow_line([q, q + back * 0.16 + v(0, 0.02 * (k - 1), 0), q + back * (0.36 - 0.06 * k) + v(0, 0.05 * (k - 1), 0)], 0.013, (ICE, VIOLET, ICE)[k], f"trail{tag}{k}", ends=(1, 0.1), tris=50))
