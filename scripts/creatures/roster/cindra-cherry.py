"""Cherry Bomb, demolition: pink hair shaved at one side, a flight jacket slipping off a shoulder, a grenade in one hand and a launcher covered in stickers over the other shoulder."""
from people import *

PINK, SUN, JACKET, RIG, STEEL, SKIN = 0xFF4A7A, 0xFFB43A, 0x7E2A3C, 0x2A2428, 0x565056, 0xE0AE8A
# her launcher: a fat tube with a drum of charges in front of the grip
GUNS["launcher"] = dict(layers=[([(-0.150, 0.046), (-0.170, 0.076), (-0.150, 0.132), (-0.040, 0.146), (0.120, 0.146), (0.150, 0.120), (0.150, 0.052), (0.080, 0.030), (-0.030, 0.030)], 0.064, "body", 90), ([(0.110, 0.150), (0.170, 0.150), (0.180, 0.130), (0.180, 0.060), (0.170, 0.044), (0.110, 0.044)], 0.086, "metal", 60), ([(-0.060, 0.146), (-0.040, 0.176), (0.060, 0.170), (0.084, 0.140)], 0.026, "dark", 34), (GRIP, 0.026, "dark", 34)], barrel=[(0.34, 0.395, 0.096, 0.0410)], lights=[[(-0.130, 0.080), (-0.090, 0.080), (-0.080, 0.094), (-0.126, 0.094)]], seams=[[(0.03, 0.03), (0.03, 0.146)], [(-0.10, 0.04), (-0.10, 0.14)]], front=(0.29, 0.034), muzzle=0.432)
fig = Figure("f", muscle=1.02, tall=0.985, hips=(0.024, -0.010, 0), hip=(-8, 14), sway=9, turn=16, lean=-2, look=(-1, -18, 8), bust=0.88, shoulders=1.0,
             hands=((0.285, 0.905, 0.205), (-0.190, 0.905, 0.165)), elbows=((0.9, -1, -0.1), (-0.8, -1, -0.1)), feet=((0.105, -0.045), (-0.150, 0.075)), toes=(30, -28), knees=((0.3, 0, 1), (-0.45, 0, 1)))
PERSON = p = Person(fig, rim="cindra", side=1)
def soft(t, q):
    """No beard of shadow on a woman's jaw: the dark side of her cheeks and chin keeps some of her skin's color."""
    x, y, z = np.abs(q[:, 0]), q[:, 1], q[:, 2]; m = step(0.44, 0.36, y) * step(-0.05, 0.06, z) * (1 - np.exp(-((x / 0.115) ** 4 + ((y - 0.176) / 0.050) ** 4))) * (1 - np.exp(-((x / 0.060) ** 4 + ((y - 0.300) / 0.045) ** 4))); t.color[:] = mix(t.color, np.maximum(t.color, rgb(SKIN) * [0.80, 0.58, 0.54]), m * 0.85)
def sticker(t, q):
    soft(t, q)
    x, y = q[:, 0] - 0.215, q[:, 1] - 0.335; r = np.hypot(x, y); a = np.arctan2(x, y); draw(t, step(0.040, 0.034, r * (1 + 0.55 * np.abs(((a / 6.2832 * 5) % 1) - 0.5) * 2)) * (q[:, 2] > 0), PINK, 0.8); draw(t, line(q[:, 1] - 0.345, 0.030) * (np.abs(q[:, 0]) < 0.055) * (q[:, 2] > 0.3) * 0.85, 0xD8C0A8)
