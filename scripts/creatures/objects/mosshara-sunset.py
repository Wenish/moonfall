"""Into the Sunset: somebody who has done enough for today, and two suns that go down together."""
from people import *

AMBER, ROSE, ACID, DARK = 0xFFB03A, 0xFF6A4A, 0x9CFF5A, 0x121C18
PERSON = p = Person(rim="mosshara"); HEIGHT = 1.8
def sun(color, hot, lines):
    def f(t, x, y): r = np.hypot(x, y); t.color[:] = mix(np.tile(rgb(hot), (len(x), 1)), rgb(color), step(-0.7, 0.8, y)); cut_ = np.zeros(len(x)); [np.maximum(cut_, step(w, w * 0.7, np.abs(y - at)), out=cut_) for at, w in lines]; draw(t, cut_, 0x24302A); t.glow[:] = np.where(cut_ > 0.5, 0, 0.95)
    return f
p.add(disc((-0.12, 0.80, -0.42), 0.50, AMBER, "sun", paint=sun(0xFFC85A, 0xFF5A3A, ((-0.05, 0.022), (-0.24, 0.032), (-0.44, 0.042), (-0.66, 0.052))), ink=0), disc((0.46, 1.04, -0.60), 0.27, ROSE, "sun2", paint=sun(0xD8FF7A, 0x5ACA5A, ((-0.10, 0.04), (-0.40, 0.06))), ink=0))
# from behind: a long coat in the wind, a rifle over the shoulder
fig = Figure("m", turn=14, sway=2, look=(6, 24, 0), hands=((0.27, 0.62, 0.02), (-0.26, 0.60, 0.05)), elbows=((1, 0, -0.4), (-1, 0, -0.4)), feet=((0.10, 0.16), (-0.09, -0.14)), toes=(8, -8)); head = Head(fig, skin=0x9A6A48)
h, g = fig.hand(0, (0.1, -1, 0.1), (-1, 0, 0), "relaxed", 1.1); rifle_ = gun("sniper", metal=0x5A6A50, body=0x1C2620, core=AMBER, size=1.6)(Spot(fig.at_chest(v(0.075, 0.800, -0.175)), (-0.86, 0.50, 0), (0.50, 0.86, 0.02)))
trim_ = lambda t: draw(t, np.maximum(step(0.975, 0.985, coat_.field.uv(t.p)[:, 0]), step(0.022, 0.012, np.minimum(coat_.field.uv(t.p)[:, 1], 1 - coat_.field.uv(t.p)[:, 1]))), AMBER, 1)
coat_ = skirts(fig, 0x26382C, "leather", length=0.62, spread=0.20, back=0.22, gap=44, wind=(0.16, 0.06, -0.10), tris=500, ragged=0.45, sway=0.5, paint=trim_)
body = [suit(fig, 0x1E2A24, "cloth", low=0.0, tris=500), hood(head, 0x2E4434, tris=360), jacket(fig, 0x26382C, "leather", low=0.745, loose=0.022, tris=380), coat_, pauldron(fig, 1, 0x4A5A48, layers=2, trim=ACID), pauldron(fig, 0, 0x4A5A48), pack(fig, 0x4A5038, trim=AMBER, tubes=2), Part(h, "leather", DARK, 120, "hand0"), *[combat(fig, i, 0x141C18, tris=260) for i in (0, 1)], rifle_]
p.add(shifted(body, (-0.04, 0.06, 0.14), turn(0, 172, 0), 0.72))
# a dune, and the light on it
flat = [(-0.80, 0.12), (-0.40, 0.17), (0.0, 0.13), (0.36, 0.20), (0.82, 0.14), (0.82, -0.02), (-0.80, -0.02)][::-1]
p.add(Part(move(plate(outline([(x, y - 0.03) for x, y in flat]), 0.50, 0.03), (0, 0, 0.02), None), "bone", 0x4A5A3A, 260, "dune", 0.0066, paint=lambda t: draw(t, step(0.55, 0.9, t.n[:, 1]) * step(0.35, 0.65, noise(t.p * [5, 5, 24], 3)) * 0.8, AMBER, 0.5)))
