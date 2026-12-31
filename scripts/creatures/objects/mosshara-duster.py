"""Outlaw's Duster: a long armored coat that stands by itself, as if somebody were still in it. Its hem glows and frays into light."""
from people import *

ACID, AMBER, COAT, PLATE = 0x9CFF5A, 0xFFB84A, 0x4A5A34, 0x7A8A62
PERSON = p = Person(rim="mosshara"); HEIGHT = 1.8
fig = Figure("m", muscle=1.1, turn=16, shoulders=1.1, hands=((0.36, 0.72, 0.10), (-0.36, 0.76, 0.08)), elbows=((1, -0.1, -0.5), (-1, -0.1, -0.5))); inside = 0x0C120E
def trimmed(t): piping(fig, AMBER, 0.085, wide=0.006)(t); bands(fig, ACID, "arm", (0.80, 0.86), 0.008)(t); q = fig.chest_of(t.p); draw(t, line(np.abs(q[:, 0]) - 0.135, 0.0035) * (q[:, 1] > 0.78) * (np.abs(((q[:, 1] / 0.018) % 1) - 0.5) < 0.32) * (q[:, 2] > 0), AMBER, 0.9)
parts = [Part(both(grow(fig.trunk, 0.006), both(half((0, 1.14, 0), (0, 1, 0)), half((0, 0.79, 0), (0, -1, 0)))), "cloth", inside, 260, "dark"), jacket(fig, COAT, "leather", low=0.745, open=0.080, spread=0.8, loose=0.026, thick=0.014, sleeves=(0.94, 0.94), collar=0, tris=700, crease=0.006, paint=trimmed), collar(fig, COAT, high=0.11, flare=0.05, gap=40, trim=AMBER, tris=200)]
def hem(t):
    a, b = tails.field.uv(t.p).T; k = step(0.62, 1.0, a + 0.10 * (noise(t.p * 22, 6) - 0.5)); draw(t, k, ACID, 1); draw(t, step(0.90, 1.0, a), 0xEAFFC8, 1); draw(t, step(0.022, 0.012, np.minimum(b, 1 - b)) * (1 - k), AMBER, 1); draw(t, line(((a * 14 + np.sin(b * 60) * 0.5) % 1) - 0.5, 0.10) * (a > 0.35) * (a < 0.62) * 0.8, 0x2A3A20)
tails = skirts(fig, COAT, "leather", top_=0.758, length=0.66, spread=0.20, back=0.20, gap=42, wind=(0.12, 0.05, 0.0), tris=800, paint=hem, start=0.026, ragged=0.65, sway=0.5, seed=3)
parts += [tails, pauldron(fig, 0, PLATE, size=1.15, layers=3, trim=ACID, tris=110), pauldron(fig, 1, PLATE, size=1.05, layers=2, trim=ACID, tris=110), belt(fig, 0x6A4A30, y=0.738, wide=0.018, over=0.02, tris=130), guard(fig, "arm", 0, 0.58, 0.86, PLATE, face=60, span=100, loose=0.040, trim=AMBER), guard(fig, "arm", 1, 0.58, 0.86, PLATE, face=60, span=100, loose=0.040, trim=AMBER)]
p.add(shifted(parts, (0, -0.16, 0), None, 1.08))
