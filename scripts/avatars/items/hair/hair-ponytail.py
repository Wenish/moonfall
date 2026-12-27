"""A high ponytail like the reference's: a fringe swept to the side in broad pointed locks, and a fat tail that rises, falls and ends in a flick."""
from kit.hair import *
from kit.rig import between

W, T = np.array([0.62, 1.0, 0.95, 0.62, 0.12]), np.array([0.65, 1.0, 0.95, 0.65, 0.20])
ROOT = np.array([-0.014, 1.006, -0.190])
UP = np.array([-0.10, 0.66, -0.74]) / np.linalg.norm([-0.10, 0.66, -0.74])


def tuft(*keys, wide=0.056, thick=0.034):
    return lock(list(keys), W * wide, T * thick, steps=20, tip=0.8)


swings = between("head", "tail", lambda x, y, z: smooth(0.25, 0.40, -z) * 0.85)


def build():
    base = cap(0.036, front=42, side=-12, nape=-35, temple=60)

    def pulled(x, y, z):
        # behind, all of it runs up to the tie
        a = np.arctan2(x, y - ROOT[1] - 0.02)
        far = np.hypot(x, y - ROOT[1])
        return -0.009 * np.exp(-(np.sin(a * 4) / 0.36) ** 2) * smooth(0.06, 0.13, far) * smooth(0.02, -0.08, z)
    base = rough(base, pulled, 0.009)
    fringe = [
        tuft((34, 74, 0.030), (18, 52, 0.052), (-2, 34, 0.054), (-20, 20, 0.046), (-31, 6, 0.044), wide=0.060),
        tuft((34, 78, 0.034), (-10, 62, 0.058), (-36, 42, 0.056), (-52, 22, 0.048), (-62, 4, 0.046), wide=0.064),
        tuft((36, 74, 0.030), (34, 52, 0.050), (24, 34, 0.050), (14, 21, 0.044), (8, 9, 0.040), wide=0.048),
        tuft((40, 74, 0.030), (52, 52, 0.048), (60, 32, 0.046), (66, 14, 0.040), (68, -2, 0.040), wide=0.056),
        tuft((78, 30, 0.028), (78, 10, 0.036), (77, -10, 0.036), (74, -28, 0.032), (69, -42, 0.040), wide=0.040, thick=0.028),
        tuft((-78, 32, 0.028), (-78, 12, 0.036), (-77, -8, 0.036), (-74, -26, 0.032), (-69, -41, 0.040), wide=0.040, thick=0.028),
    ]
    whole = fuse(base, locks(*fringe, k=0.006), k=0.014)
    whole = cut(whole, grow(head, 0.0015), k=0.004)
    tail = [
        strand([ROOT, ROOT + (-0.018, 0.088, -0.072), (-0.076, 1.080, -0.360), (-0.130, 0.925, -0.420), (-0.150, 0.755, -0.390), (-0.212, 0.635, -0.415)], [0.040, 0.080, 0.100, 0.102, 0.074, 0.010], [0.036, 0.068, 0.082, 0.082, 0.060, 0.010], out=(0.10, 0.88, -0.24), steps=30, tip=0.8),
    ]
    middle = lambda y: -0.030 - 0.120 * smooth(1.16, 0.80, y)
    creases = lambda x, y, z: -0.010 * (np.exp(-((x - middle(y) - 0.034) / 0.010) ** 2) + np.exp(-((x - middle(y) + 0.034) / 0.010) ** 2)) * smooth(0.70, 0.80, y)
    tail = rough(fuse(*tail, k=0.006), creases, 0.010)
    tie = ring(ROOT + UP * 0.022, 0.044, 0.021, frame(UP, (0, 0, 1)))
    low = strand([(0, 0.740, -0.215), (0, 0.735, -0.275), (0, 0.640, -0.320), (0, 0.530, -0.290), (0.010, 0.460, -0.310)], [0.040, 0.070, 0.082, 0.058, 0.010], [0.034, 0.056, 0.066, 0.048, 0.010], out=(0, 0.65, -0.18), steps=26, tip=0.8)
    return hair_item(
        [Piece(whole, "primary", "hair", 1900, head_only, name="hair", hidden=False), Piece(tail, "primary", "hair", 800, swings, name="tail", hidden=False),
         Piece(tie, "secondary", "cloth", 240, head_only, voxel=0.003, name="tie", hidden=False)],
        # a closed hat pushes the tail down to the nape
        hat=[Piece(under_hat(whole), "primary", "hair", 1500, head_only, name="hair", hidden=False), Piece(low, "primary", "hair", 500, hair_weights, name="tail", hidden=False)])
