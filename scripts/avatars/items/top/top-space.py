"""A space explorer's jacket: a round collar for a helmet, bright panels on the shoulders, straps with a badge, sleeves in segments."""
from kit.cloth import *


def on_sleeve(what, start, end, raised=0.004):
    """A band around a sleeve."""
    return both(grow(what, raised), tube_on_arm([(start, 0.12), (end, 0.12)], 1.0, 0.003), k=0.004)


def build():
    whole = trunk_of(0.308, 0.164, 0.136, neck=0.074)
    ribs_ = lambda x, y, z: np.where(z < 0, np.minimum(np.abs(y - 0.355), np.abs(y - 0.40)), 1)
    flap = lambda x, y, z: np.where(z > 0, np.abs(x), 1)
    trunk_ = groove(whole, flap, 0.0055, 0.005)
    band_ = waistband(0.276, 0.158, 0.130, 0.040)
    big = fuse(whole, band_)
    yoke = both(grow(whole, 0.0055), free(lambda x, y, z: (0.482 - y - np.abs(x) * 0.06) * 0.97, v(-0.2, 0.4, -0.2), v(0.2, 0.6, 0.2)), k=0.006)
    welts = fuse(*[on_surface(whole, square(0.050, 0.016, 0.006), (s * 0.112, 0.362), 0.0085, turned=s * -62) for s in (1, -1)])
    # a harness: from the shoulders to the badge in the middle, and on to the belt
    strap = lambda back: [on_surface(big, outline([(s * 0.060, 0.550), (s * 0.090, 0.545), (s * 0.016, 0.425), (s * 0.096, 0.296), (s * 0.066, 0.290), (s * -0.012, 0.425)][::s], 0.001), (0, 0), 0.0110, back=back) for s in (1, -1)]
    belt = band(band_, 0.286, 0.306, 0.005)
    clips_ = fuse(*[on_surface(whole, square(0.040, 0.024, 0.006), (s * 0.047, 0.352), 0.0180, turned=s * 32) for s in (1, -1)])
    disc = lambda a, b=None: outline([(a * np.cos(t), (b or a) * np.sin(t)) for t in np.linspace(0, 2 * np.pi, 24, endpoint=False)])
    badge = on_surface(whole, disc(0.038), (0, 0.426), 0.0190)
    ringed = fuse(on_surface(whole, disc(0.0165), (0, 0.426), 0.0240), on_surface(whole, disc(0.0305, 0.0078), (0, 0.426), 0.0228, turned=24))
    collar_ = ring((0, 0.552, 0.002), 0.080, 0.025, turn(x=8), 1.05)
    trim = ring((0, 0.533, 0.003), 0.090, 0.013, turn(x=8), 1.0)
    sleeve_ = puffy_sleeve(0.124, start_r=0.056, bulge=0.082, end_r=0.060)
    fold = lambda x, y, z: np.minimum(np.abs(along_arm(np.stack([x, y, z], 1)) - 0.050), np.abs(along_arm(np.stack([x, y, z], 1)) - 0.084))
    return Item({"full": [
        Piece(trunk_, "primary", "cloth", 560, trunk_weights, shade=seam(flap), name="trunk"), Piece(band_, "primary", "cloth", 240, trunk_weights),
        Piece(yoke, "secondary", "cloth", 300, trunk_weights), Piece(welts, "secondary", "cloth", 120, trunk_weights),
        Piece(fuse(*strap(False), *strap(True), belt), "detail", "rubber", 700, trunk_weights, voxel=0.0032), Piece(clips_, "silver", "metal", 220, trunk_weights, voxel=0.0028),
        Piece(badge, "accent", "rubber", 260, trunk_weights, voxel=0.0026), Piece(ringed, "white", "rubber", 150, trunk_weights, voxel=0.002),
        Piece(collar_, "primary", "cloth", 340, trunk_weights), Piece(trim, "silver", "metal", 260, trunk_weights),
        *sides(groove(sleeve_, fold, 0.005, 0.006), tris=290, shade=seam(fold)), *sides(cuff(0.112, 0.154, 0.063), "secondary", tris=130),
    ]}, hides=LONG_HIDES, around=[everything], about={"push": 0.045})

