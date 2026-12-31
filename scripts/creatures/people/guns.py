"""
Guns as they'd be built after our time: a few flat plates with cut corners, seen from the side, one on the other. Everything is around the grip, like `revolver` in
arms.py: +y runs up through the fist, +z to where it shoots, so an outline is a list of (z, y).
"""
import numpy as np
from kit.field import *
from kit.field import F
from .part import Part, rgb, step, mix, draw, line
from .arms import _inverse


def slab(points, thick, r=0.0022):
    """An outline of (z, y), `thick` from left to right."""
    return move(plate(outline(points), thick, r), by=turn(0, -90, 0))


GRIP = [(-0.020, 0.034), (0.016, 0.034), (0.010, -0.006), (0.000, -0.050), (-0.034, -0.054), (-0.026, -0.006)]
"""
Each layer is (outline, thickness, "body" or "metal" or "dark", triangles), a barrel (from z, to z, height, radius). `lights` are outlines that glow, `seams` lines
between plates. `front` is where the other hand holds it, `muzzle` where shots leave it.
"""
GUNS = {
    "pistol": dict(layers=[([(-0.036, 0.034), (-0.040, 0.064), (-0.026, 0.072), (0.112, 0.072), (0.128, 0.060), (0.128, 0.044), (0.060, 0.038), (0.048, 0.030), (-0.020, 0.030)], 0.024, "body", 60), ([(0.020, 0.074), (0.104, 0.074), (0.134, 0.058), (0.128, 0.050), (0.020, 0.052)], 0.030, "metal", 40), (GRIP, 0.021, "dark", 34)], barrel=[(0.12, 0.146, 0.060, 0.0075)], lights=[[(0.034, 0.060), (0.096, 0.060), (0.090, 0.066), (0.040, 0.066)]], seams=[[(-0.030, 0.052), (0.02, 0.052)]], front=(0.05, 0.02), muzzle=0.146),
    "heavy": dict(layers=[([(-0.038, 0.034), (-0.050, 0.070), (-0.020, 0.090), (0.130, 0.090), (0.168, 0.074), (0.168, 0.040), (0.110, 0.028), (0.052, 0.028), (-0.018, 0.030)], 0.032, "body", 70), ([(0.036, 0.094), (0.150, 0.094), (0.182, 0.070), (0.174, 0.058), (0.036, 0.062)], 0.040, "metal", 50), (GRIP, 0.025, "dark", 34)], barrel=[(0.16, 0.190, 0.060, 0.0120)], lights=[[(0.050, 0.044), (0.140, 0.044), (0.150, 0.052), (0.050, 0.052)], [(-0.030, 0.066), (0.010, 0.066), (0.010, 0.074), (-0.026, 0.074)]], seams=[[(0.03, 0.03), (0.03, 0.09)]], front=(0.09, 0.02), muzzle=0.19),
    "revolver": dict(layers=[([(-0.040, 0.034), (-0.054, 0.064), (-0.040, 0.076), (-0.004, 0.078), (0.002, 0.030), (-0.020, 0.028)], 0.026, "body", 44), ([(-0.006, 0.070), (0.000, 0.090), (0.196, 0.090), (0.214, 0.076), (0.214, 0.062), (0.052, 0.066), (0.048, 0.072)], 0.026, "metal", 56), ([(0.050, 0.070), (0.050, 0.022), (0.150, 0.030), (0.200, 0.058), (0.200, 0.070)], 0.020, "body", 40), ([(-0.004, 0.034), (0.054, 0.034), (0.058, 0.022), (-0.012, 0.020)], 0.020, "body", 24), (GRIP, 0.023, "dark", 34)], barrel=[(0.19, 0.226, 0.074, 0.0105)], drum=(0.026, 0.048, 0.0255, 0.048), lights=[[(0.070, 0.044), (0.150, 0.048), (0.170, 0.058), (0.070, 0.054)]], seams=[], front=(0.12, 0.03), muzzle=0.226),
    "smg": dict(layers=[([(-0.060, 0.044), (-0.066, 0.080), (-0.040, 0.092), (0.120, 0.092), (0.150, 0.076), (0.150, 0.048), (0.040, 0.030), (-0.020, 0.030)], 0.032, "body", 70), ([(0.030, 0.096), (0.140, 0.092), (0.166, 0.070), (0.150, 0.054), (0.040, 0.060)], 0.038, "metal", 44), ([(0.054, 0.040), (0.086, 0.044), (0.078, -0.060), (0.050, -0.064)], 0.019, "dark", 26), (GRIP, 0.022, "dark", 34)], barrel=[(0.15, 0.196, 0.066, 0.0095)], lights=[[(-0.050, 0.062), (0.026, 0.062), (0.022, 0.070), (-0.050, 0.070)]], seams=[[(0.03, 0.03), (0.03, 0.09)]], front=(0.115, 0.034), muzzle=0.196),
    "carbine": dict(layers=[([(-0.050, 0.044), (-0.056, 0.082), (-0.020, 0.094), (0.150, 0.092), (0.196, 0.076), (0.196, 0.046), (0.120, 0.036), (0.040, 0.028), (-0.020, 0.030)], 0.034, "body", 80), ([(-0.050, 0.082), (-0.150, 0.088), (-0.186, 0.078), (-0.182, 0.004), (-0.158, -0.002), (-0.116, 0.044), (-0.050, 0.046)], 0.024, "body", 50), ([(0.120, 0.090), (0.290, 0.084), (0.318, 0.068), (0.300, 0.046), (0.130, 0.040)], 0.040, "metal", 60), ([(0.058, 0.040), (0.104, 0.042), (0.128, -0.040), (0.090, -0.052)], 0.021, "dark", 28), ([(-0.004, 0.092), (0.006, 0.116), (0.062, 0.116), (0.078, 0.092)], 0.020, "dark", 26), (GRIP, 0.022, "dark", 34)], barrel=[(0.30, 0.392, 0.064, 0.0085), (0.362, 0.400, 0.064, 0.0125)], lights=[[(0.148, 0.060), (0.276, 0.058), (0.288, 0.066), (0.148, 0.069)], [(0.062, 0.100), (0.076, 0.100), (0.066, 0.112), (0.060, 0.112)]], seams=[[(0.02, 0.03), (0.02, 0.092)], [(-0.05, 0.060), (0.11, 0.060)]], front=(0.215, 0.036), muzzle=0.40),
    "sniper": dict(layers=[([(-0.050, 0.044), (-0.060, 0.076), (-0.020, 0.088), (0.170, 0.084), (0.230, 0.070), (0.230, 0.046), (0.120, 0.034), (0.040, 0.028), (-0.020, 0.030)], 0.032, "body", 80), ([(-0.050, 0.078), (-0.190, 0.082), (-0.236, 0.070), (-0.230, -0.006), (-0.200, -0.010), (-0.150, 0.036), (-0.110, 0.030), (-0.050, 0.046)], 0.024, "body", 56), ([(0.180, 0.080), (0.380, 0.072), (0.420, 0.060), (0.380, 0.046), (0.190, 0.044)], 0.030, "metal", 50), ([(0.060, 0.040), (0.104, 0.040), (0.108, -0.016), (0.066, -0.020)], 0.020, "dark", 24), ([(-0.030, 0.100), (-0.044, 0.128), (0.040, 0.124), (0.120, 0.134), (0.126, 0.104), (0.040, 0.108), (0.034, 0.086), (0.010, 0.086), (0.006, 0.104)], 0.028, "dark", 60), (GRIP, 0.022, "dark", 34)], barrel=[(0.40, 0.600, 0.060, 0.0080), (0.575, 0.640, 0.060, 0.0140)], lights=[[(0.205, 0.060), (0.370, 0.056), (0.384, 0.063), (0.205, 0.068)], [(0.112, 0.108), (0.122, 0.108), (0.118, 0.130), (0.112, 0.130)]], seams=[[(0.03, 0.03), (0.03, 0.086)], [(-0.05, 0.060), (0.17, 0.058)]], front=(0.245, 0.034), muzzle=0.64),
    "shotgun": dict(layers=[([(-0.044, 0.040), (-0.052, 0.076), (-0.020, 0.090), (0.110, 0.090), (0.130, 0.070), (0.120, 0.034), (0.040, 0.028), (-0.020, 0.030)], 0.036, "body", 70), ([(-0.044, 0.078), (-0.150, 0.068), (-0.184, 0.056), (-0.182, -0.020), (-0.156, -0.022), (-0.110, 0.026), (-0.044, 0.042)], 0.026, "body", 50), ([(0.100, 0.096), (0.330, 0.094), (0.346, 0.082), (0.330, 0.064), (0.110, 0.062)], 0.038, "metal", 56), ([(0.160, 0.066), (0.284, 0.064), (0.296, 0.040), (0.270, 0.026), (0.176, 0.028)], 0.042, "dark", 50), (GRIP, 0.023, "dark", 34)], barrel=[(0.33, 0.372, 0.080, 0.0150), (0.12, 0.330, 0.050, 0.0100)], lights=[[(0.120, 0.076), (0.316, 0.076), (0.310, 0.083), (0.120, 0.083)], [(0.176, 0.044), (0.186, 0.044), (0.190, 0.058), (0.180, 0.058)], [(0.206, 0.044), (0.216, 0.044), (0.220, 0.058), (0.210, 0.058)], [(0.236, 0.044), (0.246, 0.044), (0.250, 0.058), (0.240, 0.058)]], seams=[[(0.02, 0.03), (0.02, 0.09)]], front=(0.225, 0.030), muzzle=0.372),
    "cannon": dict(layers=[([(-0.070, 0.030), (-0.110, 0.066), (-0.090, 0.128), (-0.020, 0.146), (0.160, 0.140), (0.210, 0.110), (0.210, 0.050), (0.120, 0.026), (0.020, 0.020)], 0.060, "body", 90), ([(0.120, 0.138), (0.400, 0.128), (0.440, 0.104), (0.440, 0.066), (0.400, 0.044), (0.130, 0.040)], 0.070, "metal", 90), ([(0.030, 0.146), (0.040, 0.176), (0.170, 0.172), (0.190, 0.138)], 0.026, "dark", 34), ([(0.030, 0.030), (0.110, 0.034), (0.120, -0.036), (0.036, -0.040)], 0.052, "dark", 40), (GRIP, 0.026, "dark", 34)], barrel=[(0.42, 0.500, 0.085, 0.0290), (0.470, 0.512, 0.085, 0.0350)], lights=[[(0.160, 0.078), (0.390, 0.074), (0.404, 0.094), (0.160, 0.100)], [(0.044, -0.026), (0.100, -0.022), (0.096, 0.010), (0.044, 0.008)]], seams=[[(-0.09, 0.08), (0.14, 0.08)], [(0.20, 0.04), (0.20, 0.13)], [(0.30, 0.04), (0.30, 0.13)]], front=(0.29, 0.034), muzzle=0.512),
}


