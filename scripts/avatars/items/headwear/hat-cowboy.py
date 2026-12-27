"""A cowboy hat: a high crown pinched on top, and a wide brim that rolls up at its sides."""
from _shared import *


def build():
    crown = loft([(-0.006, 0.270, 0.254), (0.08, 0.252, 0.240), (0.16, 0.222, 0.222), (0.256, 0.184, 0.202)], 2.4, 0.040)
    crown = cut(crown, pillow((0, 0.282, -0.010), (0.060, 0.050, 0.200), 2.2), pair(ball((0.190, 0.232, 0.180), (0.080, 0.085, 0.080))), k=0.050)
    holds(crown)
    brim = flat_brim(0.390, 0.345, 0.024, lambda x, z: 0.120 * smooth(0.215, 0.43, np.abs(x)) - 0.022 * smooth(0.18, 0.37, np.abs(z)))
    x = outline([(-0.040, -0.030), (0.040, -0.030), (0.040, 0.030), (-0.040, 0.030)], 0.008)
    hole = square(0.044, 0.026, 0.004)
    strap = band(crown, 0.016, 0.062, 0.009)
    frame_ = lambda px, py: np.maximum(x(px, py), -hole(px, py))
    frame_.low, frame_.high = x.low, x.high
    return closed(part(crown, "primary", 700, name="crown"), part(brim, "primary", 820, name="brim"), part(strap, "secondary", 340, voxel=0.003, name="band"),
                  part(on_surface(crown, frame_, (0, 0.040), 0.017), "accent", 260, "metal", voxel=0.0028, name="buckle"))
