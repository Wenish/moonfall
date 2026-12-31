"""Vincent Voss, who runs the syndicate: silver at the temples, his debts written in light down one cheek, a black suit with armor under the lapels, a heavy coat hung over his shoulders, fingers of gold, and a chip that is worth more than you."""
from people import *
from scipy.ndimage import gaussian_filter1d

ROSE, GOLD, SUIT, COAT, SILK, DARK = 0xFF4FB0, 0xD8A048, 0x231F32, 0x46366C, 0x8A2460, 0x181622
fig = Figure("m", muscle=1.06, heavy=1.02, hips=(-0.016, -0.008, 0), hip=(8, 14), sway=-9, turn=-20, lean=-1, look=(3, 17, -6), shoulders=1.10, neck=0.72, hands=((0.240, 0.800, 0.250), (-0.215, 0.675, 0.150)), elbows=((1, -0.6, -0.3), (-1, 0, -0.6)), feet=((0.130, 0.080), (-0.115, -0.045)), toes=(26, -28), knees=((0.3, 0, 1), (-0.3, 0, 1)))
PERSON = p = Person(fig, rim="nocthra", side=1); SKIN, TURN = 0xCFA184, 0.06
def debts(t, q):
    x, y, z = q.T; f = z > -0.05; a = np.maximum.reduce([line(x + 0.262 - np.maximum(0.40 - y, 0) * 0.40, 0.0062) * (y > 0.13) * (y < 0.62), line(y - 0.395 - (x + 0.262) * 0.25, 0.0062) * (x < -0.185) * (x > -0.262), line(x + 0.185 - np.maximum(0.30 - y, 0) * 0.35, 0.0062) * (y > 0.10) * (y < 0.40), line(y - 0.62 - (x + 0.262) * -0.5, 0.0060) * (x > -0.262) * (x < -0.14), step(0.017, 0.013, np.abs(x + 0.140) + np.abs(y - 0.685))]); draw(t, a * f, ROSE, 1)
