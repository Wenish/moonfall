"""The Stranger, Beyond the Horizon: tall and still, a black coat over worn armor, his face wrapped up to two eyes of light. The lining of the coat is a galaxy, and its hem comes apart into stars."""
from people import *

GOLD, STAR, COAT, ARMOR, DARK, ICE = 0xFFC46A, 0xFFF0D0, 0x23212F, 0x3A3848, 0x15141C, 0x8FD0FF
fig = Figure("m", muscle=1.05, tall=1.03, shoulders=1.12, hips=(0.012, 0.012, 0), hip=(-3, -8), sway=1, turn=12, lean=-1, look=(-16, 8, 3),
             hands=((0.300, 0.900, 0.225), (-0.285, 0.660, 0.115)), elbows=((1, -0.7, -0.4), (-1, -0.2, -0.7)), feet=((0.115, -0.045), (-0.135, 0.070)), toes=(26, -20), knees=((0.2, 0, 1), (-0.3, 0, 1)))
PERSON = p = Person(fig, rim="cafe", side=-1); HEIGHT = 1.5; SHOT = 0.52; TURN = 0.10; WIDE = 1.05


def sky(q, seed=3):
    """The galaxy: clouds of violet, rose and blue with many stars. Returns colors and how much they shine."""
    a = noise(q * 7.5, seed); b = noise(q * 16 + a[:, None] * 2.2, seed + 1); c = mix(rgb(0x1C1258) * np.ones((len(q), 1)), rgb(0xA83CC0), step(0.42, 0.70, a)); c = mix(c, rgb(0xFF9A5C), step(0.58, 0.80, b * 0.6 + a * 0.45)); c = mix(c, rgb(0x3FA8F0), step(0.62, 0.80, noise(q * 10, seed + 5)) * 0.8)
    cell = np.floor(q * 46); h = noise(cell * 1.37 + 0.5, seed + 9); r = np.linalg.norm(q * 46 - cell - 0.5, axis=1); stars = step(0.42, 0.16, r) * (h > 0.70); return mix(c, rgb(0xFFFFFF), stars), np.clip(0.34 + 0.45 * step(0.45, 0.75, b) + stars, 0, 1)


# in the shade of the hat: no face, only two eyes
eyes = lambda t, q: [draw(t, 0.7 * np.exp(-(((np.abs(q[:, 0]) - 0.150) / 0.13) ** 2 + ((q[:, 1] - 0.455) / 0.060) ** 2)) * step(0.1, 0.2, q[:, 2]), 0xC87A3A, 0.6), draw(t, step(0.020, 0.008, np.abs(q[:, 1] - 0.448 - (np.abs(q[:, 0]) - 0.15) * 0.30)) * step(0.085, 0.070, np.abs(np.abs(q[:, 0]) - 0.150)) * (q[:, 2] > 0.1), 0xFFF2C8, 1)] and None
head = Head(fig, skin=0x2C2436, eyes=0xFFE2A0, brows=0x100C18, lip=0x241C30, glow_eyes=1.0, jaw=1.20, open=0.5, brow_shape=(-0.6, 1.6), marks=eyes); p.add(head.part(tris=420))
p.add(mask(head, DARK, "cloth", muzzle=False, filters=False, loose=0.078, top=0.385, tris=170), cowl(fig, 0x2B2836, high=0.078, wide=1.08, thick=0.026, tris=300))
p.add(hat(head, 0x1D1B27, brim=0.72, crown=0.33, tilt=(6, 0, -4), curl=0.05, dip=0.04, at=0.735, band=GOLD, rim=GOLD, tris=400))

# armor under the coat
p.add(suit(fig, 0x2A2836, "suit", low=0.70, arms=(0.90, 0.90), tris=620, high=1.03, crease=0.0030, neck=False))
p.add(plating(fig, [(0, 0.955), (0.070, 0.962), (0.098, 0.905), (0.082, 0.838), (0, 0.815)], ARMOR, loose=0.006, thick=0.010, ridge=0.010, tris=130, name="chest", paint=lambda t: draw(t, line(np.hypot(fig.chest_of(t.p)[:, 0], fig.chest_of(t.p)[:, 1] - 0.888) - 0.021, 0.0030) * (t.n[:, 2] > 0), GOLD, 1)))
p.add(plating(fig, [(0, 0.803), (0.060, 0.815), (0.048, 0.765), (0, 0.745)], ARMOR, loose=0.006, thick=0.007, tris=60, name="belly"))
p.add(cargo(fig, 0x262431, loose=0.012, top=0.735, to=0.80, tris=420, pockets=False, knees=ARMOR))
p.add(belt(fig, 0x4A3A34, y=0.718, wide=0.017, tris=120), belt(fig, 0x5A463A, y=0.690, wide=0.015, tilt=(0.026, 0.012), over=0.015, name="gunbelt", tris=120, paint=lambda t: draw(t, step(0.5, 0.7, np.abs(((np.arctan2(t.p[:, 0], t.p[:, 2]) * 7.0) % 1) - 0.5) * 2) * 0.9, GOLD, 0.8)))
p.add(pouch(fig, 62, 0.690, 0x3A3038), pouch(fig, -40, 0.700, 0x3A3038, (0.030, 0.036, 0.020)))
for i in (0, 1): p.add(combat(fig, i, 0x1F1D28, t=0.70, plate=ARMOR, tris=330))