def gun(kind="carbine", metal=0x565C70, body=0x20222E, dark=0x14141C, core=0x40E5F0, size=1.0, trim=None, name=None, fat=1.0, tris=1.0, paint=None):
    """Returns a function that places it: `gun("pistol")(hand.place, "0")` gives its parts. Also `gun.front` and `gun.muzzle`, in front of its grip."""
    g = GUNS[kind]; colors = {"metal": metal, "body": body, "dark": dark}; name = name or kind; lights = [outline(p) for p in g["lights"]]; seams = g["seams"]
    def place_it(place, tag=""):
        inv = _inverse(place, size); parts = []
        for n, (points, thick, mat, many) in enumerate(g["layers"]):
            flat = outline(points)
            def painted(t, flat=flat, thick=thick * fat, mat=mat):
                x, y, z = inv(t.p).T; a, b = z.astype(F), y.astype(F); e = flat(a, b); side = np.abs(x) > thick * 0.36
                t.color[:] = mix(t.color, np.clip(t.color * 1.6 + 0.07, 0, 1), step(-0.0034, -0.0012, e) * 0.7)
                for (z0, y0), (z1, y1) in seams:
                    d = np.array([z1 - z0, y1 - y0]); u = np.clip(((a - z0) * d[0] + (b - y0) * d[1]) / (d @ d), 0, 1); draw(t, step(0.0018, 0.0010, np.hypot(a - z0 - u * d[0], b - y0 - u * d[1])) * side * (mat != "dark"), 0x05050A)
                if trim is not None and mat == "body": draw(t, line(e + 0.0065, 0.0014) * side, trim)
                if mat == "dark": draw(t, line(((b + a * 0.2) / 0.011) % 1 - 0.5, 0.13) * side * (e < -0.003) * 0.8, 0x040408)
                for l in lights: draw(t, step(0.0006, -0.0006, l(a, b)) * side * (thick > 0.027 * fat), core, 1)
                if paint: paint(t, x, y, z, mat)
            parts.append(Part(place(slab(points, thick * fat), size=size), "metal" if mat == "metal" else "suit", colors[mat], int(many * tris), f"{name}{tag}-{n}", 0.0030, paint=painted, line=0.7, stroke=1.1))
        if "drum" in g:
            z0, y1, r0, w0 = g["drum"]; wheel = move(lathe([(0, -w0 / 2), (r0 * 0.9, -w0 / 2), (r0, -w0 * 0.3), (r0, w0 * 0.3), (r0 * 0.9, w0 / 2), (0, w0 / 2)], 0.002), (0, y1, z0), turn(90, 0, 0)); cuts = [rod((np.sin(q) * r0 * 1.12, y1 + np.cos(q) * r0 * 1.12, z0 - w0 * 0.22), (np.sin(q) * r0 * 1.12, y1 + np.cos(q) * r0 * 1.12, z0 + w0 * 0.5), r0 * 0.24) for q in np.arange(6) * np.pi / 3]
            def chambers(t): x, y, z = inv(t.p).T; q = np.arctan2(x, y - y1) * 3 / np.pi % 1; draw(t, step(0.22, 0.13, np.abs(q - 0.5)) * step(w0 * 0.36, w0 * 0.30, np.abs(z - z0)) * (np.hypot(x, y - y1) > r0 * 0.7), core, 1)
            parts.append(Part(place(cut(wheel, *cuts, k=0.001), size=size), "metal", metal, int(90 * tris), f"{name}{tag}-drum", 0.0030, paint=chambers, line=0.7))
        far = max(b[1] for b in g["barrel"]); tubes = fuse(*[rod((0, y, a), (0, y, b - r), r) for a, b, y, r in g["barrel"]]); tubes = both(tubes, half((0, 0, far - 0.001), (0, 0, 1))); y0 = g["barrel"][-1][2] if kind != "shotgun" else g["barrel"][0][2]
        parts.append(Part(place(tubes, size=size), "metal", metal, int(60 * tris), f"{name}{tag}-barrel", 0.0030, line=0.7, paint=lambda t: draw(t, step(0.72, 0.62, np.hypot(inv(t.p)[:, 0], inv(t.p)[:, 1] - y0) / max(b[3] for b in g["barrel"])) * (inv(t.p)[:, 2] > far - 0.004), core, 1)))
        return parts
    place_it.front = np.array([0, g["front"][1], g["front"][0]]) * size; place_it.muzzle = np.array([0, 0.06, g["muzzle"]]) * size; return place_it


