"""Ivy Thorn, half plant and wholly dangerous: horns, lit freckles, vines in her dark hair, an armored jacket cut short, and a living whip that never lies still."""
from people import *

ACID, JACKET, THORN, PANTS, DARK, VINE = 0xB4FF3E, 0x28583A, 0x665A2E, 0x3C3024, 0x181E18, 0x3E6A34
fig = Figure("f", muscle=1.08, hips=(0.026, -0.010, 0), hip=(-8, -16), sway=10, turn=16, lean=-1, look=(4, -16, 7), heel=0.012, bust=0.92, shoulders=1.04, hands=((0.215, 0.700, 0.010), (-0.260, 0.860, 0.200)), elbows=((1, 0.05, -0.6), (-1, -0.8, 0)), feet=((0.085, -0.045), (-0.150, 0.085)), toes=(26, -24), knees=((0.2, 0, 1), (-0.4, 0, 1)))
PERSON = p = Person(fig, rim="mosshara", side=1); SKIN = 0x7A9A68
def dots_(t, q):
    c = [(0.120, 0.345), (0.165, 0.372), (0.205, 0.352), (0.240, 0.385), (0.145, 0.312), (0.190, 0.318), (0.225, 0.325), (0.055, 0.70), (0.095, 0.735), (0.140, 0.715)]
    for n, (x, y) in enumerate(c): draw(t, step(0.0125, 0.0085, np.hypot(np.abs(q[:, 0]) - x, q[:, 1] - y)) * (q[:, 2] > 0), ACID, 1)
head = Head(fig, skin=SKIN, eyes=0xFFC23A, brows=0x1C2A1A, lip=0x3E5A3A, shadow=0x2A4A34, blush=0x8A8A4A, glow_eyes=0.85, wide=0.95, jaw=0.92, chin=0.90, cheek=1.45, nose=0.86, bridge=0.82, lips=1.10, eye=1.08, tilt=0.040, open=0.62, wing=1.0, brow_shape=(0.6, 0.6), marks=dots_); p.add(head.part(tris=860))
L = [([(0.02, 1.03, 0.16), (0.18, 1.02, 0.30), (0.335, 0.80, 0.30), (0.40, 0.44, 0.18), (0.42, 0.02, 0.16), (0.36, -0.34, 0.26)], [0.05, 0.08, 0.08, 0.075, 0.07, 0.006], [0.03, 0.05, 0.045, 0.04, 0.035, 0.006]), ([(-0.02, 1.03, 0.16), (-0.18, 1.02, 0.28), (-0.345, 0.80, 0.26), (-0.42, 0.44, 0.12), (-0.45, 0.02, 0.08), (-0.42, -0.42, 0.18)], [0.05, 0.08, 0.08, 0.075, 0.07, 0.006], [0.03, 0.05, 0.045, 0.04, 0.035, 0.006])]
L += [([(x * 0.4, 1.02, -0.02), (x, 0.95, -0.30), (x * 1.25, 0.60, -0.54), (x * 1.35, 0.15, -0.58), (x * 1.5, -0.30 - 0.12 * (n % 2), -0.54), (x * 1.6, -0.75 - 0.15 * (n % 2), -0.50)], [0.06, 0.12, 0.13, 0.12, 0.10, 0.008], [0.04, 0.06, 0.055, 0.05, 0.045, 0.008]) for n, x in enumerate((-0.32, -0.16, 0.0, 0.16, 0.32))]
p.add(short(head, 0x1E2A26, top=0.09, front=0.05, side=0.04, back=0.07, wild=0.25, many=8, groove=0.020, nape=0.18, tris=560, locks=L, tips=0x3A6A3A, sway=lambda x, y, z: 0.22 * smooth(fig.chin[1], fig.chin[1] - 0.15, y)))
vines = braid([(0.18, 1.02, 0.24), (0.36, 0.78, 0.30), (0.46, 0.40, 0.20), (0.48, 0.0, 0.18), (0.44, -0.44, 0.28)], wide=0.050)[:3]; S = head.fig.size
p.add(Part(fuse(*[strand([head.at(*q) for q in pts], np.linspace(0.030, 0.010, len(pts)) * S, steps=60) for pts, _, _ in vines], k=0.002), "leather", VINE, 150, "vines", 0.0028, line=0.7, paint=lambda t: draw(t, step(0.80, 0.86, noise(t.p * 90, 4)), ACID, 1)))
hornx = [strand([head.at(k * 0.17, 0.90, 0.26), head.at(k * 0.27, 1.10, 0.26), head.at(k * 0.33, 1.25, 0.14), head.at(k * 0.30, 1.36, -0.02)], np.array([0.068, 0.052, 0.036, 0.004]) * S, steps=12) for k in (1, -1)]
p.add(Part(fuse(*hornx, k=0), "bone", 0x6A6040, 130, "horns", 0.0028, fine=1.2, paint=lambda t: (draw(t, line((head.inside(t.p)[:, 1] / 0.045) % 1 - 0.5, 0.12) * 0.6, 0x2A2618), draw(t, step(1.28, 1.34, head.inside(t.p)[:, 1]), ACID, 0.7))))
def marks(t):
    q = fig.chest_of(t.p); n = noise(q * 70, 3); x, y = np.abs(q[:, 0]), q[:, 1]; draw(t, sum(step(0.0045, 0.0030, np.hypot(x - a, y - b)) for a, b in ((0.052, 0.800), (0.060, 0.785), (0.047, 0.782), (0.066, 0.803), (0.056, 0.765), (0.030, 0.985), (0.046, 0.990), (0.060, 0.983))) * (q[:, 2] > 0.01), ACID, 1)