# the coat
def cloth(t): bands(fig, GOLD, "arm", (0.80,), 0.008)(t); piping(fig, GOLD, 0.092, wide=0.0045)(t)
p.add(jacket(fig, COAT, "leather", low=0.745, high=0.995, open=0.092, spread=0.95, sleeves=(0.60, 0.86), loose=0.022, thick=0.011, collar=0, tris=500, paint=cloth, cuff=0.008, crease=0.006))
p.add(collar(fig, COAT, high=0.095, flare=0.050, gap=44, trim=GOLD, tris=150))
p.add(pauldron(fig, 1, ARMOR, size=1.05, layers=2, trim=GOLD, tris=90))
def lining(t):
    a, b = tails.field.uv(t.p).T; mid = fig.at_hip(v(0, 0.6, 0.02)); out = (t.n * (t.p - mid) * [1, 0, 1]).sum(1); inner = step(0.004, -0.004, out); c, g = sky(t.p.astype(float)); t.color[:] = mix(t.color, c, inner); t.glow[:] = np.maximum(t.glow, inner * g)
    # outside, the night begins at the hem: first single stars, then nothing but them
    low = step(0.55, 1.0, a) * (1 - inner); t.color[:] = mix(t.color, c, low * 0.8); t.glow[:] = np.maximum(t.glow, low * g * 0.8); draw(t, np.maximum(step(0.975, 0.985, a), step(0.022, 0.012, np.minimum(b, 1 - b))), GOLD, 1)
tails = skirts(fig, COAT, "leather", top_=0.758, length=0.64, spread=0.22, back=0.26, gap=50, wind=(0.14, 0.05, -0.04), tris=700, paint=lining, start=0.024, ragged=0.55, wave=0.020, sway=0.5, seed=5); p.add(tails)

# where the hem ends it goes on as a constellation
rng = np.random.default_rng(8); spots = []
for n in range(9):
    a = np.radians(84 + 26 * n); r = 0.35 + 0.09 * rng.random(); spots.append(v(np.sin(a) * r + 0.07, 0.17 + 0.11 * rng.random() + 0.04 * (n % 2), np.cos(a) * (r + 0.02) - 0.04))
for n in range(0, 9, 2): p.add(Part(fuse(ball(spots[n], 0.0115), *([ball(spots[n + 1], 0.0085), rod(spots[n], spots[n + 1], 0.0026)] if n + 1 < 9 else []), k=0.002), "neon", (STAR, ICE, GOLD)[n // 2 % 3], 56, f"stars{n}", 0.0030, glow=1, sway=lambda x, y, z: 0 * x + 0.65, phase=0.5, hidden=False, ink=0, clear=0.0))

# left: a hand of steel with a small dark star over it. Right: the revolver, light in every gap
p.add(guard(fig, "arm", 0, 0.60, 0.93, ARMOR, face=70, span=150, loose=0.006, thick=0.009, trim=GOLD, tris=110))
open_, g0 = fig.hand(0, (0.45, 0.28, 0.85), (-0.15, 1, -0.2), "claw", 1.26)
def joints(t): q = np.linalg.norm(t.p - fig.wrist[0], axis=1); draw(t, step(0.35, 0.7, np.abs(((q * 62) % 1) - 0.5) * 2) * 0.9, 0x14131C); draw(t, line(q - 0.036, 0.0022), GOLD, 1)
p.add(Part(open_, "metal", 0x8A8494, 260, "hand0", 0.0028, fine=1.3, paint=joints))
orb = g0.at + v(0.012, 0.105, 0.012); p.add(Part(fuse(ball(orb, 0.036), k=0), "neon", 0x06040C, 90, "eclipse-ball", mode=1, phase=0.1), Part(move(ring((0, 0, 0), 0.043, 0.0065), orb, turn(80, 0, 14)), "neon", 0xFFD79A, 110, "corona", 0.0030, glow=1, mode=1, phase=0.1, hidden=False))
def cracks(t, x, y, z, mat): draw(t, line(np.abs(noise(np.stack([x, y, z], 1) * [70, 46, 40], 4) - 0.5), 0.022) * (z > 0.05) * (mat == "metal"), 0xFFC878, 1)
p.add(hold(fig, 1, gun("revolver", metal=0x514D60, body=0x2A2836, core=GOLD, size=1.75, fat=1.1, paint=cracks), (-0.10, -0.86, 0.46), (0.05, 0.4, 0.9))[0])
