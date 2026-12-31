"""Marcus Hale, thirty years on the wall: a broad old soldier in a heavy armored coat, gray beard, one blind eye. A riot shield of steel and hard light stands before him, a short heavy pistol waits beside it."""
from people import *

ICE, COAT, PLATE, STEEL, DARK, SKIN = 0x46DCFF, 0x2C3A62, 0x7E89A6, 0x4C5874, 0x1A1F30, 0x7E5038
TURN = 0.16
fig = Figure("m", muscle=1.24, heavy=1.14, hips=(-0.004, -0.044, 0), hip=(3, 16), sway=-4, turn=-16, lean=6, look=(5, 18, -2), shoulders=1.06, hands=((0.225, 0.790, 0.270), (-0.310, 0.700, 0.170)), elbows=((1, -0.5, -0.1), (-1, 0.1, -0.6)), feet=((0.150, 0.150), (-0.170, -0.130)), toes=(8, -52), knees=((0.15, 0, 1), (-0.6, 0, 1)))
PERSON = p = Person(fig, rim="vitrix", side=1)
def scar(t, q):
    x, y, z = q.T; f = z > 0.05; r = np.hypot(x + 0.150, (y - 0.470) * 1.0); inside = (np.abs(x + 0.150) < 0.072) * (np.abs(y - 0.476) < 0.026 - ((x + 0.150) / 0.072) ** 2 * 0.020)
    draw(t, inside * step(0.034, 0.030, r) * f, 0xB4C6D4); draw(t, inside * step(0.012, 0.009, r) * f, 0x8CA0B4); draw(t, np.maximum(line(x + 0.165 - (y - 0.47) * 0.26, 0.0075) * (y > 0.26) * (y < 0.70) * (1 - inside), line(x + 0.105 - (y - 0.47) * 0.30, 0.0045) * (y > 0.52) * (y < 0.64)) * f, 0xC08A72)
head = Head(fig, skin=SKIN, eyes=0x6A4630, brows=0x4A464E, lip=0x7A4A40, wide=1.06, jaw=1.34, chin=1.40, cheek=0.90, nose=1.26, bridge=1.24, lips=0.86, eye=0.86, open=0.54, old=1.0, brow_shape=(-0.2, 1.1), marks=scar); p.add(head.part(tris=800))
GRAY = 0x55545E
p.add(short(head, GRAY, top=0.050, front=0.035, side=0.006, back=0.020, flow="back", wild=0.3, many=9, groove=0.012, nape=0.28, line=0.015, tris=300, tips=0x9A9CA8))
p.add(beard(head, 0x5A5862, full=1.15, long=0.12, tris=260, tips=0xB4B6C0))
# coat, breastplate, gorget
p.add(Part(fig.throat, "cloth", 0x181C2A, 50, "neck"), cargo(fig, 0x1C2030, to=0.80, pockets=False, tris=460))
p.add(jacket(fig, COAT, "leather", low=0.715, high=0.985, open=0.060, spread=1.0, sleeves=(0.90, 0.90), loose=0.019, thick=0.014, collar=0, cuff=0.010, tris=480, crease=0.007), top(fig, 0x202636, "cloth", low=0.72, high=0.99, loose=0.008, tris=160))
J = grow(fig.trunk, 0.014)
def worn(t): q = fig.chest_of(t.p); draw(t, line(np.abs(q[:, 0]) - 0.056 - (q[:, 1] - 0.82) * 0.16, 0.0024), 0x2A324A); draw(t, line(q[:, 1] - 0.870 + np.abs(q[:, 0]) * 0.30, 0.0024), 0x2A324A); draw(t, line(q[:, 0] * 0.8 + q[:, 1] - 0.945, 0.0012) * (q[:, 0] > 0.045), 0xB8C2D8); draw(t, step(0.006, 0.005, np.abs(q[:, 1] - 0.915)) * step(0.020, 0.018, np.abs(q[:, 0])), ICE, 1)
p.add(plating(fig, [(0, 0.960), (0.068, 0.976), (0.122, 0.944), (0.128, 0.860), (0.088, 0.792), (0, 0.775)], PLATE, on=J, loose=0.010, thick=0.016, ridge=0.014, tris=170, name="chest", paint=worn), plating(fig, [(0, 0.768), (0.078, 0.785), (0.072, 0.735), (0, 0.720)], STEEL, on=J, loose=0.004, thick=0.012, tris=60, name="belly"))
p.add(collar(fig, STEEL, "metal", high=0.094, flare=0.044, gap=34, y=0.978, thick=0.012, trim=None, tris=150))
p.add(pauldron(fig, 0, PLATE, 1.10, layers=3, trim=None, up=1.15), pauldron(fig, 1, STEEL, 0.98, layers=2, up=1.0), guard(fig, "arm", 1, 0.58, 0.90, STEEL, face=10, span=95, loose=0.030, thick=0.010, ridge=0.012, trim=ICE), guard(fig, "arm", 0, 0.58, 0.90, STEEL, face=20, span=95, loose=0.030, thick=0.010))
def edge(t):
    a, b = tails.field.uv(t.p).T; inner = np.sum((t.p - fig.hips - v(0, 0.7, 0)) * t.n * [1, 0, 1], 1) < 0; draw(t, inner * 1.0, 0x1A2342); draw(t, step(0.90, 0.905, a) * ~inner, 0x5A6A94); draw(t, line(np.minimum(b, 1 - b) - 0.035, 0.008) * ~inner, 0x5A6A94)
