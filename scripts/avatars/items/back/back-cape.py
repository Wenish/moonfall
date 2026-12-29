"""A short cape that flares out behind the shoulders, with its lining showing at the hem and a clasp in front."""
from _shared import *

LOW, HIGH = 0.305, 0.525


def sheet(grow_=0.0, inset=0.0, thick=0.012, low=LOW, high=HIGH):
    """A curved, thick cloth behind the back: narrow at the shoulders and wide at the hem, swinging out backwards."""
    def f(x, y, z):
        t = np.clip((HIGH - y) / (HIGH - LOW), 0, 1)
        wide = 0.086 + 0.092 * t ** 0.75 + grow_
        u = x / wide
        back_ = -0.086 - 0.030 * t + inset - 0.010 * np.exp(-((y - 0.495) / 0.030) ** 2) * np.exp(-(x / 0.08) ** 2)
        curve = 0.022 * u ** 2 * (0.4 + t)
        folds = 0.010 * t ** 1.2 * np.cos(u * np.pi * 2.0)
        d = np.abs(z - (back_ + curve + folds)) - thick
        edge = np.abs(x) - wide
        hem = low + 0.016 * u ** 2 + 0.006 * np.cos(u * np.pi * 2.0) - y
        top = y - (high - 0.012 * u ** 2)
        e = 0.009
        a, b = d + e, np.maximum(np.maximum(edge, hem), top) + e
        return np.minimum(np.maximum(a, b), 0) + np.hypot(np.maximum(a, 0), np.maximum(b, 0)) - e
    return free(f, (-0.22, low - 0.03, -0.20), (0.22, high + 0.03, 0.0))


def build():
    cape = sheet()
    lining = sheet(0.007, 0.011, 0.010, LOW - 0.013, HIGH - 0.006)
    roll = strand([(-0.086, 0.512, -0.082), (-0.048, 0.524, -0.094), (0, 0.527, -0.098), (0.048, 0.524, -0.094), (0.086, 0.512, -0.082)], 0.015, 0.015, out=np.tile((0.0, 0.0, -1.0), (5, 1)), steps=20, tip=0.6)
    # over each shoulder to the clasp
    over = strand([(0.058, 0.480, -0.084), (0.062, 0.500, -0.055), (0.064, 0.512, -0.010), (0.056, 0.504, 0.040), (0.018, 0.494, 0.076)], [0.014, 0.016, 0.016, 0.013, 0.010], [0.010, 0.011, 0.011, 0.010, 0.010], out=[(0, 0.6, -1), (0, 1, -0.4), (0, 1, 0.1), (0.2, 0.6, 1), (0, 0.2, 1)], steps=24, tip=0.6)
    clasp = move(plate(outline(star(0.022, 0.013), 0.006), 0.020, 0.008), (0, 0.492, 0.084), turn(x=-12))
    return Item({"full": [
        Piece(fuse(cape, roll, k=0.008), "primary", "cloth", 1000, BACK, voxel=0.0036, name="cape"),
        Piece(lining, "secondary", "cloth", 650, BACK, voxel=0.0036, name="lining"),
        *sides(over, "primary", "cloth", 180, trunk_weights, voxel=0.0032, name="shoulder"),
        Piece(clasp, "accent", "metal", 220, trunk_weights, voxel=0.0026, name="clasp"),
    ]}, around=[trunk], about={"push": 0.04})
