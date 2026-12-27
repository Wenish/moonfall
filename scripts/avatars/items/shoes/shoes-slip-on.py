"""Low and plain: a round cloth shoe with a raised apron, a rolled edge and stretchy pieces at the sides."""
from _shared import *


def build():
    whole = last(0.088)
    apron = lambda x, y, z: np.where(z > 0.03, np.hypot((np.abs(x) - SX) / 0.040, (z - 0.055) / 0.056) - 1, 9) * 0.045
    upper = groove(whole, apron, 0.0045, 0.0045)
    return both_feet((upper, "primary", "cloth", 420, {"shade": seam(apron), "name": "upper"}), (collar_ring(0.086, 0.048, 0.0105), "primary", "cloth", 130),
                     (slab(footprint(0.071), 0, 0.034, 0.010), "secondary", "rubber", 200), (panel(whole, [(0.022, 0.078), (0.056, 0.078), (0.040, 0.046)], 0.0045), "secondary", "cloth", 120, {"voxel": 0.003}))
