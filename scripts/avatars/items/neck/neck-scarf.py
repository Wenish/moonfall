"""A fat scarf: a thick roll around the neck, wrapped once over itself, with one end that hangs down in front."""
from kit.cloth import *


def build():
    a = np.linspace(0, 2 * np.pi, 12, endpoint=False)
    roll = strand([(0.082 * np.sin(t), 0.548 - 0.014 * np.cos(t), 0.082 * np.cos(t)) for t in a], 0.041, 0.034, out=(0, 0.548, 0), steps=44, closed=True)
    # two folds that run along it
    fold = lambda x, y, z: y - 0.550 + 0.17 * z - 0.010 * np.sin(np.arctan2(x, z) * 2 + 0.6)
    roll = groove(roll, fold, 0.006, 0.007)
    wrap = strand([(-0.082, 0.562, 0.034), (-0.050, 0.548, 0.090), (0.006, 0.528, 0.112), (0.058, 0.508, 0.094)], [0.026, 0.036, 0.037, 0.028], [0.018, 0.025, 0.028, 0.022], out=(0, 0.53, 0), steps=18, tip=0.8)
    hang = np.tile((0.12, 0.0, 1.0), (4, 1))
    end = strand([(0.044, 0.525, 0.088), (0.050, 0.480, 0.092), (0.056, 0.432, 0.095), (0.060, 0.392, 0.099)], [0.029, 0.037, 0.043, 0.046], [0.019, 0.022, 0.022, 0.021], out=hang, steps=20, tip=0.4)
    # one piece with cuts: four fat tassels
    cuts = lambda x, y, z: np.abs(np.mod((x - 0.060) / 0.024 + 0.5, 1) - 0.5) * 0.024 + smooth(0.364, 0.378, y) * 0.02
    low = strand([(0.060, 0.384, 0.1005), (0.061, 0.350, 0.1025), (0.062, 0.322, 0.104)], [0.049, 0.050, 0.051], [0.0250, 0.0235, 0.021], out=hang[:3], steps=8, tip=0.3)
    fringe = groove(low, cuts, 0.011, 0.0042)
    stripes = [band(end, y, y + 0.024, 0.005) for y in (0.402, 0.446)]
    return Item({"full": [
        Piece(roll, "primary", "cloth", 440, trunk_weights, shade=seam(fold, wide=0.007)), Piece(wrap, "primary", "cloth", 200, trunk_weights), Piece(end, "primary", "cloth", 180, trunk_weights),
        Piece(fringe, "secondary", "cloth", 220, trunk_weights, voxel=0.003, shade=seam(cuts, wide=0.005)), *[Piece(s, "secondary", "cloth", 130, trunk_weights, voxel=0.0032) for s in stripes],
    ]}, around=[everything])
