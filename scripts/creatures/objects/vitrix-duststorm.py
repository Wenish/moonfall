"""Duststorm Ambush: three outlines in a storm full of static. First you see their eyes, then it's too late."""
from people import *

ICE, SNOW, DARK = 0x4AE4FF, 0xD8FAFF, 0x141B38
PERSON = p = Person(rim="vitrix"); HEIGHT = 1.8
A = dict(sex="m", lean=8, look=(10, 0, 0), hands=((0.22, 0.72, 0.24), (-0.20, 0.66, 0.16)), elbows=((1, -0.4, -0.3), (-1, -0.4, -0.3)), feet=((0.12, -0.10), (-0.14, 0.12)), hips=(0, -0.02, 0))
fig, held = two_hands(A, 1, gun("carbine", metal=0x3A4A78, body=0x141A32, core=ICE, size=1.5), (0.35, 0.02, 0.9), glove=DARK); p.add(shadow_of(fig, DARK, SNOW, gun_=held))
for n, (x, z, s, k) in enumerate(((0.40, -0.30, 0.84, -1), (-0.44, -0.24, 0.88, 1))):
    f = Figure("f" if n else "m", lean=6, turn=k * 18, look=(8, k * -10, 0), hands=((0.28, 0.62, 0.12), (-0.28, 0.62, 0.12)), feet=((0.13, 0.08 * k), (-0.13, -0.08 * k))); g = hold(f, n, gun("pistol", metal=0x3A4A78, body=0x141A32, core=ICE, size=1.5), ((-0.5, 0.5)[n], -0.5, 0.7), glove=DARK)[0]
    p.add(shifted(shadow_of(f, 0x1E2A54, ICE, seed=n + 2, gun_=g), (x, 0.02, z), turn(0, -k * 14, 0), s, f"b{n}"))
# the storm winds around them
rng = np.random.default_rng(11)
def dust(t): n = noise(t.p * [9, 26, 9], 4); t.color[:] = mix(t.color, t.color * 0.55, step(0.35, 0.65, n))
for n in range(13):
    y, r, a0 = 0.03 + 0.072 * n + 0.05 * (n % 2), 0.56 + 0.05 * (n % 3), rng.uniform(0, 6.28); pts = [(math.cos(a0 + u * 2.6) * r, y + 0.10 * u, math.sin(a0 + u * 2.6) * r * 0.62) for u in np.linspace(0, 1, 8)]; w = np.array([0.002, 0.012, 0.022, 0.028, 0.026, 0.018, 0.009, 0.002]) * (1.25 - 0.05 * n)
    p.add(Part(strand(pts, w, w * 0.7, steps=30), "cloth", (0x6A7CB8, 0x8898CC, 0x54669E)[n % 3], 200, f"dust{n}", 0.0050, paint=dust))
for n, (x, y) in enumerate(((-0.58, 0.78), (0.50, 0.92), (-0.30, 1.18), (0.62, 0.42))): p.add(glow_line([(x, y, 0.1), (x + 0.05, y + 0.08, 0.1), (x - 0.02, y + 0.12, 0.1), (x + 0.06, y + 0.24, 0.1)], 0.011, ICE, f"static{n}", tris=40))
