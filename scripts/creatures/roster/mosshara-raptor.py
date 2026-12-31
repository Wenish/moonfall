"""Frontier Raptor: a hunter on two huge legs with a crest of black blades, light running in thin stripes over dark hide, and an armored saddle nobody has stayed in."""
from people import *

ACID, AMBER, GREEN, BELLY, BONE, LEATHER = 0xB4FF3E, 0xFFB03A, 0x2C4A34, 0x5E5A3E, 0xA89A78, 0x3E2E22
YAW = turn(0, 38, 0); MID = v(-0.10, 0, -0.08)
"""The animal looks along +z of its own space, `world` turns it so the table sees its flank."""
world = lambda f: move(f, MID, YAW); inv = lambda p: (np.asarray(p, float) - MID) @ YAW
PERSON = p = Person(rim="mosshara", side=-1)

line_ = [(0.330, 0.935, -0.400), (0.210, 0.815, -0.420), (0.060, 0.728, -0.310), (0, 0.690, -0.130), (0, 0.675, 0.040), (0, 0.710, 0.200), (0, 0.775, 0.310), (0, 0.860, 0.385), (0, 0.935, 0.430), (0, 0.975, 0.480)]
wide = [0.010, 0.026, 0.050, 0.092, 0.102, 0.090, 0.074, 0.062, 0.058, 0.056]; high = [0.012, 0.030, 0.062, 0.118, 0.126, 0.114, 0.092, 0.076, 0.070, 0.062]; ups = [(-0.3, 1, 0), (-0.2, 1, 0), (0, 1, 0), (0, 1, 0), (0, 1, 0), (0, 1, -0.35), (0, 0.6, -1), (0, 0.15, -1), (0, 0.2, -1), (0, 0.8, -1)]
trunk = strand(line_, wide, high, out=ups, steps=46)
def leg(k, hip, knee, hock, ankle):
    return fuse(strand([hip, (np.array(hip) + knee) / 2 + np.array([k * 0.014, 0.0, 0.0]), knee], [0.062, 0.066, 0.036], [0.092, 0.080, 0.040], out=[(0, 0.4, 1)] * 3, steps=10), strand([knee, np.array(knee) * 0.68 + np.array(hock) * 0.32 + np.array([0, 0, -0.016]), hock], [0.034, 0.037, 0.0185], [0.036, 0.042, 0.021], out=[(0, 0.5, 1)] * 3, steps=10), strand([hock, (np.array(hock) + ankle) / 2, ankle], [0.0205, 0.0170, 0.0210], [0.024, 0.0180, 0.0220], out=[(0, 0, 1)] * 3, steps=8), k=0.018)
L = [(1, (0.070, 0.640, -0.070), (0.112, 0.470, 0.110), (0.112, 0.250, -0.085), (0.118, 0.052, 0.020)), (-1, (-0.070, 0.640, -0.070), (-0.112, 0.455, 0.050), (-0.116, 0.250, -0.190), (-0.122, 0.052, -0.120))]
legs = [leg(*q) for q in L]; toes, claws = [], []
for k, _, _, _, a in L:
    for s, far in ((-0.42, 0.112), (0.42, 0.112)):
        o = np.array([math.sin(s), 0, math.cos(s)]); toes.append(strand([a, a + o * far * 0.5 + np.array([0, -0.006, 0]), a + o * far + np.array([0, -0.030, 0])], [0.021, 0.018, 0.0135], [0.021, 0.0170, 0.0130], out=[(0, 1, 0)] * 3, steps=8)); claws.append(strand([a + o * far * 0.94 + np.array([0, -0.026, 0]), a + o * (far + 0.030) + np.array([0, -0.016, 0]), a + o * (far + 0.056) + np.array([0, -0.046, 0])], [0.0110, 0.0085, 0.0018], steps=7))
    # the sickle on the inside, always lifted
    s = np.array([-k * 0.016, 0.018, 0.020]); toes.append(strand([a + s * 0.4, a + s + np.array([0, 0.016, 0.026])], [0.018, 0.013], steps=5)); claws.append(strand([a + s + np.array([0, 0.014, 0.022]), a + s + np.array([-k * 0.002, 0.052, 0.050]), a + s + np.array([-k * 0.004, 0.030, 0.098])], [0.0135, 0.0105, 0.0018], out=[(1, 0, 0)] * 3, steps=9))