head = Head(fig, skin=SKIN, eyes=0xA0562E, brows=0x3A1A28, lip=0xB03A50, shadow=0x8A3048, smile=0.85, brow_shape=(0.7, 0.3), wide=1.03, jaw=0.90, chin=0.86, cheek=1.00, nose=0.88, bridge=0.76, lips=0.98, eye=1.04, tilt=0.030, open=0.72, eyes_at=0.452, wing=1.1, marks=sticker); p.add(head.part(tris=820))
def lock(*pts, wide=0.10): n = len(pts); w = np.interp(np.linspace(0, 1, n), [0, 0.35, 0.7, 1], [0.6, 1.1, 0.95, 0.06]) * wide; return (list(pts), list(w), list(w * 0.42 + 0.003))
TAILS = [lock((k * 0.24, 0.80, -0.32), (k * 0.42, 0.93 + e, -0.42), (k * (0.60 + d), 0.80 + e * 2, -0.44 + c), (k * (0.74 + d * 1.5), 0.50 + e * 2.6, -0.34 + c * 2), wide=0.150) for k in (1, -1) for d, e, c in ((0.02, 0.07, 0.04), (-0.12, -0.06, -0.06))]
FRONT = [lock((0.14, 1.02, 0.14), (0.00, 1.09, 0.34), (-0.20, 0.96, 0.44), (-0.345, 0.70, 0.38), (-0.385, 0.36, 0.33), wide=0.110), lock((0.14, 1.02, 0.04), (-0.12, 1.08, 0.22), (-0.38, 0.84, 0.24), (-0.440, 0.52, 0.14), (-0.43, 0.22, 0.18), wide=0.110), lock((0.10, 1.03, 0.16), (0.12, 1.08, 0.36), (0.12, 0.94, 0.465), (0.06, 0.76, 0.455), wide=0.070)]
def shaved(t): q = head.inside(t.p); draw(t, step(0.24, 0.29, q[:, 0]) * step(0.86, 0.80, q[:, 1]) * (q[:, 2] > -0.34) * 0.70, 0x6A3440); draw(t, step(0.24, 0.29, q[:, 0]) * line(q[:, 1] - 0.70 + q[:, 2] * 0.35, 0.010) * (np.abs(q[:, 2] + 0.02) < 0.20), SUN, 0.9)
p.add(short(head, 0xC04468, top=0.09, front=0.06, side=0.022, back=0.05, flow="right", wild=0.4, many=6, groove=0.018, nape=0.26, tris=640, locks=TAILS + FRONT, tips=0xFF9A6A, paint=shaved, sway=lambda x, y, z: 0.12 * smooth(0.06, 0.13, np.abs(x - fig.chin[0]))))
p.add(Part(fuse(*[move(ring((0, 0, 0), 0.115, 0.038), (k * 0.30, 0.85, -0.36), frame((k * 0.7, 0.5, -0.4), (0, 0, 1))) for k in (1, -1)]), "neon", SUN, 90, "bands", 0.0030, glow=1)); p.parts[-1].field = head.put(p.parts[-1].field)

# a sports top, a chest rig and the jacket that hangs off her left shoulder
p.add(bare(fig, head, arms=(0.40, 0), low=0.735, tris=380), top(fig, RIG, "cloth", low=0.835, high=0.950, neck=(0.050, 0.020), loose=0.006, tris=220))
j = jacket(fig, JACKET, "leather", low=0.835, high=0.985, open=0.085, spread=0.90, sleeves=(0, 0.80), loose=0.024, thick=0.011, collar=0, tris=480, crease=0.009, cuff=0.010, paint=lambda t: draw(t, line(fig.chest_of(t.p)[:, 1] - 0.846, 0.006), SUN)); a0 = fig.shoulder[0]
j.field = cut(j.field, ball(a0 + v(0.020, 0.030, 0.005), 0.088), k=0.006); p.add(j)
def stripes(t): u, a = fig.limb_of("arm", 0, t.p); draw(t, step(0.05, 0.10, np.abs(((u * 24 + a / 60) % 1) - 0.5)) * (u > 0.30) * (u < 0.42) * 1.0, 0x1A1416); draw(t, (np.abs(((u * 24 + a / 60) % 1) - 0.5) < 0.24) * (u > 0.30) * (u < 0.42), 0xC8862A)
p.add(sleeve(fig, 0, JACKET, "leather", t0=0.235, t1=0.80, loose=0.027, cuff=0.008, tris=230, crease=0.010, name="slipped", paint=stripes))
s = [fig.spot("arm", 0, 0.24)[0] + v(*(fig.chest @ v(math.cos(k) * 0.066, 0.004 * math.sin(2 * k), math.sin(k) * 0.066))) for k in np.linspace(0, 2 * math.pi, 12, endpoint=False)]; p.add(Part(rough(strand(s, 0.019, 0.026, steps=30, closed=True), folds(0.004, 30, 3), 0.004), "cloth", 0x8A5A3A, 170, "fur"))
p.add(collar(fig, 0x8A5A3A, "cloth", high=0.050, flare=0.052, gap=100, thick=0.020, tris=130))
J = grow(fig.trunk, 0.008)
for k in (1, -1): p.add(strap(fig, [fig.at_chest(v(k * 0.050, 0.860, 0.10)), fig.at_chest(v(k * 0.062, 0.94, 0.08)), fig.at_chest(v(k * 0.066, 1.0, 0.0)), fig.at_chest(v(k * 0.04, 0.93, -0.10))], 0.0165, 0.0042, 0x5A3A2C, on=J, over=0.006, tris=80, name=f"strap{k}"))
p.add(belt(fig, 0x5A3A2C, y=0.856, wide=0.013, chest=True, over=0.012, tris=130, name="rigbelt"))
def charge(at, m, r, tag, color=0x4A4248, lit=SUN):
    """A grenade: a can with cut corners and a band of light."""
    can = lathe([(0, -1.25 * r), (r * 0.8, -1.25 * r), (r, -r), (r, r), (r * 0.7, 1.3 * r), (0, 1.3 * r)], 0.002); f = move(fuse(can, box((0, 1.5 * r, 0), (r * 0.7, r * 0.6, r * 0.7), 0.002), box((r * 0.75, 0.9 * r, 0), (r * 0.25, r * 1.9, r * 0.5), 0.001), k=0.001), at, m)
    return Part(f, "metal", color, 64, f"charge{tag}", 0.0028, line=0.7, paint=lambda t: draw(t, line((np.asarray(t.p - v(*at), float) @ m)[:, 1], r * 0.42), lit, 1))
