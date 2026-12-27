"""A denim jacket worn open: a pointed collar, a yoke with two flap pockets, and gold buttons."""
from kit.cloth import *


def front_cut(points, r=0.004):
    """Takes this outline out of the front of something."""
    flat = outline(points, r)
    return Field(lambda p: np.maximum(flat(p[:, 0], p[:, 1]), F(0.012) - p[:, 2]), v(*flat.low, 0), v(*flat.high, 0.3))


def disc(r, steps=20):
    return outline([(r * np.cos(t), r * np.sin(t)) for t in np.linspace(0, 2 * np.pi, steps, endpoint=False)])


def build():
    whole = trunk_of(0.304, 0.158, 0.130, chest=0.124)
    gap = [(-0.046, 0.60), (0.046, 0.60), (0.026, 0.490), (0.027, 0.40), (0.036, 0.25), (-0.036, 0.25), (-0.027, 0.40), (-0.026, 0.490)]
    yoke = lambda x, y, z: y - 0.468
    down = lambda x, y, z: np.where((y < 0.462) & (z > 0), np.abs(np.abs(x) - 0.056 - (0.46 - y) * 0.16), 1)
    trunk_ = groove(groove(cut(whole, front_cut(gap), k=0.010), yoke, 0.004), down, 0.004)
    band_ = cut(waistband(0.274, 0.158, 0.130, 0.040), front_cut(gap), k=0.010)
    shirt_ = both(grow(whole, -0.009), free(lambda x, y, z: np.maximum(np.abs(x) - 0.066, -z), v(-0.066, 0.2, 0), v(0.066, 0.6, 0.2)))
    shirt_ = fuse(shirt_, loft([(0.470, 0.090, 0.082), (0.528, 0.078, 0.076), (0.554, 0.066, 0.064)], 2.2, 0.008), loft([(0.280, 0.060, 0.110), (0.34, 0.060, 0.108)], 2.5, 0.010), k=0.01)
    # two flat wings that lie on the shoulders and meet in points in front
    wing = outline([(0.022, 0.545), (0.064, 0.558), (0.090, 0.520), (0.060, 0.468), (0.030, 0.500)], 0.006)
    wings = pair(on_surface(whole, wing, (0, 0), 0.015, deep=0.004))
    stand = cut(ring((0, 0.550, -0.002), 0.074, 0.019, turn(x=10), 1.15), front_cut([(-0.034, 0.64), (0.034, 0.64), (0.020, 0.49), (-0.020, 0.49)]), k=0.010)
    flap = outline([(-0.026, 0.012), (0.026, 0.012), (0.026, -0.008), (0.0, -0.022), (-0.026, -0.008)], 0.004)
    flaps = fuse(*[on_surface(whole, flap, (s * 0.080, 0.436), 0.0095) for s in (1, -1)])
    patch = fuse(*[on_surface(whole, square(0.050, 0.052, 0.008), (s * 0.080, 0.416), 0.0055) for s in (1, -1)])
    dot = disc(0.0100)
    buttons = fuse(*[on_surface(whole, dot, (s * 0.080, 0.426), 0.0145, deep=0) for s in (1, -1)], *[on_surface(whole, dot, (0.043 + (0.45 - y) * 0.06, y), 0.0075) for y in (0.450, 0.395, 0.340)], on_surface(band_, dot, (0.050, 0.294), 0.0075))
    sleeve_ = tube_on_arm([(-0.020, 0.052), (0.030, 0.066), (0.095, 0.073), (0.122, 0.070)], 0.98, 0.012)
    return Item({"full": [
        Piece(trunk_, "primary", "cloth", 820, trunk_weights, shade=seam(yoke, down), name="trunk"), Piece(band_, "primary", "cloth", 300, trunk_weights),
        Piece(shirt_, "secondary", "cloth", 540, trunk_weights), Piece(ring((0, 0.547, 0.000), 0.060, 0.013, turn(x=12)), "secondary", "cloth", 120, trunk_weights),
        Piece(wings, "primary", "cloth", 260, trunk_weights, voxel=0.003), Piece(stand, "primary", "cloth", 220, trunk_weights),
        Piece(patch, "primary", "cloth", 200, trunk_weights, voxel=0.003), Piece(flaps, "primary", "cloth", 180, trunk_weights, voxel=0.0026), Piece(buttons, "accent", "metal", 420, trunk_weights, voxel=0.0024),
        *sides(sleeve_, tris=260), *sides(cuff(0.114, 0.152, 0.068), tris=150),
    ]}, hides=LONG_HIDES, around=[everything], about={"push": 0.035})