arms = []
for k in (1, -1):
    a, b, c = np.array([k * 0.078, 0.735, 0.235]), np.array([k * 0.118, 0.640, 0.215]), np.array([k * 0.100, 0.625, 0.335]); arms.append(fuse(strand([a, b], [0.032, 0.022], steps=6), strand([b, c], [0.021, 0.015], steps=6), k=0.01))
    for n in (-1, 0, 1): t = c + np.array([n * 0.016, -0.004, 0.026]); arms.append(rod(c, t, 0.0115, 0.0085)); claws.append(strand([t, t + np.array([n * 0.006, -0.004, 0.022]), t + np.array([n * 0.008, -0.034, 0.030])], [0.0085, 0.0070, 0.0015], steps=7))

# the head looks round to whoever is there
HEAD = turn(12, -34, 6); AT = v(0, 0.980, 0.475); BIG_ = 1.42; skull_ = lambda f: move(f, AT, HEAD, BIG_); inner = lambda q: ((np.asarray(q, float) - AT) @ HEAD) / BIG_
upper = fuse(strand([(0, 0.004, -0.040), (0, 0.024, 0.030), (0, 0.016, 0.120), (0, 0.002, 0.205), (0, -0.006, 0.250)], [0.050, 0.060, 0.041, 0.030, 0.017], [0.052, 0.050, 0.033, 0.024, 0.016], out=[(0, 1, 0)] * 5, steps=20), *[rod((k * 0.044, 0.050, 0.000), (k * 0.030, 0.034, 0.130), 0.016, 0.009) for k in (1, -1)], *[ball((k * 0.013, 0.014, 0.232), (0.009, 0.010, 0.014)) for k in (1, -1)], k=0.014)
upper = cut(upper, *[ball((k * 0.060, 0.026, 0.060), (0.016, 0.017, 0.022)) for k in (1, -1)], k=0.006)
jaw = strand([(0, -0.030, -0.020), (0, -0.046, 0.060), (0, -0.060, 0.150), (0, -0.062, 0.215)], [0.040, 0.036, 0.026, 0.013], [0.024, 0.018, 0.013, 0.010], out=[(0, 1, 0.3)] * 4, steps=14)
teeth = [strand([(k * (0.036 - n * 0.0042), -0.012, 0.085 + n * 0.026), (k * (0.036 - n * 0.0042), -0.036, 0.089 + n * 0.026)], [0.0066, 0.0016], steps=4) for n in range(6) for k in (1, -1)] + [strand([(k * (0.027 - n * 0.0040), -0.056 - n * 0.003, 0.105 + n * 0.028), (k * (0.026 - n * 0.0040), -0.034 - n * 0.003, 0.108 + n * 0.028)], [0.0060, 0.0015], steps=4) for n in range(4) for k in (1, -1)]

from kit.field import _curve
from scipy.spatial import cKDTree
SPINE = _curve(np.hstack([np.array(line_), np.array(ups, float)]), 900); C_, O_ = SPINE[:, :3], SPINE[:, 3:] / np.linalg.norm(SPINE[:, 3:], axis=1, keepdims=True); FAR = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(C_, axis=0), axis=1))]); NEAR = cKDTree(C_)
def on_trunk(q):
    """1 on the back and -1 under the belly, how far along the trunk, and how much it's a leg."""
    i = NEAR.query(q)[1]; w = q - C_[i]; return (w * O_[i]).sum(1) / np.maximum(np.linalg.norm(w, axis=1), 1e-6), FAR[i], step(0.012, 0.045, trunk(q.astype(np.float32)))
def scales(p):
    q = inv(p); up, _, far = on_trunk(q); tile = lambda h: np.tile(rgb(h), (len(p), 1)); green = mix(tile(GREEN), tile(0x1E3A34), step(0.35, 0.75, noise(q * 13, 3))); shin = mix(green, tile(0x3A3C2C), step(0.36, 0.16, q[:, 1]) * 0.8); return mix(mix(tile(BELLY), green, step(-0.55, 0.45, up)), shin, far)