for n, x in enumerate((-0.044, 0.0, 0.044)):
    q = fig.at_chest(v(x, 0.856, 0.20)).astype(float); d = fig.chest @ v(0, 0, -1)
    for _ in range(30): q = q + d * float(fig.trunk(q[None].astype(F))[0]) * 0.8
    p.add(charge(q - d * 0.030, fig.chest, 0.0165, n, lit=PINK if n == 1 else SUN))

# leggings with plates on one leg, sneakers
p.add(trousers(fig, 0x3E2832, "cloth", loose=0.005, top=0.750, to=0.92, tris=470, crease=0.004, paint=stripe(fig, PINK, "leg", 15, 4, 0.10, 0.42, sides=(1,))))
p.add(guard(fig, "leg", 0, 0.40, 0.58, STEEL, span=66, taper=(0.7, 0.5), loose=0.012, thick=0.010, ridge=0.014, trim=SUN), guard(fig, "leg", 0, 0.12, 0.36, 0x6A3440, face=30, span=56, taper=(0.9, 0.6), point=(0, 0.04), loose=0.009, thick=0.009, ridge=0.008))
p.add(guard(fig, "leg", 1, 0.175, 0.215, 0x5A3A2C, face=0, span=185, taper=(1, 1), loose=0.008, thick=0.006, ridge=0, mat="leather", tris=80, name="thighstrap"), guard(fig, "leg", 1, 0.40, 0.56, 0x6A3440, span=58, taper=(0.6, 0.5), loose=0.008, thick=0.007, ridge=0.008, tris=60, name="patch", paint=lambda t: draw(t, (np.abs(((np.sum(t.p * [1, 1, 0], 1) / 0.040) % 1) - 0.5) < 0.24), 0xC8862A)))
for n, ang in enumerate((8, 36, 64)):
    q, d = fig.spot("leg", 1, 0.195); o = unit(v(-math.cos(math.radians(ang)), 0, math.sin(math.radians(ang)))); o = unit(o - d * (o @ d)); r = q.astype(float) + o * 0.12
    for _ in range(30): r = r - o * float(fig.leg[1](r[None].astype(F))[0]) * 0.8
    p.add(charge(r + o * 0.026, frame(-d, o), 0.0150, f"t{n}", lit=PINK if n == 1 else SUN))
p.add(belt(fig, 0x2A2024, y=0.735, wide=0.013, tris=120), belt(fig, 0x5A3A2C, y=0.700, wide=0.012, tilt=(-0.030, 0.008), over=0.015, name="low", tris=130), pouch(fig, -70, 0.672, 0x4A3230, (0.046, 0.058, 0.030), trim=PINK), pouch(fig, -108, 0.680, 0x4A3230, (0.046, 0.058, 0.030)), pouch(fig, 80, 0.715, 0x4A3230))
for i in (0, 1): p.add(combat(fig, i, (0xA04A2C, 0x8A2E44)[i], "suit", t=0.86, chunky=1.55, accent=(SUN, PINK)[i], sole=0x9A8A84, tris=370))
# a pack full of charges
B = grow(fig.trunk, 0.024); p.add(pack(fig, 0x3E2E32, (0.150, 0.165, 0.075), on=B, y=0.900, mat="cloth", trim=SUN, tris=130))
for n, x in enumerate((-0.045, 0.002, 0.048)): p.add(charge(fig.at_chest(v(x, 1.010 + 0.012 * (n % 2), -0.155)), fig.chest @ turn(0, 0, -x * 200), 0.021, f"b{n}", lit=(SUN, PINK, SUN)[n]))

