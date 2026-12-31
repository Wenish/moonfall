"""The Railway Enforcer: a huge guard in dark armor, one shoulder like a wall, closed helmet with slanted light, a humming baton in his fist."""
from people import *

LIGHT, ARMOR, CLOTH, DARK = 0xC45CFF, 0x4C4070, 0x2E2A40, 0x1C1A28
fig = Figure("m", muscle=1.32, heavy=1.16, hips=(-0.014, -0.022, 0), hip=(4, 10), sway=-3, turn=-14, lean=7, look=(5, 12, 0), shoulders=1.10, hands=((0.330, 0.640, 0.090), (-0.300, 0.720, 0.190)), elbows=((1, 0.1, -0.7), (-1, 0.1, -0.6)), feet=((0.150, 0.070), (-0.160, -0.060)), toes=(24, -36), knees=((0.3, 0, 1), (-0.45, 0, 1)))
PERSON = p = Person(fig, rim="nocthra", side=1); head = Head(fig, skin=0x8A5A44); p.add(helmet(head, ARMOR, trim=LIGHT, slit=LIGHT, kind="closed", tris=460), cowl(fig, 0x7A2E8C, y=1.000, high=0.056, wide=1.12, thick=0.026))
p.add(Part(fig.throat, "cloth", 0x1C1A24, 60, "neck"), cargo(fig, CLOTH, knees=ARMOR, to=0.80, trim=LIGHT))
p.add(jacket(fig, 0x352E4C, "leather", low=0.72, high=0.985, open=0.004, spread=1, sleeves=(0.90, 0.90), loose=0.014, thick=0.012, collar=0, tris=520, crease=0.007))
J = grow(fig.trunk, 0.015); p.add(plating(fig, [(0, 0.960), (0.070, 0.978), (0.118, 0.930), (0.104, 0.855), (0.050, 0.815), (0, 0.805)], ARMOR, on=J, loose=0.004, thick=0.016, ridge=0.012, tris=170, name="chest", paint=lambda t: draw(t, step(0.024, 0.020, np.abs(fig.chest_of(t.p)[:, 0]) + np.abs(fig.chest_of(t.p)[:, 1] - 0.905) * 0.5), LIGHT, 1)), plating(fig, [(0, 0.795), (0.060, 0.805), (0.074, 0.765), (0, 0.745)], ARMOR, on=J, loose=0.002, thick=0.012, tris=70, name="belly"), plating(fig, [(0, 0.975), (0.085, 0.975), (0.110, 0.900), (0.060, 0.820), (0, 0.810)], ARMOR, front=False, on=J, loose=0.004, thick=0.016, tris=120, name="back", trim=LIGHT))
# the wall on his left shoulder, a plate on the other
p.add(pauldron(fig, 0, ARMOR, 1.22, layers=2, trim=LIGHT, out=0.004, up=1.35), pauldron(fig, 1, ARMOR, 0.92, layers=2))
for i in (0, 1): p.add(guard(fig, "arm", i, 0.58, 0.93, ARMOR, face=10, span=115, taper=(1, 0.85), loose=0.018, thick=0.012, ridge=0.010, trim=LIGHT if i else None), combat(fig, i, 0x24222C, t=0.72, chunky=1.35, plate=ARMOR))
p.add(belt(fig, DARK, y=0.722, wide=0.020, on=grow(fig.trunk, 0.018), tris=140), pouch(fig, 60, 0.705, 0x302C3A, (0.05, 0.06, 0.032)), pouch(fig, -55, 0.705, 0x302C3A, (0.05, 0.06, 0.032)), pouch(fig, 105, 0.705, 0x302C3A, (0.05, 0.06, 0.032)), guard(fig, "leg", 0, 0.08, 0.38, ARMOR, face=35, span=60, loose=0.020, thick=0.010, ridge=0.012))


def baton(place, tag):
    inv = undo(place, 1.0)
    def lit(t): y = inv(t.p)[:, 1]; draw(t, step(0.14, 0.15, y) * step(0.415, 0.405, y) * (np.abs(((y - 0.14) / 0.045) % 1 - 0.5) < 0.30), LIGHT, 1)
    return [Part(place(fuse(rod((0, -0.09, 0), (0, 0.12, 0), 0.0150), box((0, 0.125, 0), (0.05, 0.022, 0.05), 0.004), k=0.002)), "leather", DARK, 80, "handle", 0.0032), Part(place(fuse(box((0, 0.28, 0), (0.030, 0.30, 0.030), 0.004), box((0, 0.435, 0), (0.042, 0.03, 0.042), 0.004), k=0.001)), "metal", 0x5C5C74, 90, "baton", 0.0032, paint=lit)]


h, g = fig.hand(1, (-0.10, -0.55, 0.80), (0.9, -0.3, 0.1), "fist", 1.2); p.add(Part(h, "leather", DARK, 180, "hand1", 0.0030, fine=1.1), baton(lambda f, at=(0, 0, 0), size=1.0: g.place(f, at, up=(-0.30, 0.62, 0.72), size=size), "")); h, _ = fig.hand(0, (0.1, -1, 0.15), (-1, 0, 0), "fist", 1.2); p.add(Part(h, "leather", DARK, 180, "hand0", 0.0030, fine=1.1))
