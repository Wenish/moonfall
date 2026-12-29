"""A top hat: a tall crown that narrows a little and flares out again to a flat top, a short brim curled up at the sides, and a band."""
from _shared import *


def build():
    crown = loft([(-0.008, 0.264, 0.248), (0.06, 0.252, 0.238), (0.12, 0.232, 0.220), (0.19, 0.236, 0.224), (0.245, 0.252, 0.238)], 2.3, 0.022)
    holds(crown)
    brim = flat_brim(0.336, 0.314, 0.026, lambda x, z: 0.056 * smooth(0.24, 0.34, np.abs(x)) - 0.008 * smooth(0.22, 0.32, np.abs(z)))
    rim = lambda x, y, z: y - 0.225
    return closed(part(groove(crown, rim, 0.003, 0.005), "primary", 900, line=rim, name="crown"),
                  part(brim, "primary", 700, name="brim"),
                  part(loft([(0.014, 0.272, 0.256), (0.046, 0.268, 0.253), (0.078, 0.260, 0.246)], 2.3, 0.008), "secondary", 520, voxel=0.003, name="band"))
