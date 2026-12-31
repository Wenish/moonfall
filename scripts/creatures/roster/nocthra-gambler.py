"""The Backstreet Gambler: a blunt bob, half black and half magenta, a cropped vest with one sleeve, tattoos down the bare arm, wide trousers, and three dice of light that turn over her hand."""
from people import *

PINK, INK, VEST, PANTS, DARK = 0xFF52C4, 0x262234, 0x6C2E7E, 0x2C2842, 0x1C1A28
fig = Figure("f", muscle=1.0, hips=(-0.022, -0.012, 0), hip=(8, 14), sway=-9, turn=-20, lean=-2, look=(4, 20, -6), bust=0.90, shoulders=1.03, hands=((0.265, 0.850, 0.190), (-0.186, 0.722, 0.028)), elbows=((1, -0.8, -0.4), (-1, -0.1, -0.6)), feet=((0.140, 0.080), (-0.090, -0.040)), toes=(30, -20), knees=((0.35, 0, 1), (-0.2, 0, 1)))
PERSON = p = Person(fig, rim="nocthra", side=-1); SKIN = 0xD8A080
head = Head(fig, skin=SKIN, eyes=0xC47AFF, brows=0x1C1624, lip=0x8E2C5C, wide=0.98, jaw=0.88, chin=0.90, cheek=1.12, nose=0.90, bridge=0.88, lips=1.05, eye=1.02, tilt=0.024, open=0.66, wing=1.1, glow_eyes=0.25, smile=0.5, brow_shape=(0.3, 0.7), marks=lambda t, q: draw(t, np.maximum(step(0.0135, 0.0105, np.abs(q[:, 0] - 0.165) * 0.9 + np.abs(q[:, 1] - 0.352) * 0.62), step(0.0095, 0.0070, np.abs(q[:, 0] - 0.165) * 0.9 + np.abs(q[:, 1] - 0.312) * 0.62)) * (q[:, 2] > 0), PINK, 1)); p.add(head.part(tris=820))
# cut with a ruler: bangs over the brows, the sides at the jaw, one of them longer
L = [([(x * 0.4, 1.05, 0.14), (x * 0.85, 1.04, 0.35), (x * 1.08, 0.83, 0.425 - x * x * 0.8), (x * 1.12, 0.605, 0.42 - x * x * 1.0)], [0.05, 0.075, 0.075, 0.062], [0.03, 0.045, 0.040, 0.026]) for x in (-0.26, -0.13, 0.0, 0.13, 0.26)]
for k, low in ((1, 0.02), (-1, 0.13)): L += [([(0.05 * k, 1.03, 0.10), (0.27 * k, 0.97, 0.20), (0.415 * k, 0.70, 0.23), (0.430 * k, 0.40, 0.20), (0.415 * k, low, 0.23)], [0.05, 0.10, 0.10, 0.10, 0.075], [0.03, 0.05, 0.05, 0.045, 0.034]), ([(0.05 * k, 1.03, -0.02), (0.30 * k, 0.95, 0.02), (0.455 * k, 0.66, 0.02), (0.470 * k, 0.36, 0.03), (0.455 * k, low + 0.04, 0.06)], [0.05, 0.11, 0.12, 0.12, 0.095], [0.03, 0.06, 0.055, 0.05, 0.034]), ([(0.05 * k, 1.02, -0.14), (0.29 * k, 0.92, -0.24), (0.42 * k, 0.62, -0.26), (0.43 * k, 0.34, -0.24), (0.41 * k, low + 0.08, -0.20)], [0.05, 0.11, 0.12, 0.12, 0.095], [0.03, 0.06, 0.055, 0.05, 0.034])]
L += [([(x * 0.4, 1.02, -0.10), (x, 0.92, -0.36), (x * 1.2, 0.62, -0.52), (x * 1.2, 0.34, -0.50), (x * 1.2, 0.17, -0.42)], [0.06, 0.11, 0.12, 0.12, 0.10], [0.04, 0.06, 0.05, 0.045, 0.034]) for x in (-0.24, 0.0, 0.24)]
def two(t): q = head.inside(t.p); lum = t.color.max(1, keepdims=True); t.color[:] = mix(t.color, np.clip(rgb(0xD8409C) * lum * 2.6, 0, 1), step(0.012, 0.028, q[:, 0] + 0.012 * np.sin(q[:, 1] * 15)))
p.add(short(head, 0x342C48, top=0.09, front=0.06, side=0.05, back=0.07, flow="left", wild=0.15, many=7, groove=0.018, nape=0.20, tris=640, locks=L, paint=two))
# her bare arm: cards, bars and a snake of small squares in ink and light
def ink_(t):
    u, a = fig.limb_of("arm", 1, t.p); on = t.p[:, 0] < fig.shoulder[1][0] + 0.02; w = np.abs(((a + u * 260) / 60) % 1 - 0.5); draw(t, line(w - 0.25, 0.14) * (u > 0.12) * (u < 0.46) * on, INK); draw(t, (line(u - 0.54, 0.012) + line(u - 0.585, 0.007) + line(u - 0.82, 0.020)) * on, INK); d = np.abs(((u * 14) % 1) - 0.5) + np.abs(((a / 34) % 1) - 0.5); draw(t, step(0.36, 0.28, d) * (u > 0.62) * (u < 0.78) * on, INK); draw(t, line(u - 0.90, 0.006) * on, PINK, 1); draw(t, line(u - 0.50, 0.006) * on, PINK, 1)
