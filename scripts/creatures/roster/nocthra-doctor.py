"""Dr. Mofu: the sovereign of the Dark Moon. Under plates of obsidian he is still a Mofu, and his fur comes out at every seam. He holds a black moon as if it were his already."""
from kit.anatomy import *

DUSK = [(0, 0x1A1034), (0.35, 0x38246C), (0.75, 0x6C48B0), (1, 0xD0A0EC)]
OBSIDIAN, SILVER = [(0, 0x17122C), (0.5, 0x2E2852), (1, 0x62568F)], [(0, 0x8884AE), (0.5, 0xC4C2E4), (1, 0xFAF6FF)]
TRIMMED = [(0, 0x17122C), (0.5, 0x2E2852), (0.80, 0x544A84), (0.84, 0xD8D4F2), (1, 0xF4F0FF)]
MASK = [(0, 0x7A6AA4), (0.30, 0xAEA0CC), (0.62, 0xCDC0E2), (1, 0xEEE4F8)]
PLUM, LINING = [(0, 0x2E0E36), (0.45, 0x662258), (0.85, 0x963674), (1, 0xC868A0)], [(0, 0x1E0C2E), (0.6, 0x4A1A56), (1, 0x7A3076)]
VOID = [(0, 0x6A1EE0), (0.5, 0xA24CFF), (1, 0xE8C0FF)]
PLATE, CLOTH, HAIR = dict(mat="metal", rough=0.02, finish=dict(metal=0.35, gloss=0.55, lit=0xCDBCF4, shade=0x1C1040)), dict(mat="painted", rough=0.05), dict(mat="hide", rough=0.05)

def lock(p, way, long, wide, face, color=DUSK, curl=(0, 0, 0)):
    """One big lock of fur, cut like a wedge: fat in the middle, and its tip bends towards `curl`."""
    p, w, f = vec(p), unit(vec(way)), unit(vec(face)); b, k = p + w * long * 0.36 + f * 0.016, p + w * long * 0.74 + f * 0.010 + vec(curl) * long * 0.10
    return block([(*p, wide * 0.72, wide * 0.42), (*b, wide, wide * 0.48), (*k, wide * 0.72, wide * 0.34), (*(k + unit(w + vec(curl)) * long * 0.34), 0.007)], color, up=f, sides=5, cap=(0, 0), turn=0.75)

def around(at, r, ways, long, wide, out, down, seed, color=DUSK, lift=0.5):
    """A ring of locks that spill out of a seam."""
    g = np.random.default_rng(seed); x, y, z = at; rx, rz = r
    return [lock((x + np.sin(a) * rx, y, z + np.cos(a) * rz), (np.sin(a) * out, -down, np.cos(a) * out), long * g.uniform(0.86, 1.16), wide * g.uniform(0.9, 1.1), (np.sin(a), 0.5, np.cos(a)), color, (0, lift, 0)) for a in ways]

def cloak(ways, top, mid, hem, wide, color, seed, thick=0.022, lean=(0.0, 0.0)):
    """Broad falls of heavy cloth from the shoulders to the floor, torn where they end. `top`, `mid` and `hem` are (radius across, radius deep, height)."""
    g = np.random.default_rng(seed); made = []
    for i, a in enumerate(ways):
        s, k, l = np.sin(a), np.cos(a), g.uniform(-0.02, 0.05) + 0.035 * (i % 2); p = lambda q, d=0.0: vec([s * q[0] + d * lean[0], q[2], k * q[1] + d * lean[1]])
        made.append(plate([p(top), p(mid, 0.4), p((hem[0], hem[1], hem[2] + l), 1.0)], wide * g.uniform(0.94, 1.08), thick, color, face=(s, 0.25, k), outline=[(0, 0.52), (0.35, 0.86), (0.72, 1.02), (0.86, 0.94), (1, 0.16 + 0.34 * (i % 3 == 0))], cup=-0.16, lean=g.uniform(-0.3, 0.3)))
    return made

