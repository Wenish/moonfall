"""The Neon Courier, at a full run: big wraparound visor, white racing jacket cut short, high collar, sling bag, sneakers with burning soles. The parcel is under her arm, the delivery drone keeps up."""
import copy
from people import *

ICE, WHITE, NAVY, SUIT, DARK = 0x3EE6FF, 0xA6AEC4, 0x34508A, 0x202742, 0x181C2C
SHOT, TURN = 0.62, 0.22
fig = Figure("f", muscle=1.06, hips=(0, 0.000, 0.02), hip=(4, 16), sway=-3, turn=-22, lean=17, look=(-6, 16, 3), bust=0.88, hands=((0.300, 0.700, -0.130), (-0.115, 0.800, 0.225)), elbows=((0.8, 0.3, -1), (-1, -0.6, -0.3)), feet=((0.050, 0.200), (-0.075, -0.270)), lift=(0, 0.150), toes=(4, -6), knees=((0.12, 0, 1), (-0.15, -0.1, 1)))
PERSON = p = Person(fig, rim="vitrix", side=1)


def tipped(i, pitch, make):
    """What is made around a leg while its foot stands flat, turned with foot and shin around the ankle: for a leg in the air."""
    R = turn(pitch, 0, 0); a = np.asarray(fig.ankle[i], float); back = lambda q: v(*((np.asarray(q, float) - a) @ R + a)); g = copy.copy(fig)
    g.leg = list(fig.leg); g.leg[i] = move(fig.leg[i], v(*(a - R.T @ a)), R.T); g.hipjoint, g.knee = list(fig.hipjoint), list(fig.knee); g.hipjoint[i], g.knee[i] = back(fig.hipjoint[i]), back(fig.knee[i]); out = []
    for q in make(g):
        q.field = move(q.field, v(*(a - R @ a)), R); old = q.paint
        def painted(t, old=old): s = copy.copy(t); s.p, s.n = (np.asarray(t.p, float) - a) @ R + a, np.asarray(t.n, float) @ R; old(s)
        q.paint = painted if old else None; out.append(q)
    return out


