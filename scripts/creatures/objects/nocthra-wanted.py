"""Wanted Dead or Alive: a face made of light, a number that keeps going up, and a sight that has already found it."""
from people import *

PINK, VIOLET, BONE, DARK = 0xFF4FC0, 0xA06CFF, 0xF4E8FF, 0x1A1430
PERSON = p = Person(rim="nocthra"); HEIGHT = 1.8
SEG = {"0": "abcdef", "5": "acdfg", "9": "abcdfg"}
def digit(x, y, ch, at, s):
    x, y = (x - at[0]) / s, (y - at[1]) / s; on = np.zeros(len(x)); bar = lambda cx, cy, w, h: (np.abs(x - cx) < w) & (np.abs(y - cy) < h); where = dict(a=(0, 1, .42, .12), g=(0, 0, .42, .12), d=(0, -1, .42, .12), f=(-.5, .5, .12, .40), b=(.5, .5, .12, .40), e=(-.5, -.5, .12, .40), c=(.5, -.5, .12, .40))
    for k in SEG[ch]: on = np.maximum(on, bar(*where[k]))
    return on
card = [(-0.40, -0.56), (0.32, -0.56), (0.40, -0.48), (0.40, 0.56), (-0.32, 0.56), (-0.40, 0.48)]
def poster(t, x, y, d):
    front = t.n[:, 2] > 0.2; draw(t, line(d + 0.028, 0.007) * front, PINK, 1); scan = 0.5 + 0.5 * np.sin(y * 260)
    # somebody in a hood
    ax = np.abs(x); hood_ = np.minimum(np.hypot(x / 0.215, (y - 0.13) / 0.27) - 1, np.maximum(np.abs(y + 0.17) - 0.09, ax - 0.29 + (y + 0.17) * 0.6) * 4); hole = np.hypot(x / 0.125, (y - 0.09) / 0.165) - 1
    draw(t, step(0.02, -0.02, hood_) * front, mix(np.tile(rgb(0x5A34B8), (len(x), 1)), rgb(PINK), step(-0.2, 0.35, y)) * (0.75 + 0.25 * scan[:, None]), 0.8); draw(t, step(0.04, -0.04, hole) * front, 0x0A0716, 0.01)
    draw(t, step(0.018, 0.010, np.abs(y - 0.115 - (ax - 0.06) * 0.30)) * step(0.045, 0.036, np.abs(ax - 0.062)) * front, 0xFFFFFF, 1)
    # what they're worth
    for n, ch in enumerate("95000"): draw(t, digit(x, y, ch, (-0.245 + n * 0.112 + (0.03 if n > 1 else 0), -0.405), 0.058) * front, 0xFFE0A0, 1)
    draw(t, (np.abs(y - 0.485) < 0.030) * (np.abs(((x / 0.092) % 1) - 0.5) < 0.38) * (ax < 0.275) * front, BONE, 1); draw(t, line(y + 0.295, 0.004) * (ax < 0.33) * front, VIOLET, 1)
tilt = (-4, -16, -5); at = np.array([0.0, 0.66, 0.0]); p.add(sheet_of(card, at, tilt, DARK, "poster", thick=0.045, mat="suit", glow=0, paint=poster, tris=260, voxel=0.0040))
m = turn(*tilt); w = lambda x, y, z=0.0: at + m @ v(x, y, z)
# the sight around the head, a little in front of it
r0 = 0.300; c = w(0.0, 0.11, 0.15); p.add(Part(cut(move(ring((0, 0, 0), r0, 0.013), c, m @ turn(90, 0, 0)), *[move(box((0, 0, 0), (0.12, 0.12, 0.2), 0.0), c + m @ v(r0 * math.cos(a), r0 * math.sin(a), 0), m @ turn(0, 0, math.degrees(a))) for a in (0.785, 2.356, 3.927, 5.498)]), "neon", PINK, 260, "sight", 0.0042, glow=1, hidden=False))
for n in range(4): a = n * math.pi / 2; d = m @ v(math.cos(a), math.sin(a), 0); p.add(Part(rod(c + d * (r0 - 0.075), c + d * (r0 + 0.075), 0.012), "neon", 0xFFFFFF, 40, f"mark{n}", 0.0040, glow=1, hidden=False))
# smaller ones that nobody took yet
for n, (x, y, z, s, k) in enumerate(((-0.56, 0.98, -0.30, 0.34, 24), (0.58, 0.40, -0.30, 0.36, -30), (0.52, 1.10, -0.40, 0.26, -10))): p.add(sheet_of(card, (x, y, z), (0, k, 8 * (-1) ** n), 0x2A1E50, f"other{n}", thick=0.03, mat="suit", size=s, tris=70, paint=lambda t, a, b, d: (draw(t, line(d + 0.05, 0.02), VIOLET, 1), draw(t, step(0.02, -0.02, np.hypot(a / 0.2, (b - 0.1) / 0.26) - 1), VIOLET, 0.7), draw(t, (np.abs(b + 0.40) < 0.05) * (np.abs(a) < 0.28), PINK, 1))))