def skin(t):
    q = inv(t.p); u, a, leg_ = on_trunk(q); a = a + (1 - u) * 0.035; f = np.abs(((a * 13.5) % 1) - 0.5) * 2
    # rows of scales, each with a light upper edge
    a_ = a * (1 - leg_) + q[:, 1] * leg_; g = np.stack([a_ * 62, np.where(leg_ > 0.5, np.arctan2(np.abs(q[:, 0]) - 0.1, q[:, 2]) * 4, np.arccos(np.clip(u, -1, 1)) * 5 * np.sign(q[:, 0]))], 1); g[:, 1] += (np.floor(g[:, 0]) % 2) * 0.5; c = np.hypot((g[:, 0] % 1) - 0.5, (g[:, 1] % 1) - 0.5); t.color[:] = t.color * (0.80 + 0.34 * step(0.52, 0.30, c))[:, None]
    draw(t, step(0.66, 0.78, f + (noise(q * 40, 2) - 0.5) * 0.20) * step(-0.10, 0.25, u) * (1 - leg_) * 0.9, 0x101C18); draw(t, step(0.88, 0.93, f + (noise(q * 40, 2) - 0.5) * 0.16) * step(0.0, 0.2, u) * step(0.985, 0.93, u) * (1 - leg_), ACID, 1)
    h = np.abs((((q[:, 1] - np.abs(q[:, 2]) * 0.25) * 17) % 1) - 0.5) * 2 + (noise(q * 40, 2) - 0.5) * 0.24; o = leg_ * step(0.090, 0.120, np.abs(q[:, 0])) * step(0.30, 0.34, q[:, 1]); draw(t, step(0.52, 0.66, h) * o * 0.9, 0x101C18); draw(t, step(0.84, 0.91, h) * o, ACID, 1)
body = world(fuse(trunk, *legs, k=0.040)); p.add(Part(body, "leather", scales, 1200, "body", 0.0046, paint=skin, fine=1.2))
def limb(t): y = inv(t.p)[:, 1]; draw(t, step(0.45, 0.62, np.abs(((y * 46) % 1) - 0.5) * 2) * 0.35, 0x101C18)
p.add(Part(world(fuse(*toes, k=0.010)), "leather", 0x34402E, 330, "toes", 0.0036, paint=limb), Part(world(fuse(*arms, k=0.008)), "leather", 0x2C4A36, 260, "arms", 0.0034, paint=limb), Part(world(fuse(*claws, k=0)), "bone", BONE, 250, "claws", 0.0028))
def face(t):
    q = inner(inv(t.p)); x, y, z = q.T; draw(t, step(0.012, -0.010, y) * 0.75, BELLY); draw(t, step(0.028, 0.040, y) * step(0.0, 0.03, z) * (np.abs(x) < 0.024) * 0.8, 0x101C18); draw(t, line(np.abs(x) - 0.032 + z * 0.06, 0.004) * (y > 0.03) * (z > 0.01) * (z < 0.17), ACID, 1); e = np.hypot(y - 0.026, z - 0.060); draw(t, step(0.034, 0.024, e) * (np.abs(x) > 0.025), 0x16302C); c = noise(q * 150, 5); t.color[:] = t.color * (0.84 + 0.30 * c)[:, None]; draw(t, step(0.006, 0.004, np.hypot(np.abs(x) - 0.014, z - 0.244)) * (y > 0.006), 0x10201C)
p.add(Part(world(skull_(upper)), "leather", 0x2E5240, 540, "head", 0.0030, paint=face, fine=2.0, line=0.6)); p.add(Part(world(skull_(jaw)), "leather", 0x4E5238, 170, "jaw", 0.0030, fine=1.5, line=0.6, paint=lambda t: draw(t, step(-0.2, 0.5, ((t.n @ YAW) @ HEAD)[:, 1]) * 0.85, 0x6A2A34)), Part(world(skull_(fuse(*teeth, k=0))), "bone", 0xCFC4A0, 150, "teeth", 0.0022, line=0.4))
def iris(t): q = inner(inv(t.p)); draw(t, step(0.0045, 0.0028, np.abs(q[:, 2] - 0.062)) * step(0.017, 0.012, np.abs(q[:, 1] - 0.026)), 0x1A0C10)
p.add(Part(world(skull_(fuse(*[ball((k * 0.046, 0.026, 0.060), (0.0125, 0.0120, 0.0160)) for k in (1, -1)]))), "neon", AMBER, 110, "eyes", 0.0024, glow=0.95, paint=iris, fine=2.0, line=0.5))