def blade(long=0.42, wide=0.026, body=0x20222E, steel=0x9AA4BC, core=0x40E5F0, size=1.0, name="blade", tris=(110, 50)):
    """A straight sword with a cut tip and one lit edge, around its grip: the blade goes along +y."""
    flat = outline([(-wide * 0.42, 0.055), (wide * 0.58, 0.055), (wide * 0.58, 0.055 + long * 0.90), (-wide * 0.42, 0.055 + long)]); hilt = fuse(slab([(-0.013, -0.075), (0.013, -0.075), (0.014, 0.045), (-0.014, 0.045)], 0.021), slab([(-0.026, 0.042), (0.022, 0.036), (0.034, 0.050), (-0.022, 0.060)], 0.030), k=0)
    def place_it(place, tag=""):
        inv = _inverse(place, size)
        def painted(t): x, y, z = inv(t.p).T; e = flat(z.astype(F), y.astype(F)); draw(t, step(wide * 0.58 - 0.0065, wide * 0.58 - 0.0045, z) * (y > 0.06), core, 1); draw(t, line(z - wide * 0.02, 0.0012) * (y > 0.08) * (y < long * 0.85), 0x10101A)
        return [Part(place(move(plate(flat, 0.0075, 0.0016), by=turn(0, -90, 0)), size=size), "metal", steel, tris[0], f"{name}{tag}", 0.0026, paint=painted, line=0.6), Part(place(hilt, size=size), "leather", body, tris[1], f"{name}{tag}-hilt", 0.0030, paint=lambda t: draw(t, line(((inv(t.p)[:, 1] + np.abs(inv(t.p)[:, 2]) * 0.8) / 0.016) % 1 - 0.5, 0.12) * (inv(t.p)[:, 1] < 0.04), 0x05050A))]
    return place_it