p.add(bare(fig, head, arms=(0, 1.02), low=0.735, tris=400, paint=ink_))
p.add(top(fig, DARK, "suit", low=0.835, high=0.980, tris=220), jacket(fig, VEST, "leather", low=0.830, high=0.985, open=0.034, spread=1.25, sleeves=(0.90, 0), loose=0.019, thick=0.011, collar=0, tris=470, crease=0.007, cuff=0.006, paint=lambda t: draw(t, line(fig.chest_of(t.p)[:, 1] - 0.846, 0.0035), 0x120E1C)), collar(fig, VEST, high=0.092, flare=0.030, gap=30, trim=PINK))
p.add(guard(fig, "arm", 0, 0.03, 0.27, 0x3E3858, face=8, span=86, taper=(0.9, 0.55), point=(0, 0.05), loose=0.026, thick=0.009, ridge=0.012), pauldron(fig, 1, 0x3E3858, 0.84, layers=2, up=1.25, tris=70, trim=PINK))
p.add(strap(fig, [fig.at_chest(v(-0.075, 0.965, 0.05)), fig.at_chest(v(0.0, 0.900, 0.12)), fig.at_chest(v(0.075, 0.845, 0.09))], 0.010, 0.005, DARK, on=grow(fig.trunk, 0.026), tris=70, name="sash"))
# wide trousers with straps, a light down one leg
p.add(cargo(fig, PANTS, loose=0.021, to=0.875, crease=0.012, pocket=0x403A58, top=0.728, tris=700, paint=lambda t: draw(t, (line(fig.limb_of("leg", 0, t.p)[0] - 0.70, 0.010) + line(fig.limb_of("leg", 0, t.p)[0] - 0.40, 0.007)) * (t.p[:, 0] > fig.hips[0] + 0.01), 0x100E18)))
p.add(guard(fig, "leg", 1, 0.41, 0.58, 0x4C4468, span=66, taper=(0.55, 0.45), loose=0.023, thick=0.009, ridge=0.014, trim=PINK), guard(fig, "leg", 0, 0.10, 0.22, 0x5A2A6A, face=62, span=30, taper=(1, 1), loose=0.024, thick=0.006, ridge=0, tris=40, name="patch"))
p.add(belt(fig, DARK, y=0.722, wide=0.016, tris=130, on=grow(fig.trunk, 0.018)), Part(buckle(fig, plate(outline([(0, 0.019), (0.013, 0), (0, -0.019), (-0.013, 0)]), 0.010, 0.002), 0.722, on=grow(fig.trunk, 0.032)), "neon", PINK, 40, "buckle", 0.0028, glow=1), pouch(fig, -75, 0.695, 0x2A2638, (0.046, 0.056, 0.028), on=grow(fig.body, 0.020)))
c = lambda x, y, z: fig.at_hip(v(x, y, z)); p.add(Part(strand([c(0.045, 0.715, 0.120), c(0.080, 0.655, 0.135), c(0.128, 0.640, 0.090), c(0.140, 0.700, 0.030)], 0.0045, 0.0045, steps=16), "metal", 0x8A84A8, 60, "chain", 0.0030, line=0.7))
for i in (0, 1): p.add(combat(fig, i, 0x7C7698, t=0.90, chunky=1.55, sole=0x1C1A28, accent=PINK, laces=0x2A2638, tris=400))
def glove(i, f):
    f = unit(f); w = fig.wrist[i]
    def paint(t): d = (t.p - w) @ f; draw(t, step(0.050, 0.046, d), DARK)
    return paint
f0, f1 = (0.30, 0.10, 1), (0.40, -0.62, 0.70); left, g = fig.hand(0, f0, (-0.05, 1, 0.05), "open", 1.18); right, _ = fig.hand(1, f1, (1, 0.35, -0.2), "relaxed", 1.12)
p.add(Part(left, "skin", SKIN, 200, "hand0", 0.0028, fine=1.3, line=0.7, paint=glove(0, f0)), Part(right, "skin", SKIN, 160, "hand1", 0.0028, fine=1.1, line=0.7, paint=glove(1, f1)))
# dice: black glass, their edges and dots are light
PIPS = {1: [(0, 0)], 2: [(-1, -1), (1, 1)], 3: [(-1, -1), (0, 0), (1, 1)], 4: [(-1, -1), (1, 1), (-1, 1), (1, -1)], 5: [(-1, -1), (1, 1), (-1, 1), (1, -1), (0, 0)], 6: [(-1, -1), (-1, 0), (-1, 1), (1, -1), (1, 0), (1, 1)]}
def die(n, at, s, m, color):
    h = s / 2
    def paint(t):
        q = (t.p - at) @ m / h; a = np.abs(q); far = np.sort(a, 1); draw(t, np.ones(len(q)), rgb(color) * 0.30, 0.25); draw(t, step(0.80, 0.86, far[:, 1]), color, 1)
        for axis, (x_, y_, plus, minus) in enumerate(((1, 2, 5, 2), (0, 2, 6, 1), (0, 1, 3, 4))):
            for sign, many in ((1, plus), (-1, minus)):
                for x, y in PIPS[many]: draw(t, (a.argmax(1) == axis) * (q[:, axis] * sign > 0) * step(0.20, 0.16, np.hypot(q[:, x_] - x * 0.44, q[:, y_] - y * 0.44)), 0xFFE2FA, 1)
    return Part(move(box((0, 0, 0), (s, s, s), s * 0.07), at, m), "holo", color, 70, f"die{n}", 0.0030, glow=0.9, line=0.5, fine=1.7, mode=1, phase=0.2 + n * 0.33, sway=lambda x, y, z: np.full(len(x), 0.22, np.float32), paint=paint)
o = g.at; p.add(die(0, o + v(0.016, 0.085, 0.015), 0.062, turn(28, 34, 12), PINK), die(1, o + v(0.095, 0.165, 0.0), 0.050, turn(-22, -28, 34), 0xB45CFF), die(2, o + v(0.012, 0.238, 0.005), 0.042, turn(36, 14, -28), PINK))
