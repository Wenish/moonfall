"""Jax Hellborn, captain of the rebels: a long dark coat with a burning lining, armor over an open shirt, a machine for a right arm and Sunbreaker, a revolver as long as his forearm."""
from people import *

SUN, FIRE, COAT, STEEL, DARK = 0xFFB03A, 0xFF5A24, 0x4A2A2C, 0x565058, 0x26222A
fig = Figure("m", muscle=1.16, hips=(0.018, -0.016, 0), hip=(-5, -14), sway=7, turn=20, lean=2, look=(2, -18, 5), shoulders=1.04, hands=((0.290, 0.660, 0.040), (-0.330, 0.700, 0.185)), elbows=((1, 0.1, -0.7), (-1, 0.1, -0.6)), feet=((0.155, -0.050), (-0.150, 0.085)), toes=(36, -18), knees=((0.35, 0, 1), (-0.25, 0, 1)))
PERSON = p = Person(fig, rim="cindra", side=-1); SKIN = 0xC98A64
head = Head(fig, skin=SKIN, eyes=0xFFB43A, brows=0x201416, lip=0x96584C, glow_eyes=0.45, brow_shape=(0, 0.9), stubble=0.5, jaw=1.26, marks=lambda t, q: draw(t, line(q[:, 0] - 0.165 + (q[:, 1] - 0.5) * 0.25, 0.0060) * (q[:, 1] > 0.33) * (q[:, 1] < 0.64) * (np.abs(q[:, 1] - 0.474) > 0.045) * (q[:, 2] > 0), 0xE8B098)); p.add(head.part(tris=860))
back_ = [([(x * 0.4, 1.02, 0.12), (x, 0.98, -0.20), (x * 1.25, 0.72, -0.48), (x * 1.35, 0.40, -0.56), (x * 1.5, 0.08 + 0.06 * (n % 2), -0.52)], [0.06, 0.11, 0.12, 0.10, 0.008], [0.04, 0.06, 0.06, 0.045, 0.008]) for n, x in enumerate((-0.30, -0.15, 0.02, 0.18, 0.31))]
front_ = [([(0.05, 1.04, 0.16), (-0.10, 1.10, 0.34), (-0.27, 0.93, 0.42), (-0.370, 0.68, 0.36), (-0.365, 0.46, 0.33)], [0.05, 0.085, 0.080, 0.055, 0.005], [0.03, 0.05, 0.04, 0.028, 0.005]), ([(0.06, 1.04, 0.10), (-0.18, 1.06, 0.20), (-0.40, 0.80, 0.22), (-0.44, 0.48, 0.12), (-0.40, 0.24, 0.10)], [0.05, 0.10, 0.10, 0.07, 0.005], [0.03, 0.05, 0.045, 0.03, 0.005]), ([(0.02, 1.04, 0.18), (0.17, 1.09, 0.32), (0.32, 0.88, 0.37), (0.395, 0.64, 0.28)], [0.05, 0.08, 0.065, 0.005], [0.03, 0.045, 0.035, 0.005]), ([(0.02, 1.04, 0.10), (0.24, 1.03, 0.16), (0.42, 0.74, 0.14), (0.42, 0.36, 0.06)], [0.05, 0.10, 0.09, 0.006], [0.03, 0.05, 0.04, 0.006])]
p.add(short(head, 0x3A2428, top=0.11, front=0.08, side=0.05, back=0.08, wild=0.5, many=7, groove=0.026, nape=0.20, tris=720, locks=back_ + front_)); p.add(beard(head, 0x2C1A1E, full=0.55, long=0.0, tris=200))
def tattoo(t):
    fig.form(t); q = fig.chest_of(t.p); x, y = q[:, 0] - 0.030, q[:, 1] - 0.925; r = np.hypot(x, y); a = np.arctan2(y, x); draw(t, np.maximum(line(r - 0.016, 0.0036), step(0.62, 0.30, np.abs(((a * 12 / (2 * np.pi)) % 1) - 0.5) * 2) * (r > 0.022) * (r < 0.044 + 0.008 * np.cos(a * 6))) * (q[:, 2] > 0.01), FIRE, 0.9)