def build(c):
    c.slant = 0.5
    # legs and boots: he stands still, and it's the floor that should move
    for s in (-1, 1):
        c.add(f"leg {s}", block([(s * 0.095, 0.470, 0.000, 0.098), (s * 0.120, 0.290, 0.030, 0.082), (s * 0.130, 0.090, 0.010, 0.070)], OBSIDIAN, up=(0, 0, 1), sides=6), **PLATE)
        c.add(f"greave {s}", plate([(s * 0.122, 0.330, 0.085), (s * 0.130, 0.200, 0.110), (s * 0.134, 0.075, 0.100)], 0.072, 0.040, [(0, 0xD8D4F2), (0.14, 0xD8D4F2), (0.20, 0x6A5EA0), (1, 0x2C2450)], face=(s * 0.15, 0.1, 1), outline=[(0, 0.35), (0.2, 1), (1, 0.8)], cup=-0.3), **PLATE)
        c.add(f"boot {s}", block([(s * 0.130, 0.060, -0.050, 0.074, 0.060), (s * 0.140, 0.058, 0.110, 0.086, 0.058), (s * 0.146, 0.034, 0.215, 0.050, 0.032)], OBSIDIAN, sides=6, cap=(0.2, 0.2)), **PLATE)
        c.add(f"shaggy {s}", around((s * 0.130, 0.165, 0.010), (0.062, 0.062), (-1.15, 0.0, 1.15), 0.125, 0.062, 0.55, 1.0, 20 + s, lift=0.2), **HAIR)
    # the cuirass, and plates that hang from it over a seam full of fur
    c.add("chest", block([(0, 0.480, 0.000, 0.160, 0.130), (0, 0.600, 0.010, 0.178, 0.150), (0, 0.745, 0.015, 0.258, 0.190), (0, 0.860, -0.005, 0.180, 0.140)], OBSIDIAN, up=(0, 0, 1), sides=9, cap=(0, 0.2)), **PLATE)
    c.add("breast", plate([(0, 0.865, 0.150), (0, 0.745, 0.232), (0, 0.585, 0.190)], 0.196, 0.040, [(0, 0x62568F), (0.45, 0x3A3264), (0.80, 0x241E44), (0.84, 0xD8D4F2), (1, 0xF4F0FF)], face=(0, 0.1, 1), outline=[(0, 0.80), (0.38, 1), (0.82, 0.60), (1, 0.30)], cup=-0.35), **PLATE)
    c.add("seam", around((0, 0.560, 0.005), (0.150, 0.125), (-1.35, -0.72, 0.72, 1.35), 0.160, 0.090, 0.60, 1.0, 5, lift=0.35), **HAIR)
    c.add("tassets", [lames((np.sin(a) * 0.170, 0.500, np.cos(a) * 0.150), (np.sin(a) * 0.275, low, np.cos(a) * 0.245), w, 0x2E2856, trim=0xD8D4F2, rows=n, face=(np.sin(a), 0.3, np.cos(a)), thick=0.026, grow=0.10) for a, low, w, n in ((-1.55, 0.270, 0.095, 2), (-0.80, 0.250, 0.092, 2), (0.80, 0.250, 0.092, 2), (1.55, 0.270, 0.095, 2), (0.0, 0.180, 0.084, 3))], **PLATE)
    # the mantle: heavy, torn, and far too large for any door
    M = dict(follow=((0, 0.80, -0.05), 1.1, 0.075)); T = (0.255, 0.200, 0.850)
    c.add("lining", cloak(np.linspace(1.10, TAU - 1.10, 6), (0.225, 0.170, 0.840), (0.330, 0.300, 0.420), (0.480, 0.430, 0.020), 0.185, LINING, 3, lean=(-0.03, -0.09)), **CLOTH, **M)
    c.add("mantle", cloak(np.linspace(0.98, TAU - 0.98, 9), T, (0.415, 0.360, 0.450), (0.610, 0.540, 0.022), 0.176, PLUM, 8, thick=0.030, lean=(-0.03, -0.09)), **CLOTH, **M)
    # a collar like the walls of an observatory that has opened
    for k, (name, r, color, thick) in enumerate((("walls", 0.0, TRIMMED, 0.030), ("inside", -0.026, [(0, 0x34103A), (0.6, 0x7A2A6C), (1, 0xB04A94)], 0.014))):
        made = []
        for i, a in enumerate(np.linspace(1.02, TAU - 1.02, 7)):
            back = (1 - np.cos(a)) / 2; h = 0.200 + 0.300 * back ** 1.4; n = vec([np.sin(a), 0, np.cos(a)]); p = lambda q, y: n * (q + r) * (1.0, 1, 0.92) + (0, y, -0.02)
            made.append(plate([p(0.210, 0.855), p(0.315, 0.855 + h * 0.52), p(0.385, 0.855 + h * (1 - 0.08 * k))], 0.140 * (1 - 0.08 * k), thick, color, face=n, outline=[(0, 0.72), (0.5, 0.92), (0.84, 1.06), (1, 0.62)], cup=-0.2))
        c.add(name, made, **(PLATE if k == 0 else CLOTH))
    # shoulders: two domes with a rib of silver, and plates under them
    for s in (-1, 1):
        at, up = vec([s * 0.300, 0.800, 0.010]), unit(vec([s * 0.62, 1, 0.10]))
        c.add(f"dome {s}", turned([(0.168, -0.020), (0.176, 0.030), (0.150, 0.092), (0.092, 0.136), (0.030, 0.152)], at, up, OBSIDIAN, sides=9), **PLATE)
        c.add(f"rim {s}", turned([(0.170, -0.034), (0.194, -0.024), (0.194, 0.006), (0.172, 0.014)], at, up, SILVER, sides=9), **PLATE)
        side = unit(np.cross(up, [0, 0, 1])); rib = [at + side * np.cos(t) * 0.178 + up * (0.004 + np.sin(t) * 0.152) for t in np.linspace(0.05, np.pi - 0.05, 6)]
        c.add(f"rib {s}", block([(*p, 0.022, 0.014) for p in rib], SILVER, up=tuple(up), sides=4, cap=(0, 0)), **PLATE)
        c.add(f"lame {s}", lames(at + (s * 0.100, -0.030, 0.0), at + (s * 0.185, -0.215, 0.010), 0.128, 0x2E2856, trim=0xD8D4F2, rows=2, face=(s, 0.45, 0.15), thick=0.026, grow=-0.10), **PLATE)
    # fur at his throat, and under it the clasp: a crescent, thin as a blade
    c.add("ruff", around((0, 0.915, 0.030), (0.150, 0.130), (-1.20, -0.72, -0.24, 0.24, 0.72, 1.20), 0.160, 0.088, 1.0, 0.60, 9, [(0, 0x38246C), (0.5, 0x7A56BC), (1, 0xE8C4F4)], lift=0.1), follow=((0, 0.90, 0), 0.4, 0.04), **HAIR)
    t = np.linspace(-1.25, 1.25, 8); c.add("clasp", block([(np.sin(a) * 0.205, 0.875 - np.cos(a) * 0.135, 0.190 + 0.085 * np.cos(a), w, w * 0.6) for a, w in zip(t, (0.005, 0.018, 0.029, 0.036, 0.036, 0.029, 0.018, 0.005))], SILVER, up=(0, 0, 1), sides=5, cap=(0, 0)), glow=0.06, **PLATE)
    head(c); arms(c)