head = Head(fig, skin=SKIN, eyes=0xC8A0F0, brows=0x1E161E, lip=0x8E5450, wide=0.98, jaw=1.20, chin=1.42, cheek=1.22, nose=1.20, bridge=1.30, lips=0.70, eye=0.88, open=0.55, tilt=0.008, brow_shape=(0.5, 1.0), old=0.75, stubble=0.22, smile=0.35, glow_eyes=0.2, marks=debts); p.add(head.part(tris=860))
L = [([(x * 1.0, 0.86, -0.36), (x * 1.2, 0.60, -0.50), (x * 1.15, 0.30, -0.47), (x * 1.1, 0.12, -0.44)], [0.020, 0.080, 0.075, 0.008], [0.010, 0.034, 0.030, 0.008]) for x in (-0.24, -0.08, 0.08, 0.24)]
L += [([(0.02, 0.90, 0.34), (-0.08, 0.95, 0.43), (-0.165, 0.82, 0.42), (-0.165, 0.67, 0.385)], [0.012, 0.026, 0.022, 0.004], [0.010, 0.022, 0.018, 0.005])]
def temples(t): q = head.inside(t.p); lum = t.color.max(1, keepdims=True); draw_ = step(0.60, 0.48, q[:, 1] - 0.18 * q[:, 2]) * (np.abs(q[:, 0]) > 0.20) * 0.7; t.color[:] = mix(t.color, np.clip(rgb(0x9A94AC) * (0.35 + lum * 2.0), 0, 1), draw_)
p.add(short(head, 0x2A2230, top=0.085, front=0.040, side=0.018, back=0.055, flow="back", wild=0.10, many=15, groove=0.020, nape=0.20, line=0.045, tris=560, locks=L, paint=temples))
# silk, open to the ribs, and what stops bullets under it
p.add(Part(fuse(fig.throat, both(fig.trunk, half(fig.at_chest(v(0, 0.84, 0)), fig.chest @ v(0, -1, 0))), k=0.014), "skin", SKIN, 240, "torso", paint=fig.form, fine=1.3))
p.add(top(fig, SILK, "silk", low=0.725, high=1.020, loose=0.008, tris=260, crease=0.005, cutter=[move(plate(outline([(-0.046, 1.10), (0.046, 1.10), (0.0, 0.862)]), 0.3), fig.at_chest(v(0, 0, 0.16)), fig.chest)]), collar(fig, SILK, "silk", high=0.046, flare=0.036, gap=42, y=0.980, thick=0.008, tris=110))
def cloth_(t): draw(t, line((fig.chest_of(t.p)[:, 0] / 0.017) % 1 - 0.5, 0.030) * (np.abs(fig.chest_of(t.p)[:, 0]) < 0.10), 0x3E3650)
p.add(jacket(fig, SUIT, "silk", low=0.665, high=0.985, open=0.026, spread=3.0, sleeves=(0.84, 0.88), loose=0.015, thick=0.010, collar=0, tris=560, crease=0.003, cuff=0.005, paint=lambda t: (cloth_(t), draw(t, line(fig.chest_of(t.p)[:, 1] - 0.672, 0.0030), 0x6A5C88))))
J = grow(fig.trunk, 0.024)
for k in (1, -1): p.add(plating(fig, [(k * 0.050, 0.972), (k * 0.096, 0.945), (k * 0.088, 0.880), (k * 0.056, 0.862), (k * 0.014, 0.775), (k * 0.012, 0.790), (k * 0.036, 0.880)], 0x6A3A66, mirrored=False, on=J, loose=0.002, thick=0.009, tris=90, name=f"lapel{k}", trim=GOLD, glow=0))
p.add(plating(fig, [(0, 0.848), (0.022, 0.860), (0.030, 0.800), (0.012, 0.764), (0, 0.760)], 0x4A4462, on=grow(fig.trunk, 0.010), loose=0.004, thick=0.010, ridge=0.006, tris=70, name="plate", paint=lambda t: draw(t, line(np.abs(fig.chest_of(t.p)[:, 0]) * 0.8 + fig.chest_of(t.p)[:, 1] - 0.822, 0.0022), ROSE, 1)))
p.add(Part(buckle(fig, box((0, 0, 0), (0.011, 0.011, 0.008), 0.003), 0.758, 0.0, out=0.026, chest=True, on=grow(fig.trunk, 0.008)), "gold", GOLD, 30, "button", 0.0028))
p.add(skirts(fig, SUIT, "silk", top_=0.722, length=0.125, spread=0.045, back=0.05, gap=16, wave=0.004, thick=0.008, tris=200, name="hem", on=grow(fig.body, 0.014), start=0.010, sway=0, rows=4), belt(fig, 0x4A2040, y=0.728, wide=0.013, tris=110, on=grow(fig.trunk, 0.020)), Part(buckle(fig, box((0, 0, 0), (0.030, 0.024, 0.009), 0.002), 0.728, on=grow(fig.trunk, 0.034)), "gold", GOLD, 30, "clasp", 0.0028))
p.add(trousers(fig, 0x2C2842, "silk", loose=0.008, top=0.735, to=0.93, tris=420, crease=0.0035, paint=lambda t: draw(t, np.maximum(line(fig.limb_of("leg", 0, t.p)[1] - 88, 1.6), line(fig.limb_of("leg", 1, t.p)[1] - 88, 1.6)), 0x4C4460)))
for i in (0, 1): p.add(combat(fig, i, 0x201C28, t=0.90, chunky=0.85, laces=0x201C28, tris=330, paint=lambda t: draw(t, step(0.045, 0.030, t.p[:, 1]) * (t.n[:, 2] > 0.3), GOLD)))
# the coat hangs from his shoulders, its sleeves empty
def drape(body, hem, a0, a1, top_, neck=0.075, off=0.026, count=29, rows=11, flare=0.05, wave=0.012, thick=0.009):
    """A cloth that lies over the shoulders and hangs from where they reach furthest, from the angle a0 to a1 (0 is in front, 90 his left)."""
    angles = np.radians(np.linspace(a0, a1, count)); mid = fig.at_chest(v(0, 0.985, -0.010)); ys = np.linspace(0, 1, 90); R, Y = [], []
    for a in angles:
        y0 = mid[1] + top_(math.degrees(a)); y = y0 + (hem(math.degrees(a)) - y0) * ys; r = np.linspace(0, 0.40, 130); P = (mid * v(1, 0, 1) + v(math.sin(a), 0, math.cos(a)) * r[None, :, None] + np.array([0, 1, 0]) * y[:, None, None]).reshape(-1, 3).astype(np.float32); on = (body(P) < off).reshape(90, 130); far = np.maximum(np.where(on.any(1), r[129 - on[:, ::-1].argmax(1)], 0), neck)
        for n in range(1, 90): far[n] = max(far[n], far[n - 1] - 0.0009)
        R.append(far); Y.append(y)
    R = gaussian_filter1d(gaussian_filter1d(np.array(R), 1.0, axis=0, mode="nearest"), 1.4, axis=1, mode="nearest"); grid = np.zeros((rows, count, 3))
    for j, a in enumerate(angles):
        y = Y[j]; r = R[j] + flare * ys ** 1.5 * (0.6 + 0.8 * max(0, -math.cos(a))) + wave * math.sin(j * 1.9) * ys ** 0.8; long = np.concatenate([[0], np.cumsum(np.hypot(np.diff(r), np.diff(y)))]); at = np.linspace(0, long[-1], rows); rr, yy = np.interp(at, long, r), np.interp(at, long, y); grid[:, j] = np.stack([mid[0] + math.sin(a) * rr, yy, mid[2] + math.cos(a) * rr], 1)
    return sheet(grid, thick)