p.add(bare(fig, head, arms=(0, 1.0), low=0.71, tris=430, paint=marks))
p.add(top(fig, DARK, "suit", low=0.825, high=0.955, loose=0.007, neck=(0.044, 0.016), tris=260, crease=0.002))
p.add(jacket(fig, JACKET, "leather", low=0.815, high=0.985, open=0.066, spread=0.85, sleeves=(0.90, 0.30), loose=0.018, thick=0.011, collar=0, tris=390, crease=0.006, paint=piping(fig, ACID, 0.062, wide=0.0030)), collar(fig, JACKET, high=0.072, flare=0.042, gap=42, thick=0.010))
# thorns on shoulder, forearm and knees
p.add(pauldron(fig, 0, THORN, 1.04, layers=2, up=1.55, mat="bone", tris=110, trim=None), guard(fig, "arm", 0, 0.58, 0.88, THORN, face=15, span=80, taper=(1, 0.5), point=(0.0, 0.06), loose=0.022, thick=0.009, ridge=0.018, mat="bone", trim=ACID, tris=80), guard(fig, "arm", 1, 0.62, 0.86, THORN, face=20, span=66, point=(0.05, 0.03), loose=0.006, thick=0.009, ridge=0.014, mat="bone", tris=70))
A = lambda x, y, z: fig.shoulder[0] + (fig.chest @ v(x, y, z)); spikes = [strand([A(0.040 + 0.012 * n, 0.050 - 0.006 * n, 0.030 - 0.030 * n), A(0.076 + 0.008 * n, 0.088 - 0.010 * n, 0.032 - 0.034 * n), A(0.090 + 0.022 * n, 0.140 - 0.026 * n, 0.028 - 0.044 * n)], [0.015, 0.010, 0.0015], steps=7) for n in range(3)]
for i in (0, 1):
    kx, _ = fig.spot("leg", i, 0.47); fr = unit(v(0.35 * (1 - 2 * i), 0.1, 1)); spikes += [strand([kx + fr * 0.048, kx + fr * 0.072 + v(0, 0.030, 0), kx + fr * 0.080 + v(0, 0.075, 0)], [0.020, 0.013, 0.0015], [0.014, 0.010, 0.0015], out=[fr] * 3, steps=7)]