p.add(Part(fuse(fig.throat, both(fig.trunk, half(fig.at_chest(v(0, 0.80, 0)), fig.chest @ v(0, -1, 0))), k=0.014), "skin", SKIN, 330, "torso", paint=tattoo, fine=1.4))
p.add(top(fig, DARK, "cloth", low=0.725, high=1.0, loose=0.008, tris=330, crease=0.005, cutter=[move(plate(outline([(-0.060, 1.10), (0.075, 1.10), (0.012, 0.858)]), 0.3), fig.at_chest(v(0, 0, 0.16)), fig.chest)]))
p.add(cargo(fig, 0x322C34, knees=STEEL, to=0.80, pocket=0x3C343C)); p.add(belt(fig, 0x3A2420, y=0.722, wide=0.018, tris=140, on=grow(fig.trunk, 0.008)), belt(fig, 0x5A3426, y=0.694, wide=0.015, tilt=(-0.030, 0.014), over=0.024, name="gunbelt", tris=150), pouch(fig, 62, 0.672, 0x4A2E26, (0.042, 0.05, 0.028)), pouch(fig, 88, 0.665, 0x4A2E26, (0.042, 0.05, 0.028)))
p.add(Part(buckle(fig, plate(outline(star(0.028, 0.017, 8)), 0.010, 0.002), 0.722, on=grow(fig.trunk, 0.022)), "neon", SUN, 60, "buckle", 0.0028, glow=1))
for i in (0, 1): p.add(combat(fig, i, 0x3A2826, t=0.70, chunky=1.15, plate=STEEL))
p.add(jacket(fig, COAT, low=0.730, high=0.990, open=0.092, spread=0.80, sleeves=(0.88, 0.16), loose=0.018, thick=0.012, collar=0, tris=560, crease=0.007, cuff=0.008, paint=piping(fig, FIRE, 0.086, wide=0.0045)), collar(fig, COAT, high=0.082, flare=0.044, gap=48, y=0.972, trim=FIRE))
def edge(t):
    a, b = tails.field.uv(t.p).T; inner = np.sum((t.p - fig.hips - v(0, 0.7, 0)) * t.n * [1, 0, 1], 1) < 0; draw(t, inner * 1.0, 0xD8401E); draw(t, step(0.955, 0.975, a), FIRE, 1)
tails = skirts(fig, COAT, top_=0.745, length=0.56, spread=0.13, back=0.20, gap=58, wind=(0.13, 0.03, -0.06), tris=520, paint=edge, on=grow(fig.body, 0.014), start=0.016, ragged=0.35, wave=0.022); p.add(tails)
p.add(pauldron(fig, 0, STEEL, 1.02, layers=2, trim=FIRE, up=1.1), guard(fig, "arm", 0, 0.60, 0.86, STEEL, face=10, span=80, loose=0.026, thick=0.009, trim=FIRE), plating(fig, [(-0.125, 0.960), (-0.055, 0.968), (-0.070, 0.880), (-0.112, 0.850)], STEEL, mirrored=False, on=grow(fig.trunk, 0.030), loose=0.003, thick=0.009, tris=70, name="breast"))
# the right arm: rods, rings and two drums that turn with light
a, b, c = fig.shoulder[1], fig.elbow[1], fig.wrist[1]; U = lambda t: a + (b - a) * t; W = lambda t: b + (c - b) * t
p.add(Part(fuse(rod(U(0.05), U(1), 0.034, 0.028), ball(b, 0.040), rod(W(0), W(0.95), 0.030, 0.024), k=0.006), "metal", 0x4A4650, 200, "arm"), Part(fuse(*[move(ring((0, 0, 0), r, 0.0095), q, frame(d, (0.1, 0.2, 1))) for q, r, d in ((U(0.28), 0.042, b - a), (U(0.86), 0.036, b - a), (W(0.16), 0.038, c - b), (W(0.88), 0.034, c - b))], k=0.002), "metal", 0x8A7268, 240, "rings", 0.0034))
def drum(t): draw(t, step(0.35, 0.60, np.abs(((fig.limb_of("arm", 1, t.p)[1] / 45) % 1) - 0.5) * 2), SUN, 1)
p.add(Part(rod(U(0.40), U(0.74), 0.047), "metal", 0x5A2A20, 90, "drum1", paint=drum), Part(rod(W(0.32), W(0.74), 0.044), "metal", 0x5A2A20, 90, "drum2", paint=drum), pauldron(fig, 1, STEEL, 0.90, layers=1, up=1.2))
left, _ = fig.hand(0, (0.05, -1, 0.15), (-1, 0, 0), "fist", 1.05); p.add(Part(left, "leather", DARK, 170, "hand0", 0.0030, fine=1.2, line=0.7))
p.add(hold(fig, 1, gun("revolver", metal=0x5C5058, body=0x3A3238, dark=0x4A2A20, core=SUN, size=1.95, trim=0xD89A48), (-0.20, -0.42, 0.90), (0, 1, 0.5), glove=0x6A6068, size=1.15)[0])
