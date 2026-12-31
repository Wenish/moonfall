"""Frontier Gunner, a mercenary: a braid over her shoulder, a plain hat, a tactical vest, one compact plasma revolver held up beside her face."""
from people import *

NEON, HOT, GOLD = 0xFF3A3A, 0xFF9A4A, 0xE0A050
fig = Figure("f", **{**POSES["hip"], "hands": ((0.215, 0.705, 0.000), (-0.215, 0.975, 0.190)), "elbows": ((1, 0.05, -1), (-0.9, -1, 0.1)), "look": (-9, -10, -4), "heel": 0.02})
PERSON = p = Person(fig); head = Head(fig, skin=0xC98A66, eyes=0xE8A040, brows=0x1C1016, lip=0xA83C40, shadow=0x7A3040, wide=0.98, jaw=0.98, cheek=1.12, smile=0.35, brow_shape=(0.1, 0.5)); p.add(head.part(tris=800))
p.add(pulled(head, 0x4E2A30, locks=braid([(0.20, 0.42, -0.40), (0.40, 0.20, -0.16), (0.42, -0.06, 0.16), (0.36, -0.42, 0.34), (0.32, -0.80, 0.36)], wide=0.095) + fringe("left", 0.60), tips=0x8A3038, tris=780, sway=lambda x, y, z: 0.25 * smooth(1.00, 0.80, y)))
p.add(hat(head, 0x94543C, brim=0.50, crown=0.34, tilt=(-18, 0, 6), curl=0.16, at=0.82, band=0x2A1620, rim=NEON, tris=330))
p.add(bare(fig, head, arms=(1.0, 1.0), tris=420))
p.add(top(fig, 0xB82C38, "suit", low=0.79, high=0.965, loose=0.006, tris=240, paint=lambda t: draw(t, line(fig.chest_of(t.p)[:, 1] - 0.797, 0.005), HOT, 1)))
def pockets(t): q = fig.chest_of(t.p); x, y = np.abs(q[:, 0]), q[:, 1]; draw(t, np.maximum(line(y - 0.905, 0.003), line(y - 0.855, 0.003)) * (q[:, 2] > 0) * (x > 0.045), 0x1E1218); piping(fig, NEON, 0.044, 0.808)(t)
p.add(jacket(fig, 0x6E4446, "leather", low=0.800, high=0.980, open=0.044, spread=1.25, sleeves=(0, 0), loose=0.013, thick=0.010, collar=0.018, tris=340, paint=pockets))
p.add(trousers(fig, 0x8A6248, "cloth", loose=0.008, top=0.750, tris=480, crease=0.003, paint=stripe(fig, NEON)))
p.add(belt(fig, 0x8A4A2E, y=0.728, wide=0.014, tris=130), belt(fig, 0x7A3E2A, y=0.692, wide=0.012, tilt=(-0.030, 0.010), over=0.015, name="gunbelt", tris=130))
p.add(Part(buckle(fig, box((0, 0, 0), (0.040, 0.032, 0.008), 0.004), 0.728), "gold", GOLD, 50, "buckle")); p.add(holster(fig, 1, 0x7A3E2A, 0.20, trim=HOT, tris=70))
for i in (0, 1): p.add(boot(fig, i, 0x7A3A2A, t=0.60, tris=270, paint=bands(fig, HOT, "leg", (0.625,), 0.008)))
rest, _ = fig.hand(0, (-0.3, -0.75, 0.5), (-0.9, 0.2, -0.3), "relaxed", 1.1); hold, g = fig.hand(1, (0.20, 1, 0.10), (0.90, -0.2, 0.2), "trigger", 1.15)
p.add(Part(rest, "leather", 0x3A2028, 150, "hand0", 0.0030), Part(hold, "leather", 0x3A2028, 180, "hand1", 0.0028, fine=1.2))
p.add(revolver(size=1.55, long=0.75, fat=1.2, metal=0xC0A8A0, core=NEON, gold=GOLD, grip=0x6A2C22, tris=(180, 56, 50))(g.place))