p.add(Part(fuse(*spikes, k=0), "bone", 0x7A6E42, 150, "spikes", 0.0030))
p.add(trousers(fig, PANTS, "leather", loose=0.008, top=0.728, to=0.80, tris=440, crease=0.005, paint=lambda t: draw(t, line(((fig.limb_of("leg", 0, t.p)[0] + fig.limb_of("leg", 1, t.p)[0]) * 0 + t.p[:, 1] * 22 + np.abs(t.p[:, 0]) * 9) % 1 - 0.5, 0.05) * (t.n[:, 2] > 0.1) * (t.p[:, 1] < 0.66) * (t.p[:, 1] > 0.50) * 0.7, 0x16140E)))
for i in (0, 1): p.add(guard(fig, "leg", i, 0.41, 0.585, THORN, span=66, taper=(0.35, 0.35), loose=0.010, ridge=0.022, mat="bone", tris=80, name=f"knee{i}"), combat(fig, i, 0x25281E, t=0.66, plate=JACKET, accent=ACID if i else None))
p.add(guard(fig, "leg", 1, 0.12, 0.36, JACKET, face=25, span=56, taper=(1, 0.5), point=(0, 0.06), loose=0.012, thick=0.009, ridge=0.012, tris=80, name="thigh"))
p.add(belt(fig, 0x241E16, y=0.712, wide=0.015, tris=130, on=grow(fig.trunk, 0.008), tilt=(0.014, 0)), pouch(fig, 88, 0.690, 0x3A3222, (0.042, 0.050, 0.028)), pouch(fig, 118, 0.695, 0x3A3222, (0.042, 0.050, 0.028)))
h, _ = fig.hand(0, (-0.45, -0.45, 0.80), (-0.9, 0.1, -0.45), "fist", 1.08); p.add(Part(h, "leather", DARK, 170, "hand0", 0.0028, fine=1.2, line=0.7))
# the whip: out of her raised hand, once around her in the air, thorns and light on it
h, g = fig.hand(1, (-0.35, 0.10, 0.95), (0.85, -0.4, 0.2), "fist", 1.10); p.add(Part(h, "skin", SKIN, 170, "hand1", 0.0028, fine=1.2, line=0.7)); up_ = unit(v(-0.25, 0.92, 0.28))
p.add(Part(move(fuse(rod((0, -0.060, 0), (0, 0.062, 0), 0.0135), move(ring((0, 0, 0), 0.020, 0.0060), (0, 0.058, 0)), ball((0, -0.062, 0), 0.018), k=0.003), g.at, frame(up_, (0, 0, 1))), "metal", 0x5A5236, 90, "whip-handle", 0.0030))
o = g.at + up_ * 0.06; path = [o, o + v(-0.030, 0.085, 0.01), v(-0.300, 1.18, 0.05), v(-0.150, 1.36, -0.16), v(0.120, 1.32, -0.25), v(0.335, 1.06, -0.12), v(0.370, 0.78, 0.10), v(0.230, 0.52, 0.29), v(-0.060, 0.40, 0.30), v(-0.300, 0.36, 0.10), v(-0.330, 0.44, -0.10), v(-0.420, 0.60, -0.02)]
from kit.field import _curve as curve_
w = np.linspace(0.0135, 0.0060, len(path)); w[-1] = 0.002; WH = curve_(np.array(path, float), 160); from scipy.spatial import cKDTree as Tree; tree_ = Tree(WH)
def segments(t): i = tree_.query(t.p)[1]; draw(t, step(0.62, 0.72, np.abs(((i / 5.0) % 1) - 0.5) * 2), ACID, 1)
trail = lambda x, y, z: 0.42 * np.clip(tree_.query(np.stack([x, y, z], -1))[1] / 160, 0, 1) ** 0.7
p.add(Part(strand(path, w, steps=110), "leather", VINE, 290, "whip", 0.0034, paint=segments, sway=trail, phase=0.35)); barbs = []
for n in range(16, 156, 9): c, d = WH[n], unit(WH[min(n + 1, 159)] - WH[n - 1]); s = unit(np.cross(d, v(math.sin(n * 2.4), math.cos(n * 2.4), 0.3))); barbs.append(strand([c, c + s * 0.018 + d * 0.004, c + s * 0.030 + d * 0.020], [0.0085, 0.0060, 0.0012], steps=5))
p.add(Part(fuse(*barbs, k=0), "bone", 0x8A7E4C, 120, "barbs", 0.0028, sway=trail, phase=0.35, line=0.7))
WIDE = 0.98