def head(c):
    """He carries it high: whoever looks down on him from above still looks him in the face."""
    N = dict(follow=((0, 0.90, 0), 0.6, 0.02)); h = vec([0, 1.060, 0.050]); back = lambda *parts: [m.turn(x=-0.16, about=h - (0, 0.15, 0)) for m in parts]
    c.add("skull", back(stone([(0.110, -0.190), (0.180, -0.08), (0.186, 0.040), (0.100, 0.165)], tuple(h + (0, 0.010, -0.108)), color=[(0, 0x1A1034), (1, 0x4A3088)], cuts=18, seed=4)), mat="hide", rough=0, **N)
    # fur that lies back from the mask, thick at his cheeks, and two tufts that stand up like horns
    g = np.random.default_rng(12); mane = []
    for s in (-1, 1):
        for a, r, long, wide, rear, lift in ((0.42, 0.150, 0.230, 0.088, 1.5, 0.35), (1.18, 0.170, 0.215, 0.090, 0.75, 0.45), (1.72, 0.168, 0.235, 0.096, 0.45, 0.30), (2.30, 0.150, 0.200, 0.084, 0.45, 0.15), (1.45, 0.150, 0.250, 0.096, 1.9, 0.50)):
            d = vec([s * np.sin(a), np.cos(a), 0]); mane.append(lock(h + d * (r, r * 1.10, 0) + (0, 0, 0.020 - 0.050 * rear), d + (0, 0.10, -rear), long * g.uniform(0.92, 1.10), wide, d + (0, 0, 0.55), DUSK, (0, lift, 0)))
    mane.append(lock(h + (0, 0.185, -0.020), (0, 0.55, -1), 0.240, 0.092, (0, 1, 0.5), DUSK, (0, 0.5, 0)))
    c.add("mane", back(*mane), follow=(tuple(h), 0.5, 0.05), **HAIR)
    for s in (-1, 1): c.add(f"ear {s}", back(block([(s * 0.110, h[1] + 0.110, h[2] - 0.060, 0.080, 0.056), (s * 0.205, h[1] + 0.205, h[2] - 0.065, 0.090, 0.054), (s * 0.300, h[1] + 0.290, h[2] - 0.090, 0.058, 0.036), (s * 0.325, h[1] + 0.395, h[2] - 0.120, 0.006)], DUSK, up=(0, 0, 1), sides=5, cap=(0, 0), turn=0.75)), follow=(tuple(h + (s * 0.1, 0.15, -0.05)), 0.35, 0.06), phase=0.2 * (s > 0), **HAIR)
    # the mask: two planes that meet in a ridge, tapered to the chin. No mouth, no eyes, only a crescent of light
    ys, ws, gs = (-0.205, -0.125, -0.020, 0.085, 0.175, 0.222), (0.048, 0.118, 0.166, 0.178, 0.142, 0.070), (0.040, 0.006, 0.000, 0.012, 0.050, 0.092)
    z = lambda x, y: 0.140 - 0.40 * abs(x) - np.interp(y, ys, gs); v, f = [], []
    for y, w in zip(ys, ws): v += [(x, y, z(x, y) - (0.045 if abs(k) == 2 else 0)) for k, x in ((-2, -w), (-1, -w * 0.72), (0, 0), (1, w * 0.72), (2, w))]
    for i in range(5):
        for j in range(4): a = i * 5 + j; f += [(a, a + 1, a + 6), (a, a + 6, a + 5)]
    loop = [0, 1, 2, 3, 4, 9, 14, 19, 24, 29, 28, 27, 26, 25, 20, 15, 10, 5]; n = len(v); v += [(v[q][0] * 0.94, v[q][1] * 0.96, -0.020) for q in loop] + [(0, 0, -0.030)]; k = len(loop)
    for i in range(k): a, b, p, q = loop[i], loop[(i + 1) % k], n + i, n + (i + 1) % k; f += [(b, a, p), (b, p, q), (q, p, n + k)]
    v = vec(v); c.add("mask", back(Mesh(v + h, f, MASK, (v[:, 1] + 0.205) / 0.43)), mat="ceramic", rough=0, finish=dict(lit=0xFFF0FF, shade=0x4A2A7A, gloss=0.5), **N)
    u = np.linspace(-1, 1, 9); rise = lambda x: 0.050 + 0.094 * abs(x) ** 1.3
    bow = lambda k, fat, out, color: block([(*(h + (x * 0.136 * k, rise(x), z(x * 0.136 * k, rise(x)) + out)), max(0.004, fat * (1 - x * x) ** 0.65), 0.012) for x in u], color, up=(0, 0, 1), sides=5, cap=(0, 0))
    c.add("slit", back(bow(1.14, 0.046, 0.000, 0x1A0C30)), mat="ceramic", rough=0, finish=dict(gloss=0, edge=0), **N)
    c.add("gaze", back(bow(1.0, 0.030, 0.010, [(0, 0x8A30F0), (0.3, 0xB85CFF), (0.5, 0xE8A8FF), (0.7, 0xB85CFF), (1, 0x8A30F0)])), mat="glow", glow=0.85, rough=0, **N)
    c.add("keel", back(block([(*(h + (0, y, z(0, y) + 0.002)), w, 0.008) for y, w in ((0.050, 0.018), (-0.050, 0.007), (-0.190, 0.004))], 0x3A2058, up=(0, 0, 1), sides=4, cap=(0, 0))), mat="ceramic", rough=0, finish=dict(gloss=0, edge=0), **N)
    # somebody hit him once
    c.add("crack", back(*[block([(*(h + (x, y, z(x, y) + 0.001)), w) for x, y, w in way], 0x3A2058, up=(0, 0, 1), sides=4, cap=(0, 0)) for way in (((0.078, 0.214, 0.003), (0.058, 0.176, 0.006), (0.080, 0.146, 0.005), (0.064, 0.108, 0.005)), ((0.058, 0.040, 0.005), (0.082, -0.005, 0.006), (0.060, -0.045, 0.004), (0.068, -0.085, 0.002)), ((0.082, -0.005, 0.005), (0.122, -0.020, 0.002)))]), mat="ceramic", rough=0, finish=dict(gloss=0, edge=0), **N)

