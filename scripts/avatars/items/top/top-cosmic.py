"""A hoodie several sizes too large, with planets all over it."""
from kit.cloth import *


def disc(a, b=None, steps=22):
    b = a if b is None else b
    return outline([(a * np.cos(t), b * np.sin(t)) for t in np.linspace(0, 2 * np.pi, steps, endpoint=False)])


def on_sleeve(what, along, around, shape):
    """A flat print on a sleeve: `along` the arm, `around` it in degrees, 0 is the front."""
    side = np.cross(ARM, (0, 0, 1)); side = side / np.linalg.norm(side)
    out = np.cos(np.radians(around)) * np.cross(side, ARM) - np.sin(np.radians(around)) * side
    m = frame(-ARM, out)
    at = on_arm(along)

    def f(p):
        q = (p - at) @ m
        d, s = shape(q[:, 0], q[:, 1]), what(p)
        e = F(0.0035)
        return np.maximum(np.maximum(np.hypot(np.maximum(d + e, 0), np.maximum(s - F(0.006) + e, 0)) - e, -s - F(0.006)), -q[:, 2])
    return Field(f, what.low - 0.006, what.high + 0.006)


def build():
    trunk_ = trunk_of(0.310, 0.190, 0.150, chest=0.136)
    band_ = waistband(0.271, 0.178, 0.140, 0.044)
    planet = lambda at, r, turned=-22, back=False: [on_surface(trunk_, disc(r), at, 0.0085, back=back), cut(on_surface(trunk_, disc(r * 1.75, r * 0.50), at, 0.0115, turned=turned, back=back), on_surface(trunk_, disc(r * 1.32, r * 0.24), at, 0.030, turned=turned, deep=0.0, back=back))]
    dots_ = lambda *places, back=False: [on_surface(trunk_, disc(r, steps=16), (x, y), 0.0075, back=back) for x, y, r in places]
    moon = lambda at, r, turned, back=False: on_surface(trunk_, outline(crescent(r)), at, 0.0080, turned=turned, back=back)
    front = fuse(*planet((-0.048, 0.398), 0.034), *dots_((0.066, 0.428, 0.015), (0.034, 0.350, 0.012), (-0.118, 0.356, 0.015)), moon((0.098, 0.362), 0.024, 20))
    behind = fuse(*planet((0.050, 0.372), 0.030, 20, True), *dots_((-0.092, 0.436, 0.015), (-0.020, 0.346, 0.012), back=True), moon((-0.090, 0.366), 0.024, 15, True))
    sleeve_ = puffy_sleeve(0.162, start_r=0.058, bulge=0.100, end_r=0.066)
    prints = fuse(on_sleeve(sleeve_, 0.082, 15, disc(0.021)), on_sleeve(sleeve_, 0.050, 62, disc(0.013)), on_sleeve(sleeve_, 0.112, 84, outline(crescent(0.023))), on_sleeve(sleeve_, 0.084, 160, disc(0.018)))
    hood_, inside = hood(1.10)
    return Item({"full": [
        Piece(trunk_, "primary", "cloth", 480, trunk_weights, name="trunk"), Piece(band_, "primary", "cloth", 250, trunk_weights),
        *sides(sleeve_, tris=260), *sides(cuff(0.148, 0.190, 0.069), tris=120),
        Piece(hood_, "primary", "cloth", 520, trunk_weights), Piece(inside, "secondary", "cloth", 120, trunk_weights),
        Piece(drawstrings(trunk_, x=0.036, top=0.506, long=0.056), "accent", "rubber", 150, trunk_weights, voxel=0.003),
        Piece(front, "detail", "rubber", 480, trunk_weights, voxel=0.0024), Piece(behind, "detail", "rubber", 400, trunk_weights, voxel=0.0024), *sides(prints, "detail", "rubber", 230, voxel=0.0026),
    ]}, hides=LONG_HIDES, around=[everything], about={"push": 0.050})