# feathers: a crest, sleeves on the arms, a fan on the tail
def plumes(rows, color, tips, tris, name, sway):
    curves = [np.asarray(r[0], float) for r in rows]; f = fuse(*[strand(c, w, th, out=o, steps=12) for (c, w, th, o) in rows], k=0.003); W = lambda c: (np.asarray(_c(c)) @ YAW.T) + MID
    from kit.field import _curve as smooth_; _c = lambda c: smooth_(np.asarray(c, float), 16); g = Locks([W(c) for c in curves]); g.tips, g.glow_tips = tips, 0.0; return Part(world(f), "hair", color, tris, name, 0.0034, guide=g, sway=sway)
H = lambda q: np.asarray(AT) + HEAD @ (np.asarray(q, float) * BIG_); crest = []
for n in range(9):
    a = math.radians(38 + n * 13); s = (n % 3 - 1) * 0.045; r = 0.200 - 0.012 * abs(n - 3) ; o = np.array([s * 1.3, math.sin(a) * 0 + math.cos(a + 0.35), -math.sin(a + 0.35)]); root = np.array([s * 0.6, 0.042 - n * 0.010, -0.004 - n * 0.008]); crest.append(([H(root), H(root + o * r * 0.5), H(root + o * r + np.array([s, 0, -0.030]))], [0.018, 0.024, 0.003], [0.010, 0.007, 0.002], [HEAD @ np.array([1.0, 0, 0.1 - s * 12])] * 3))
p.add(plumes(crest, 0x1E2A26, 0x8AC83A, 340, "crest", lambda x, y, z: 0.16 * smooth(1.10, 1.32, y)))
fan = [([np.array(line_[1]) * (1 - u) + np.array(line_[0]) * u, np.array(line_[0]) + np.array([d * 0.35, e * 0.45, -0.030]), np.array(line_[0]) + np.array([d, e, -0.070])], [0.012, 0.025, 0.005], [0.008, 0.008, 0.003], [(0.3, 0.1, 1)] * 3) for u, d, e in ((0.2, 0.05, 0.11), (0.55, 0.12, 0.08), (0.9, 0.15, 0.00))]
p.add(plumes(fan, 0x1E2A26, 0x8AC83A, 220, "fan", lambda x, y, z: np.full(len(x), 0.4, np.float32)))