def arms(c):
    # one hand holds the black moon, the other waits
    for s, e, w in ((1, (0.475, 0.590, 0.110), (0.440, 0.690, 0.300)), (-1, (-0.480, 0.560, 0.040), (-0.480, 0.390, 0.190))):
        S, e, w = vec([s * 0.320, 0.780, 0.010]), vec(e), vec(w); d = unit(w - e); f = dict(follow=(tuple(S), 0.9, 0.025))
        c.add(f"arm {s}", block([(*S, 0.090), (*((S + e) / 2), 0.080), (*e, 0.078)], DUSK[:3], up=(0, 0, 1), sides=6), **HAIR, **f)
        side = unit(np.cross(d, [0, 0.3, 1])); up = np.cross(side, d)
        c.add(f"cuff fur {s}", [lock(e + d * 0.030 + (side * np.cos(a) + up * np.sin(a)) * 0.058, (side * np.cos(a) + up * np.sin(a)) * 0.9 - d, 0.140, 0.072, side * np.cos(a) + up * np.sin(a)) for a in np.arange(5) * TAU / 5], **HAIR, **f)
        L = np.linalg.norm(w - e); c.add(f"gauntlet {s}", turned([(0.108, L * 0.12), (0.100, L * 0.30), (0.070, L * 0.86), (0.060, L * 0.90)], e, d, OBSIDIAN, sides=7), turned([(0.098, L * 0.06), (0.120, L * 0.10), (0.114, L * 0.24), (0.096, L * 0.28)], e, d, SILVER, sides=7), **PLATE, **f)
        c.add(f"vein {s}", turned([(0.050, L * 0.84), (0.061, L * 0.90), (0.061, L * 1.02), (0.050, L * 1.06)], e, d, VOID[:2], sides=7), mat="glow", glow=0.42, rough=0, **f)
        if s > 0:
            O, R = w + (0, 0.185, 0.055), 0.108
            c.add("palm 1", rock(w + d * 0.045 + (0, 0.015, 0.010), (0.140, 0.085, 0.140), OBSIDIAN, seed=6, n=12), **{**PLATE, "rough": 0}, **f)
            ways = [vec([np.sin(a), 0, np.cos(a)]) for a in (-1.15, -0.35, 0.45, 1.25, 3.0)]
            c.add("fingers 1", [block([(*(O + n * 0.040 + (0, -R - 0.030, 0)), 0.024), (*(O + n * R * 1.00 + (0, -R * 0.66, 0)), 0.026), (*(O + n * R * 1.22 + (0, R * 0.10, 0)), 0.021), (*(O + n * R * 0.98 + (0, R * 0.68, 0)), 0.005)], OBSIDIAN[:2] + [(1, 0xF4F0FF)], up=(n[2], 0, -n[0]), sides=5) for n in ways], **PLATE, **f)
            c.add("moon", stone([(R * 0.30, -R * 0.94), (R * 0.80, -R * 0.60), (R, 0), (R * 0.80, R * 0.60), (R * 0.30, R * 0.94)], tuple(O), color=[(0, 0x120A24), (1, 0x34205C)], cuts=20, seed=2), mat="ceramic", rough=0, **f)
            q = unit(vec([-0.25, 0.75, 0.65])); x = unit(np.cross([0, 1, 0], q)); y = np.cross(q, x); t = np.linspace(-0.55, np.pi * 0.95, 8)
            c.add("dawn", block([(*(O + (x * np.cos(a) + y * np.sin(a)) * R * 0.80 + q * R * 0.62), k, 0.014) for a, k in zip(t, (0.004, 0.016, 0.026, 0.032, 0.032, 0.026, 0.016, 0.004))], VOID, up=tuple(q), sides=5, cap=(0, 0)), mat="glow", glow=0.8, rough=0, **f)
        else:
            n = unit(vec([-0.55, 0.25, 0.9])); r = unit(np.cross(d, n)); p = w + d * 0.060
            c.add("palm -1", rock(p, (0.125, 0.130, 0.110), OBSIDIAN, seed=6, n=12), **{**PLATE, "rough": 0}, **f)
            c.add("fingers -1", [block([(*(p + r * k * 0.032 + d * 0.035), 0.023), (*(p + r * k * 0.050 + d * 0.105 + n * 0.028), 0.024), (*(p + r * k * 0.056 + d * 0.165 + n * 0.010), 0.018), (*(p + r * k * 0.052 + d * 0.205 - n * 0.035), 0.004)], OBSIDIAN[:2] + [(1, 0xF4F0FF)], up=tuple(n), sides=5) for k in (-1.5, -0.5, 0.5, 1.5)], block([(*(p + r * 0.045 - n * 0.01), 0.024), (*(p + r * 0.100 + d * 0.050 + n * 0.030), 0.022), (*(p + r * 0.105 + d * 0.120 + n * 0.020), 0.004)], OBSIDIAN[:2] + [(1, 0xF4F0FF)], up=tuple(n), sides=5), **PLATE, **f)