SKIN = 0x9A6448
head = Head(fig, skin=SKIN, eyes=0x70E0FF, brows=0x17121A, lip=0x8E4648, smile=0.5, wide=0.98, jaw=0.94, chin=0.92, cheek=1.30, nose=0.92, bridge=0.88, lips=1.04, brow_shape=(0.2, 0.4)); p.add(head.part(tris=760)); p.add(Part(fig.throat, "skin", SKIN, 60, "neck"))
p.add(visor(head, ICE, glass=0x0C1424, y=0.470, high=0.105, slope=0.16, loose=0.062, tris=130, back=-0.02))
p.add(Part(head.put(fuse(*[move(plate(outline([(-0.12, 0.42), (0.10, 0.40), (0.12, 0.52), (-0.06, 0.60)]), 0.07, 0.012), (k * 0.400, 0, 0), turn(0, -90, 0)) for k in (1, -1)], k=0)), "suit", WHITE, 70, "ears", 0.0030, line=0.6))
wind = [([(0.02 + x * 0.3, 1.02, 0.22), (x * 0.8, 1.08 + h, 0.02), (x * 1.1, 1.00 + h, -0.32), (x * 1.3, 0.80 + h * 1.5, -0.72)], [0.06, 0.115, 0.115, 0.008], [0.04, 0.060, 0.055, 0.008]) for x, h in ((-0.30, -0.04), (-0.12, 0.03), (0.08, 0.05), (0.27, -0.02))] + [([(x * 0.7, 0.80, -0.30), (x, 0.62, -0.52), (x * 1.2, 0.46, -0.76)], [0.09, 0.115, 0.008], [0.05, 0.05, 0.008]) for x in (-0.26, 0.02, 0.28)] + [([(-0.12, 1.00, 0.20), (0.06, 1.08, 0.38), (0.25, 0.92, 0.42), (0.40, 0.72, 0.22)], [0.05, 0.095, 0.085, 0.006], [0.03, 0.050, 0.035, 0.006]), ([(-0.04, 1.00, 0.24), (-0.18, 1.06, 0.36), (-0.33, 0.88, 0.32), (-0.45, 0.70, 0.06)], [0.05, 0.090, 0.080, 0.006], [0.03, 0.050, 0.035, 0.006]), ([(-0.16, 0.98, 0.28), (-0.04, 0.99, 0.43), (0.10, 0.82, 0.46), (0.22, 0.66, 0.42)], [0.04, 0.070, 0.060, 0.006], [0.03, 0.040, 0.028, 0.006])]
p.add(short(head, 0x2A2A40, top=0.085, front=0.05, side=0.018, back=0.05, wild=0.25, many=6, groove=0.018, nape=0.26, tris=520, locks=wind, tips=0x3A78B0))
p.add(suit(fig, SUIT, "suit", low=0.93, arms=(0, 0), high=1.0, crease=0.0016, loose=0.003, tris=640, neck=False, paint=lambda t: [(draw(t, step(46, 44, np.abs(a - 34)) * (u > 0.05) * (u < 0.40 - np.abs(a - 34) * 0.0020) * ((t.p[:, 0] - fig.hips[0]) * (1 - 2 * i) > 0), 0x8E98B4 if i == 0 else 0x3E5A9C), draw(t, line(np.abs(a - 34) - 50, 2.5) * (u > 0.05) * (u < 0.38) * ((t.p[:, 0] - fig.hips[0]) * (1 - 2 * i) > 0) * (i == 0), ICE, 1)) for i in (0, 1) for u, a in (fig.limb_of("leg", i, t.p),)] and None))
p.add(jacket(fig, WHITE, "leather", low=0.845, high=0.985, open=0.020, spread=1.5, sleeves=(0.90, 0.90), loose=0.018, thick=0.011, collar=0, cuff=0.007, tris=520, crease=0.007, paint=paints(bands(fig, NAVY, "arm", (0.20, 0.27), 0.022, 0), lambda t: draw(t, step(0.880, 0.876, fig.chest_of(t.p)[:, 1]) * (np.abs(fig.chest_of(t.p)[:, 0]) < 0.112), NAVY))), collar(fig, WHITE, high=0.078, flare=0.030, gap=34, trim=ICE))
p.add(guard(fig, "arm", 1, 0.02, 0.22, NAVY, face=5, span=80, taper=(0.9, 0.5), point=(0, 0.05), loose=0.026, thick=0.009, ridge=0.012, trim=ICE), guard(fig, "arm", 0, 0.60, 0.88, NAVY, face=10, span=80, loose=0.020, thick=0.008))
J = grow(fig.trunk, 0.026)
p.add(strap(fig, [fig.at_chest(v(-0.090, 0.970, -0.03)), fig.at_chest(v(-0.075, 0.955, 0.06)), fig.at_chest(v(0.0, 0.875, 0.12)), fig.at_chest(v(0.080, 0.790, 0.09)), fig.at_chest(v(0.110, 0.770, -0.03))], 0.015, 0.005, DARK, on=J, tris=90, name="sling"))
p.add(pack(fig, 0x2C3A5E, (0.165, 0.200, 0.085), y=0.880, on=J, trim=ICE, tris=150), belt(fig, DARK, y=0.716, wide=0.013, tris=120), pouch(fig, 70, 0.700, 0x2C3A5E, (0.046, 0.046, 0.026)), pouch(fig, -95, 0.700, 0x2C3A5E, (0.046, 0.046, 0.026)))
for i in (0, 1): p.add(guard(fig, "leg", i, 0.415, 0.575, WHITE if i else NAVY, span=66, taper=(0.6, 0.45), loose=0.010, thick=0.010, ridge=0.014, trim=None if i else ICE))
shoe = lambda g, i: combat(g, i, 0x8E98B4, "leather", t=0.84, loose=0.012, chunky=1.35, accent=ICE, laces=0x1C2440, tris=380, paint=lambda q: draw(q, step(0.86, 0.865, g.limb_of("leg", i, q.p)[0]) * step(0.905, 0.900, g.limb_of("leg", i, q.p)[0]), NAVY))
p.add(shoe(fig, 0), tipped(1, 62, lambda g: shoe(g, 1)))
# the parcel in her right hand, a fist behind her
def parcel(place, tag=""):
    inv = undo(place, 1.0)
    def lit(t): x, y, z = inv(t.p).T; draw(t, line(np.abs(z - 0.02) - 0.030, 0.0035) * (np.abs(x) < 0.05), ICE, 1); draw(t, line(y - 0.050, 0.002), 0x0A0E1C)
    return [Part(place(fuse(plate(outline([(-0.050, 0.0), (-0.036, -0.016), (0.036, -0.016), (0.050, 0.0), (0.050, 0.075), (0.036, 0.090), (-0.036, 0.090), (-0.050, 0.075)]), 0.150, 0.004), k=0)), "suit", 0x7C88A8, 90, "parcel", 0.0034, paint=lit)]