def hold(fig, i, thing, out, up=(0, 1, 0), glove=0x22232E, size=1.10, pose="trigger", skin=False):
    """A hand that holds a gun which points `out`: its parts, and the grip."""
    from .figure import unit
    out = unit(out); up = np.asarray(up, float); up = unit(up - out * (up @ out)); palm = np.cross(out, up) if i == 0 else np.cross(up, out); h, g = fig.hand(i, out, palm, pose, size)
    return [Part(h, "skin" if skin else "leather", glove, 170, f"hand{i}", 0.0028, fine=1.2, line=0.7, stroke=0.6)] + thing(g.place, str(i)), g


def two_hands(pose, i, thing, out, up=(0, 1, 0), glove=0x22232E, size=1.10, skin=False):
    """A figure with a long gun in both hands: `pose` are the arguments of `Figure`, `i` the hand at the trigger. Returns the figure and the parts of hands and gun."""
    from .figure import Figure, unit
    fig = Figure(**pose); _, g = hold(fig, i, lambda *a: [], out, up, glove, size); m = frame(g.up, g.out); k = size * {"f": 1.0, "m": 1.22}[fig.sex] * (0.8 + 0.2 * fig.muscle)
    palm = unit(m @ np.array([0, 1.0, 0])); across = unit(m @ np.array([-1.0 if i == 1 else 1.0, 0, 0.55])); at = g.at + m @ (thing.front - np.array([0, 0.006, 0])); wrist = at - across * 0.030 * k - palm * 0.016 * k; hands = list(pose["hands"]); hands[1 - i] = tuple(wrist - np.array([0, fig.long, 0])); fig = Figure(**{**pose, "hands": tuple(hands)})
    parts, _ = hold(fig, i, thing, out, up, glove, size, skin=skin); h, _ = fig.hand(1 - i, across, palm, "fist", size); return fig, parts + [Part(h, "skin" if skin else "leather", glove, 170, f"hand{1 - i}", 0.0028, fine=1.2, line=0.7, stroke=0.6)]