LAUNCH = gun("launcher", metal=0x4E4448, body=0x4A2E34, dark=0x241C20, core=SUN, size=1.06)
def stickers(part, inv):
    old = part.paint
    def f(t):
        old(t); x, y, z = inv(t.p).T; s = np.abs(x) > 0.024
        for (zc, yc, r, c, k) in ((-0.075, 0.100, 0.026, 0xD8486E, 0), (0.000, 0.090, 0.022, 0xD8C0A8, 5), (0.075, 0.105, 0.027, 0xC8862A, 3), (0.045, 0.060, 0.016, 0xB03A50, 0)):
            u, w = z - zc, y - yc; rr = np.hypot(u, w); a = np.arctan2(u, w); shape = rr * (1 + 0.5 * np.abs(((a / 6.2832 * k) % 1) - 0.5) * 2) if k else rr; draw(t, step(r, r * 0.92, shape) * s, c)
            if not k: draw(t, ((np.hypot(np.abs(u) - r * 0.35, w - r * 0.15) < r * 0.24) + (np.abs(w + r * 0.45) < r * 0.13) * (np.abs(u) < r * 0.4)) * s * 1.0, 0x241420)
    part.paint = f
parts, g = hold(fig, 1, LAUNCH, (-0.42, 0.60, -0.68), (0.0, 0.75, 0.65), glove=0x3A2A30); inv = undo(g.place, 1.06)
# the grip was made for a gun held in front: this one lies on the shoulder
m = g.frame((0.0, 0.75, 0.65), (-0.42, 0.60, -0.68)); stickers(parts[1], lambda q: (np.asarray(q, float) - g.at) @ m / 1.06); p.add(parts)
tube = lambda f: g.place(f, up=(0.0, 0.75, 0.65), out=(-0.42, 0.60, -0.68), size=1.06); at_ = lambda t: (np.asarray(t.p, float) - g.at) @ m / 1.06
p.add(Part(tube(fuse(rod((0, 0.096, 0.13), (0, 0.096, 0.36), 0.046), move(ring((0, 0, 0), 0.052, 0.012), (0, 0.096, 0.18), turn(90, 0, 0)), move(ring((0, 0, 0), 0.052, 0.012), (0, 0.096, 0.30), turn(90, 0, 0)), move(lathe([(0.040, -0.05), (0.056, -0.05), (0.066, -0.02), (0.066, 0.03), (0.058, 0.04), (0.040, 0.04)], 0.003), (0, 0.096, 0.40), turn(90, 0, 0)), k=0.002)), "metal", 0x5A4C4E, 210, "tube", 0.0036, paint=lambda t: draw(t, (np.abs(((np.arctan2(at_(t)[:, 0], at_(t)[:, 1] - 0.096) / 1.0472) % 1) - 0.5) < 0.17) * (at_(t)[:, 2] > 0.20) * (at_(t)[:, 2] < 0.28), SUN, 1)))
p.add(Part(tube(move(lathe([(0, -0.034), (0.046, -0.034), (0.054, -0.026), (0.054, 0.026), (0.046, 0.034), (0, 0.034)], 0.003), (0, 0.020, 0.105), turn(90, 0, 0))), "metal", 0x6A3440, 90, "drum", 0.0034, paint=lambda t: draw(t, line(np.hypot(at_(t)[:, 0], at_(t)[:, 1] - 0.020) - 0.034, 0.006) * (np.abs(at_(t)[:, 2] - 0.105) > 0.030), PINK, 1)))
h, g0 = fig.hand(0, (0.45, 0.55, 0.70), (-0.3, 0.75, 0.2), "claw", 1.1); p.add(Part(h, "leather", 0x3A2A30, 180, "hand0", 0.0028, line=0.7, fine=1.2)); p.add(charge(g0.at + v(0, 0.030, 0.012), turn(10, 0, -18), 0.030, "hand", color=0x6A3440, lit=PINK))