pads = [box(fig.shoulder[i] + v(0.010 * (1 - 2 * i), 0.004, -0.004), (0.105, 0.060, 0.100), 0.020) for i in (0, 1)]; frame_ = fuse(fig.trunk, *pads, *[both(fig.arm[i], fig.slice("arm", i, -0.35, 0.30)) for i in (0, 1)], k=0.035)
cloth = drape(frame_, lambda d: 0.250 - 0.115 * smooth(110, 200, d) + 0.05 * smooth(210, 300, d), 66, 294, lambda d: 0.020 - 0.030 * smooth(95, 66, d) - 0.030 * smooth(265, 294, d), off=0.026, flare=0.085, wave=0.018)
def lining(t):
    a, b = cloth.uv(t.p).T; inside = ((t.p - fig.at_chest(v(0, 0.8, 0))) * t.n * v(1, 0, 1)).sum(1) < 0; e = np.minimum(b, 1 - b); draw(t, inside * 1.0, 0x6E1E54); draw(t, line((b * 26) % 1 - 0.5, 0.05) * inside, 0x4E143C); draw(t, step(0.009, 0.005, e), ROSE, 1); draw(t, line(a - 0.955, 0.0045) * (1 - inside), 0x7A66A0)
p.add(Part(cloth, "leather", COAT, 620, "coat", 0.0044, thin=0.0060, paint=lining, sway=lambda x, y, z: 0.26 * np.clip((0.80 - y) / 0.6, 0, 1) ** 1.6, phase=0.6), collar(fig, COAT, high=0.060, flare=0.052, gap=62, y=0.996, wide=1.14, thick=0.014, tris=150, trim=GOLD, glow=0))
# its sleeves hang empty, and steel lies on its shoulders, more of it on the left
mid = fig.at_chest(v(0, 0.9, 0)); far_ = lambda d, y: max([r for r in np.linspace(0.10, 0.34, 80) if cloth(np.array([[mid[0] + math.sin(d) * r, y, mid[2] + math.cos(d) * r]], np.float32))[0] < 0.004] or [0.17])
for i, d in ((0, 82), (1, 278)):
    d = math.radians(d); a = [v(mid[0] + math.sin(d) * (far_(d, y) + 0.012), y, mid[2] + math.cos(d) * (far_(d, y) + 0.012)) for y in (1.00, 0.88, 0.74, 0.60, 0.46)]
    p.add(Part(rough(strand(a, [0.034, 0.040, 0.040, 0.042, 0.046], [0.012, 0.018, 0.018, 0.019, 0.022], out=v(math.sin(d), 0, math.cos(d)), steps=24, tip=0.15), folds(0.004, 22, 4), 0.004), "leather", COAT, 150, f"empty{i}", 0.0040, paint=lambda t: draw(t, line(t.p[:, 1] - 0.505, 0.0045), GOLD), sway=lambda x, y, z: 0.20 * np.clip((0.90 - y) / 0.6, 0, 1) ** 1.6, phase=0.6))
