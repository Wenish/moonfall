"""Seraphine Six, Angel of Death: a soldier of light in white armor. Six long rifles hang behind her like the wings of an angel; she points, and they follow."""
from people import *

WIDE = 1.05
ICE, WHITE, SUIT, NAVY = 0x4AE8FF, 0xA9B2C8, 0x26304E, 0x1C2238
fig = Figure("f", muscle=1.04, hips=(0.022, -0.004, 0), hip=(-7, -12), sway=9, turn=14, lean=-3, look=(6, -16, 5), heel=0.020, bust=0.92, shoulders=1.03, hands=((0.270, 0.620, 0.040), (-0.300, 0.880, 0.270)), elbows=((1, 0.1, -0.7), (-0.9, -0.7, 0)), feet=((0.090, -0.040), (-0.125, 0.080)), toes=(24, -18), knees=((0.25, 0, 1), (-0.25, 0, 1)))
STATURE = 0.90  # her wings reach far over her head
PERSON = p = Person(fig, rim="vitrix", side=-1)
head = Head(fig, skin=0xE8C2B0, eyes=0x6AF0FF, brows=0x9A94A8, lip=0x9A4A60, glow_eyes=0.9, brow_shape=(0.2, 0.9), jaw=0.98, cheek=1.25, marks=lambda t, q: draw(t, np.maximum(line(np.abs(q[:, 0]) - 0.172 - (q[:, 1] - 0.30) * 0.25, 0.0055) * (q[:, 1] < 0.38) * (q[:, 1] > 0.17), line(q[:, 0], 0.0055) * (q[:, 1] < 0.115)) * (q[:, 2] > 0.05), ICE, 1)); p.add(head.part(tris=900))
L = [([(0.10, 1.02, 0.14), (-0.06, 1.09, 0.34), (-0.25, 0.92, 0.44), (-0.365, 0.62, 0.36), (-0.385, 0.20, 0.30)], [0.05, 0.10, 0.10, 0.08, 0.006], [0.03, 0.045, 0.04, 0.03, 0.006]), ([(0.10, 1.02, 0.04), (-0.16, 1.07, 0.20), (-0.40, 0.80, 0.24), (-0.455, 0.42, 0.14), (-0.42, 0.04, 0.16)], [0.05, 0.11, 0.12, 0.10, 0.006], [0.03, 0.05, 0.045, 0.035, 0.006]), ([(0.08, 1.02, 0.16), (0.20, 1.03, 0.32), (0.34, 0.80, 0.33), (0.395, 0.46, 0.20), (0.385, 0.16, 0.20)], [0.05, 0.085, 0.08, 0.06, 0.006], [0.03, 0.045, 0.035, 0.03, 0.006])]
L += [([(x * 0.4, 1.02, -0.02), (x * 1.0, 0.95, -0.30), (x * 1.25, 0.62, -0.53), (x * 1.32, 0.30, -0.52), (x * 1.40, 0.02, -0.40 - 0.05 * (n % 2))], [0.06, 0.12, 0.13, 0.11, 0.008], [0.04, 0.06, 0.055, 0.045, 0.008]) for n, x in enumerate((-0.32, -0.16, 0.0, 0.16, 0.32))]
p.add(short(head, 0xB8BCD4, top=0.10, front=0.06, side=0.05, back=0.08, flow="right", wild=0.2, many=7, groove=0.018, nape=0.18, tris=680, locks=L))
p.add(suit(fig, SUIT, tris=820, low=0.72, arms=(0.94, 0.94), high=1.04, crease=0.0020, paint=lambda t: (stripe(fig, ICE, "leg", 200, 3, 0.10, 0.60)(t), draw(t, line(np.abs(fig.chest_of(t.p)[:, 0]) - 0.050, 0.0026) * (fig.chest_of(t.p)[:, 1] > 0.74) * (fig.chest_of(t.p)[:, 1] < 0.80) * (t.n[:, 2] > 0), ICE, 1))))
def core(t): q = fig.chest_of(t.p); x, y = np.abs(q[:, 0]), q[:, 1] - 0.905; draw(t, step(0.0015, 0.0, np.maximum(x * 0.9 + y * 0.45 - 0.014, -0.026 - y)), ICE, 1)
p.add(plating(fig, [(0, 0.950), (0.040, 0.975), (0.082, 0.955), (0.088, 0.890), (0.058, 0.835), (0, 0.812)], WHITE, loose=0.007, thick=0.010, ridge=0.010, tris=170, name="chest", paint=core), plating(fig, [(0, 0.968), (0.075, 0.965), (0.080, 0.880), (0.040, 0.800), (0, 0.780)], WHITE, front=False, loose=0.007, thick=0.010, tris=110, name="back"), collar(fig, NAVY, "suit", high=0.060, flare=0.012, gap=26, y=0.990, trim=ICE, dip=0.018))
for k in (1, -1): p.add(plating(fig, [(k * 0.034, 0.690), (k * 0.120, 0.725), (k * 0.140, 0.640), (k * 0.110, 0.560), (k * 0.070, 0.590)], WHITE, hips=True, mirrored=False, on=fig.body, loose=0.012, thick=0.009, ridge=0.0, tris=80, name=f"hip{k}", trim=ICE))
p.add(belt(fig, NAVY, y=0.715, wide=0.015, tris=130, over=0.010), Part(buckle(fig, plate(outline([(0, 0.020), (0.022, 0.008), (0.014, -0.020), (-0.014, -0.020), (-0.022, 0.008)]), 0.010, 0.002), 0.715, on=grow(fig.trunk, 0.012)), "neon", ICE, 40, "buckle", 0.0028, glow=1), pouch(fig, 100, 0.700, 0x34405E), pouch(fig, -100, 0.700, 0x34405E))
for i in (0, 1): p.add(pauldron(fig, i, WHITE, 1.05, layers=2, up=1.35, trim=ICE), guard(fig, "arm", i, 0.58, 0.92, WHITE, face=12, span=95, taper=(1, 0.7), point=(0.05, 0), loose=0.010, thick=0.008, trim=ICE), guard(fig, "leg", i, 0.14, 0.40, WHITE, face=40, span=66, taper=(0.8, 0.5), point=(0, 0.05), loose=0.009, thick=0.008, ridge=0.010), guard(fig, "leg", i, 0.43, 0.57, WHITE, span=64, loose=0.012, ridge=0.014), combat(fig, i, NAVY, "suit", t=0.62, plate=WHITE, accent=ICE))
a, _ = fig.hand(0, (0.15, -1, 0.10), (-1, 0, -0.1), "relaxed", 1.1); b, g = fig.hand(1, (-0.30, 0.05, 1), (0.25, -1, 0.1), "point", 1.1); p.add(Part(a, "suit", NAVY, 180, "hand0", 0.0028, line=0.7), Part(b, "suit", NAVY, 180, "hand1", 0.0028, line=0.7))
# the wings: six rifles on a halo of light, muzzles out
back = fig.at_chest(v(0, 0.93, -0.150)); wing = gun("sniper", metal=0x9AA6C4, body=0x8C98B4, dark=0x26304E, core=ICE, size=1.02, tris=0.62, name="rifle")
for n in range(6):
    side = 1 if n < 3 else -1; a = np.radians((66, 26, -16)[n % 3]); out = v(side * np.cos(a), np.sin(a), -0.10); p.add([q for q in wing(floating(back + out * 0.20 + v(0, 0, -0.026 * (n % 3)), (-side * np.sin(a), np.cos(a), 0.0), out), str(n))])
for q in p.parts:
    if q.name.startswith("rifle"): q.sway, q.mode, q.phase = (lambda x, y, z: np.full(len(x), 0.16, np.float32)), 1, 0.12 * int(q.name[5])
p.add(Part(move(ring((0, 0, 0), 0.122, 0.0055), back + v(0, 0, 0.012), turn(90, 0, 0)), "neon", ICE, 110, "halo", 0.0034, glow=1, line=0.4))