tails = skirts(fig, COAT, top_=0.738, length=0.56, spread=0.11, back=0.17, gap=48, wind=(-0.05, 0.01, -0.05), tris=460, paint=edge, on=grow(fig.body, 0.016), start=0.018, wave=0.018, thick=0.008); p.add(tails)
p.add(belt(fig, DARK, y=0.720, wide=0.020, on=grow(fig.trunk, 0.034), tris=140), pouch(fig, -48, 0.700, 0x2A3246, (0.050, 0.060, 0.032)), pouch(fig, 40, 0.700, 0x2A3246, (0.050, 0.060, 0.032)))
for i in (0, 1): p.add(guard(fig, "leg", i, 0.14, 0.38, STEEL, face=70, span=60, loose=0.016, thick=0.010, ridge=0.012), combat(fig, i, 0x1E2232, t=0.72, chunky=1.3, plate=PLATE if i == 0 else STEEL), guard(fig, "leg", i, 0.43, 0.57, PLATE if i else STEEL, span=62, loose=0.017, ridge=0.014))
p.add(hold(fig, 1, gun("heavy", metal=0x5C667E, body=0x222A3E, core=ICE, size=1.20, fat=1.25), (-0.48, -0.12, 0.86), (0, 1, 0.1), glove=DARK, size=1.15)[0])
# the shield: steel head, foot and spine, hard light between them, so one still sees who is behind
h, g = fig.hand(0, (0.30, 0.25, 0.92), (-0.95, 0.1, 0.3), "fist", 1.15); p.add(Part(h, "leather", DARK, 170, "hand0", 0.0030))
S = floating(g.at + v(0.055, -0.090, 0.065), (0.06, 1, -0.10), (0.30, 0.06, 0.95)); SHAPE = [(-0.100, 0.330), (0.100, 0.330), (0.165, 0.260), (0.165, -0.210), (0.085, -0.330), (-0.085, -0.330), (-0.165, -0.210), (-0.165, 0.260)]
flat = outline(SHAPE); inner_ = outline([(x * 0.90, y * 0.945) for x, y in SHAPE]); sin_ = undo(S, 1.0)
def frame_(x, y): return np.maximum(flat(x, y), -inner_(x, y))
steel_ = Field(lambda q: np.maximum(np.maximum(flat(q[:, 0], q[:, 1]), np.minimum(np.minimum(0.215 - q[:, 1] - np.abs(q[:, 0]) * 0.35, q[:, 1] + 0.215 - np.abs(q[:, 0]) * 0.25), np.abs(q[:, 0]) - 0.022 - np.maximum(np.abs(q[:, 1]) - 0.05, 0) * 0.02) * 0.93), np.abs(q[:, 2]) - 0.011).astype(np.float32), v(-0.18, -0.34, -0.02), v(0.18, 0.34, 0.02))
slats = [move(box((0, 0, 0), (0.128, 0.024, 0.011), 0.002), (k * 0.088, y, 0), turn(0, 0, k * -22)) for k in (1, -1) for y in (0.150, 0.050, -0.050, -0.150)]; rails = [box((k * 0.151, 0.005, 0), (0.015, 0.420, 0.014), 0.002) for k in (1, -1)]; cells = both(fuse(*slats, *rails), Field(lambda q: flat(q[:, 0], q[:, 1]).astype(np.float32), v(-0.18, -0.34, -0.02), v(0.18, 0.34, 0.02)))
def face_(t):
    x, y, z = sin_(t.p).T; e = flat(x.astype(np.float32), y.astype(np.float32)); draw(t, step(-0.010, -0.006, e), 0x98A4C0); draw(t, line(np.abs(y) - 0.265 - 0.0 * x, 0.0035) * (np.abs(x) < 0.075), ICE, 1); draw(t, line(np.abs(x) - 0.0165, 0.0018) * (np.abs(y) < 0.19), 0x0A0E1A); draw(t, line(((x + y) / 0.05) % 1 - 0.5, 0.20) * (y < -0.285) * (y > -0.32), 0x2A3450)
p.add(Part(S(steel_), "suit", 0x55638A, 230, "shield", 0.0040, paint=face_), Part(S(cells), "neon", 0x2C9CD0, 230, "light", 0.0036, glow=0.8, line=0.5))
