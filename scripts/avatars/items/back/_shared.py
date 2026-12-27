"""What all backpacks have: straps over the shoulders, a handle, and pieces that lie on the bag. Bags look to the back, -z."""
from kit.cloth import *

BACK = all_on("back")
"""The middle of every bag, front to back. Its front goes 0.03 into the bare back: the game moves bags out by where a top stands off
most, and they'd hang in the air behind the rest of it."""
BAG_Z = -0.126


def strap(wide=0.0245, thick=0.0155):
    """The left strap: from the top of the bag over the shoulder, down the chest, and back under the arm.

    Tops stand off the chest by a different amount at each height, but the game pushes straps out by one number. So these lie where
    hoodies and T-shirts both touch them, deeper than the bare chest."""
    p = [(0.038, 0.448, -0.126), (0.050, 0.494, -0.082), (0.062, 0.525, -0.012), (0.068, 0.508, 0.034), (0.074, 0.466, 0.053), (0.080, 0.424, 0.067), (0.090, 0.388, 0.074), (0.112, 0.362, 0.069), (0.137, 0.346, 0.050), (0.156, 0.336, 0.0), (0.138, 0.330, -0.052), (0.084, 0.330, -0.100)]
    ways = [(0, 1, -0.8), (0, 1, -0.4), (0, 1, 0.1), (0.1, 0.7, 0.8), (0.15, 0.25, 1), (0.2, 0.1, 1), (0.3, 0, 1), (0.45, 0, 1), (0.8, 0, 0.7), (1, 0, 0), (0.8, 0, -0.7), (0.3, 0, -1)]
    return strand(p, wide, thick, out=ways, steps=44, tip=0.6)


def straps(paint, tris=230, **how):
    return [Piece(f, paint, "cloth", tris, trunk_weights, voxel=0.0036, name="strap") for f in (strap(**how), mirror(strap(**how)))]


def slider(at=(0.0835, 0.410, 0.079), wide=0.033, high=0.026, thick=0.013):
    """A buckle on the left strap, on the chest."""
    return move(plate(square(wide * 2, high, 0.007), thick * 2, 0.007), at, frame((-0.2, 1, 0), (0.22, 0.08, 1)))


def handle(y, z=BAG_Z + 0.012, wide=0.036, high=0.036, r=0.0125):
    """The loop on top of a bag."""
    return strand([(-wide, y - 0.010, z), (-wide * 0.94, y + high * 0.55, z), (-wide * 0.45, y + high, z), (wide * 0.45, y + high, z), (wide * 0.94, y + high * 0.55, z), (wide, y - 0.010, z)], r * 1.15, r * 0.85, out=np.tile((0.0, 0.0, 1.0), (6, 1)) , steps=26)


def flap(bag, low, thick=0.013, wide=0.2, corner=0.030, top=0.7):
    """A lid of thick cloth over the top of a bag, down to `low` behind."""
    flat = move(plate(square(wide, top - low, corner), 0.5, 0.004), (0, (top + low) / 2, BAG_Z - 0.250))
    return cut(both(grow(bag, thick), flat, k=0.014), grow(bag, -0.012))


def behind(surface, x, y, start=-0.4):
    """How far back a surface is there."""
    z = np.linspace(start, 0, 900, dtype=F)
    return float(z[np.flatnonzero(surface(np.stack([np.full(900, x, F), np.full(900, y, F), z], 1)) < 0)[0]])


def on_bag(surface, flat, at, raised, **how):
    """Something flat on the side of a bag that people see."""
    return both(on_surface(surface, flat, at, raised, back=True, **how), half((0, 0, BAG_Z), (0, 0, 1)))
