"""The varsity jacket of the reference: light sleeves, a letter, fat snaps and stripes on every band."""
from kit.cloth import *


def front_cut(points, r=0.004):
    """Takes this outline out of the front of something."""
    flat = outline(points, r)
    return Field(lambda p: np.maximum(flat(p[:, 0], p[:, 1]), F(0.012) - p[:, 2]), v(*flat.low, 0), v(*flat.high, 0.3))


def ring_on_arm(what, start, end, raised=0.0035):
    """A stripe around a cuff."""
    return both(grow(what, raised), tube_on_arm([(start, 0.09), (end, 0.09)], 1.0, 0.002), k=0.003)


LETTER = [(-0.50, -0.50), (-0.14, -0.50), (-0.14, -0.24), (-0.20, -0.24), (-0.20, 0.06), (0.0, -0.24), (0.20, 0.06), (0.20, -0.24), (0.14, -0.24), (0.14, -0.50), (0.50, -0.50),
          (0.50, -0.24), (0.44, -0.24), (0.44, 0.24), (0.50, 0.24), (0.50, 0.50), (0.22, 0.50), (0.0, 0.17), (-0.22, 0.50), (-0.50, 0.50), (-0.50, 0.24), (-0.44, 0.24), (-0.44, -0.24), (-0.50, -0.24)]


def disc(r, steps=20):
    return outline([(r * np.cos(t), r * np.sin(t)) for t in np.linspace(0, 2 * np.pi, steps, endpoint=False)])


def build():
    whole = trunk_of(0.312, 0.165, 0.133, chest=0.125)
    neck = front_cut([(-0.036, 0.60), (0.036, 0.60), (0.0, 0.492)])
    slit = lambda x, y, z: np.where(z > 0, np.abs(x + 0.016), 1)
    # one side lies over the other, with a thick edge
    flap = lambda x, y, z: 0.0065 * smooth(-0.019, -0.012, x) * smooth(0.055, 0.020, x) * smooth(0.500, 0.470, y) * (z > 0)
    trunk_ = rough(groove(cut(whole, neck, k=0.012), slit, 0.004, 0.0045), flap, 0.0065)
    band_ = rough(groove(waistband(0.280, 0.157, 0.126, 0.042), slit, 0.004, 0.0045), flap, 0.0065)
    cuff_ = cuff(0.110, 0.152, 0.062)
    roll = ring((0, 0.552, 0.002), 0.071, 0.021, turn(x=10), 1.20)
    line = ring((0, 0.553, 0.002), 0.0870, 0.0085, turn(x=10), 1.0)
    open_ = front_cut([(-0.040, 0.62), (0.040, 0.62), (0.010, 0.50), (-0.010, 0.50)])
    snap = disc(0.0105)
    snaps = fuse(*[on_surface(whole, snap, (0.004, y), 0.0140) for y in (0.352, 0.402, 0.452)], on_surface(band_, snap, (0.004, 0.301), 0.0165))
    welt = lambda side: on_surface(whole, square(0.054, 0.018, 0.007), (side * 0.100, 0.364), 0.0095, turned=side * -52)
    letter = on_surface(whole, outline([(x * 0.060, y * 0.058) for x, y in LETTER], 0.0012), (0.066, 0.440), 0.0085)
    return Item({"full": [
        Piece(trunk_, "primary", "cloth", 720, trunk_weights, shade=seam(slit), name="trunk"), Piece(band_, "primary", "cloth", 300, trunk_weights),
        Piece(both(grow(whole, -0.014), above(0.47)), "primary", "cloth", 120, trunk_weights, shade=lambda x, y, z: np.ones_like(x)),
        Piece(fuse(band(band_, 0.2885, 0.2975, 0.003), band(band_, 0.3065, 0.3155, 0.003)), "detail", "cloth", 420, trunk_weights, voxel=0.003),
        *sides(puffy_sleeve(), "secondary", tris=280), *sides(cuff_, tris=130),
        *sides(fuse(ring_on_arm(cuff_, 0.1185, 0.1265), ring_on_arm(cuff_, 0.1345, 0.1425)), "detail", tris=150, voxel=0.003),
        Piece(cut(roll, open_, k=0.010), "primary", "cloth", 320, trunk_weights), Piece(cut(line, open_, k=0.004), "detail", "cloth", 230, trunk_weights, voxel=0.003),
        Piece(snaps, "detail", "rubber", 300, trunk_weights, voxel=0.0026), Piece(fuse(welt(1), welt(-1)), "detail", "cloth", 130, trunk_weights, voxel=0.0028),
        Piece(letter, "accent", "cloth", 230, trunk_weights, voxel=0.0022),
    ]}, hides=LONG_HIDES, around=[everything], about={"push": 0.030})