b, g = fig.hand(1, (0.75, 0.10, 0.65), (0.5, 0.3, -0.8), "open", 1.1); p.add(Part(b, "leather", DARK, 170, "hand1", 0.0028, line=0.7), parcel(floating(g.at + v(0.030, -0.040, -0.035), (0.15, 1, 0.1), (0.75, -0.05, 0.62))))
a, _ = fig.hand(0, (0.35, -0.75, -0.5), (-1, 0, 0), "fist", 1.1); p.add(Part(a, "leather", DARK, 170, "hand0", 0.0028, line=0.7))
# the drone at her shoulder: a wedge, two fans, one eye
D = floating(v(0.262, 1.150, -0.175), (0.16, 0.80, 0.58), (0.10, -0.50, 0.85)); inv = undo(lambda f, size=1.0: D(f, size=1.12), 1.0); D0 = D; D = lambda f, size=1.0: D0(f, size=1.12); near_ = lambda part: (setattr(part, "mode", 1), setattr(part, "sway", lambda x, y, z: np.full(len(x), 0.22, np.float32)), part)[2]
def eye(t): x, y, z = inv(t.p).T; draw(t, step(0.030, 0.026, np.abs(x)) * step(0.007, 0.005, np.abs(y - 0.002)) * (z > 0.055), ICE, 1)
wings = cut(fuse(*[fuse(move(plate(outline([(math.cos(a) * 0.052, math.sin(a) * 0.052) for a in np.arange(6) * math.pi / 3]), 0.016, 0.002), (k * 0.108, 0.006, -0.010), turn(90, 0, 0)), box((k * 0.060, 0.002, -0.005), (0.060, 0.012, 0.034), 0.002), rod((k * 0.108, 0.006, -0.010), (k * 0.108, 0.012, -0.010), 0.010), box((k * 0.108, 0.006, -0.010), (0.086, 0.004, 0.012), 0.001), k=0.001) for k in (1, -1)]), *[cut(rod((k * 0.108, -0.1, -0.010), (k * 0.108, 0.1, -0.010), 0.036), box((k * 0.108, 0.006, -0.010), (0.1, 0.010, 0.012), 0.001), rod((k * 0.108, 0, -0.010), (k * 0.108, 0.012, -0.010), 0.011)) for k in (1, -1)])
p.add(near_(Part(D(fuse(move(plate(outline([(-0.070, 0.004), (-0.050, 0.030), (0.020, 0.032), (0.075, 0.010), (0.072, -0.016), (0.0, -0.026), (-0.060, -0.018)]), 0.070, 0.004), by=turn(0, -90, 0)), k=0)), "suit", 0x3C5080, 100, "drone", 0.0032, paint=eye)), near_(Part(D(wings), "metal", 0x4A5672, 210, "drone-fans", 0.0032)), near_(Part(D(box((0, -0.042, -0.005), (0.062, 0.040, 0.070), 0.003)), "leather", NAVY, 40, "drone-box", 0.0034)))