# the saddle: blanket, seat with horn and cantle, girth and stirrups
near_ = lambda z0, z1, y0: both(both(half((0, 0, z1), (0, 0, 1)), half((0, 0, z0), (0, 0, -1))), above(y0))
blanket = both(shell(grow(trunk, 0.016), 0.012), near_(-0.160, 0.130, 0.660)); seat = both(shell(grow(trunk, 0.034), 0.024), near_(-0.115, 0.090, 0.705)); flap = both(shell(grow(trunk, 0.026), 0.014), near_(-0.050, 0.040, 0.672))
def woven(t): q = inv(t.p); z, y = q[:, 2], q[:, 1]; draw(t, line(np.abs(z + 0.015) - 0.130, 0.0040), ACID, 1); draw(t, line(np.abs(z + 0.015) - 0.106, 0.012) , 0x7A6A3A); draw(t, line(y - 0.680, 0.004), 0x7A6A3A)
p.add(Part(world(blanket), "cloth", 0x2A342C, 230, "blanket", 0.0040, thin=0.008, paint=woven))
cantle = strand([(-0.078, 0.800, -0.095), (-0.046, 0.866, -0.120), (0, 0.886, -0.128), (0.046, 0.866, -0.120), (0.078, 0.800, -0.095)], [0.020] * 5, 0.012, out=[(0, 0.3, 1)] * 5, steps=16); horn = fuse(rod((0, 0.830, 0.070), (0, 0.892, 0.092), 0.017, 0.013), ball((0, 0.900, 0.096), (0.025, 0.010, 0.025)), k=0.008); pommel = strand([(-0.070, 0.790, 0.066), (0, 0.852, 0.076), (0.070, 0.790, 0.066)], 0.016, 0.018, out=[(0, 0, 1)] * 3, steps=10)
p.add(Part(world(fuse(seat, flap, cantle, pommel, horn, k=0.014)), "leather", LEATHER, 360, "saddle", 0.0036, thin=0.009, paint=lambda t: draw(t, line(inv(t.p)[:, 1] - 0.722, 0.004) , 0x8A6A34)))
p.add(Part(world(both(shell(grow(trunk, 0.014), 0.012), both(half((0, 0, 0.022), (0, 0, 1)), half((0, 0, -0.022), (0, 0, -1))))), "leather", 0x2A2018, 130, "girth", 0.0040, thin=0.008))
for k in (1, -1): p.add(Part(world(strand([(k * 0.130, 0.700, 0.005), (k * 0.162, 0.610, 0.020), (k * 0.172, 0.520, 0.026)], 0.013, 0.005, out=[(1, 0, 0)] * 3, steps=8)), "leather", 0x34261C, 40, f"leather{k}"), Part(world(move(fuse(strand([(-0.028, -0.034, 0), (-0.031, 0.000, 0), (0, 0.034, 0), (0.031, 0.000, 0), (0.028, -0.034, 0)], 0.0055, 0.011, steps=14), box((0, -0.036, 0), (0.066, 0.009, 0.036), 0.003), k=0.003), (k * 0.173, 0.488, 0.026), turn(0, 72, 0))), "metal", 0x6A624A, 90, f"stirrup{k}", 0.0030))
# bridle and reins
rein = lambda k: [H((k * 0.044, 0.006, 0.120)), H((k * 0.074, -0.020, 0.020)), np.array([k * 0.105, 0.930, 0.300]), np.array([k * 0.050, 0.885, 0.170]), np.array([0, 0.885, 0.092])]
p.add(Part(world(fuse(*[strand(rein(k), 0.0050, steps=26) for k in (1, -1)], skull_(both(shell(grow(upper, 0.007), 0.010), both(half((0, 0, 0.128), (0, 0, 1)), half((0, 0, 0.112), (0, 0, -1))))))), "leather", 0x2A2018, 170, "reins", 0.0030))
# armor: a plate on the snout, a collar on the chest, steel on the shins
ARMOR = 0x4A5444
def plated(t): e = t.open; draw(t, step(0.60, 0.68, noise(t.p * 55, 3)) * 0.35, 0x7A7A60)
mask_ = both(both(shell(grow(upper, 0.011), 0.010), half((0, 0.020, 0), (0, -1, 0.02))), free(lambda x, y, z: np.maximum(np.abs(x) - (0.030 - 0.10 * np.clip(z - 0.10, 0, 1)), np.maximum(z - 0.215, -0.012 - z)), v(-0.1, -0.1, -0.1), v(0.1, 0.2, 0.3))); horn_ = strand([(0, 0.046, 0.150), (0, 0.082, 0.180), (0, 0.128, 0.176)], [0.014, 0.010, 0.0015], [0.018, 0.012, 0.0015], out=[(0, 0, 1)] * 3, steps=8)
p.add(Part(world(skull_(mask_)), "metal", ARMOR, 110, "face-plate", 0.0028, thin=0.007, paint=plated, line=0.7), Part(world(skull_(horn_)), "bone", BONE, 40, "horn", 0.0028))
way_ = np.array([0, 0.55, 0.83]); spot_ = np.array([0, 0.745, 0.255]); cuff_ = lambda d0, d1: both(half(spot_ + way_ * d1, way_), half(spot_ + way_ * d0, -way_))
p.add(Part(world(both(shell(grow(trunk, 0.024), 0.016), cuff_(-0.045, 0.030))), "metal", ARMOR, 190, "collar", 0.0040, thin=0.010, paint=lambda t: (plated(t), draw(t, line((inv(t.p) - spot_) @ way_ + 0.006, 0.0045), ACID, 1))), Part(world(both(shell(grow(trunk, 0.018), 0.012), cuff_(0.055, 0.105))), "metal", ARMOR, 150, "collar2", 0.0040, thin=0.008, paint=plated))
p.add(Part(world(both(shell(grow(fuse(*legs), 0.015), 0.012), both(half((0, 0.405, 0), (0, 1, 0.55)), half((0, 0.285, 0), (0, -1, -0.3))))), "metal", ARMOR, 170, "greaves", 0.0038, thin=0.008, paint=plated))
HEIGHT = 1.42