p.add(pauldron(fig, 0, 0x4C4468, 1.06, layers=3, up=1.05, trim=GOLD, glow=0, out=0.020, drop=0.20), pauldron(fig, 1, 0x4C4468, 0.98, layers=1, up=1.0, trim=GOLD, glow=0, out=0.020, drop=0.20))
# a pistol in one hand
p.add(hold(fig, 1, gun("heavy", metal=0x302C3A, body=0x24202E, dark=0x4A2030, core=ROSE, size=1.22, trim=GOLD), (-0.10, -0.62, 0.78), (0, 1, 0.8), glove=DARK, size=1.08)[0])
# the other is gold and steel, and plays with a chip of light
f0 = unit(v(0.25, 0.12, 1.0)); left, g = fig.hand(0, f0, (-0.10, 1, -0.05), "open", 1.14)
def joints(t): d = (t.p - fig.wrist[0]) @ f0; draw(t, np.maximum.reduce([line(d - h, 0.0026) for h in (0.020, 0.046, 0.062, 0.076)]), 0x2A1820); draw(t, line(d - 0.052, 0.0022) * (t.n[:, 1] < 0.2), ROSE, 1)
p.add(Part(left, "gold", GOLD, 250, "hand0", 0.0026, fine=1.6, line=0.7, paint=joints), Part(both(grow(fig.arm[0], 0.008), fig.slice("arm", 0, 0.84, 0.99)), "metal", 0x4A4458, 70, "wrist", 0.0030, paint=lambda t: draw(t, line(fig.limb_of("arm", 0, t.p)[0] - 0.93, 0.010), GOLD)))
def chip(n, at, r, m, color, mode, phase, sway):
    flat = lathe([(0, -r * 0.13), (r * 0.94, -r * 0.13), (r, -r * 0.07), (r, r * 0.07), (r * 0.94, r * 0.13), (0, r * 0.13)], 0.001)
    def paint(t):
        x, y, z = ((t.p - at) @ m).T / r; s = np.hypot(x, z); a = np.arctan2(x, z) * 8 / (2 * np.pi) % 1; draw(t, np.ones(len(x)), rgb(color) * 0.32, 0.3); draw(t, np.maximum((s > 0.80) * (np.abs(a - 0.5) < 0.24), line(s - 0.66, 0.045)), color, 1); draw(t, step(0.40, 0.34, np.abs(x) * 1.3 + np.abs(z) * 0.8), 0xFFE6F6, 1)
    return Part(move(flat, at, m), "holo", color, 90 if r > 0.03 else 44, f"chip{n}", 0.0026, glow=0.9, line=0.5, fine=1.8, mode=mode, phase=phase, sway=lambda x, y, z: np.full(len(x), sway, np.float32), paint=paint)
c = g.at + v(0.006, 0.105, 0.012); tilt = frame((0.25, 0.35, 0.90), (0, 1, 0)); p.add(chip(0, c, 0.052, tilt, ROSE, 1, 0.2, 0.20))
p.add(Part(move(ring((0, 0, 0), 0.080, 0.0030), c, frame((0.30, 0.94, 0.25), (0, 0, 1))), "neon", ROSE, 80, "orbit", 0.0030, glow=1, line=0.4, mode=1, phase=0.2, sway=lambda x, y, z: np.full(len(x), 0.20, np.float32)))
for n, a in enumerate((20, 140, 260)): q = c + frame((0.30, 0.94, 0.25), (0, 0, 1)) @ v(0.080 * math.sin(math.radians(a)), 0, 0.080 * math.cos(math.radians(a))); p.add(chip(1 + n, q, 0.017, frame((0.3, 0.8, 0.6), (0, 0, 1)), GOLD, 1, 0.2, 0.20))
