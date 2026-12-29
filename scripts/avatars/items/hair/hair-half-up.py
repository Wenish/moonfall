"""Half-up hair: long hair down the back, and the upper half pulled back into a small knot and a short tail at the back of the head."""
from kit.hair import *
from kit.cloth import loft

ROOT = np.array([0.0, 0.930, -0.262])
WAY = np.array([0.0, 0.45, -0.89]) / np.linalg.norm([0.0, 0.45, -0.89])


def build():
    mass = loft([(0.400, 0.200, 0.050, -0.180), (0.470, 0.222, 0.064, -0.170), (0.540, 0.244, 0.100, -0.140), (0.610, 0.262, 0.170, -0.080), (0.700, 0.272, 0.226, -0.030),
                 (0.800, 0.264, 0.244, -0.010), (0.900, 0.236, 0.232, -0.006), (0.985, 0.172, 0.172, -0.004), (1.032, 0.068, 0.068, -0.004)], 2.3, 0.022)
    core = mass
    mass = Field(lambda p: core(p) * (1 - 0.5 * smooth(0.86, 0.97, p[:, 1])), core.low, core.high)
    mass = grooves(mass, (100, 130, 156, 180, -156, -130, -100), deep=0.013, wide=4.4, top=0.84, full=0.70, tips=0.030)
    mass = cut(mass, pillow((0, 0.60, 0.25), (0.190, 0.330, 0.240), 2.7), k=0.030)
    frame_ = strand([on_head(8, 76, 0.020), on_head(22, 56, 0.034), on_head(44, 36, 0.040), on_head(64, 12, 0.044), on_head(72, -14, 0.044), (0.234, 0.620, 0.082), (0.230, 0.540, 0.072)],
                    [0.030, 0.050, 0.054, 0.050, 0.046, 0.042, 0.032], [0.018, 0.026, 0.028, 0.030, 0.030, 0.028, 0.022], out=HEAD, steps=26, tip=0.9)
    whole = fuse(mass, pair(frame_, k=0.003), k=0.034)
    line = lambda x, y, z: -0.012 * np.exp(-(x / 0.010) ** 2) * smooth(0.90, 0.95, y) * smooth(-0.10, 0.0, z)
    # the upper half is drawn back to the tie: shallow creases that meet there
    def pulled(x, y, z):
        turned = np.degrees(np.arctan2(np.abs(x), z))
        up = np.degrees(np.arctan2(y - HEAD[1], np.hypot(x, z)))
        t = smooth(60, 175, turned)
        off = np.min([np.abs(up - (start + (30 - start) * t)) for start in (52, 70)], 0)
        return -0.007 * np.exp(-(off / 3.4) ** 2) * smooth(70, 100, turned) * smooth(176, 160, turned)
    whole = cut(rough(rough(whole, line, 0.012), pulled, 0.007), grow(head, 0.0015), k=0.004)
    tail = strand([ROOT - WAY * 0.02, ROOT + WAY * 0.05 + (0, 0.02, 0), (0, 0.930, -0.350), (0, 0.840, -0.350), (0, 0.750, -0.320), (0, 0.690, -0.330)],
                  [0.036, 0.062, 0.080, 0.074, 0.050, 0.012], [0.034, 0.054, 0.064, 0.058, 0.042, 0.012], out=(0, 0.85, -0.2), steps=24, tip=0.8)
    tail = rough(tail, lambda x, y, z: -0.008 * np.exp(-((np.abs(x) - 0.026) / 0.009) ** 2) * smooth(0.70, 0.78, y), 0.008)
    tie = ring(ROOT + WAY * 0.020, 0.044, 0.021, frame(WAY, (0, 1, 0)))
    low_root = np.array([0.0, 0.740, -0.206])
    low = strand([low_root + (0, 0, 0.04), low_root + (0, -0.010, -0.050), (0, 0.660, -0.270), (0, 0.580, -0.250), (0, 0.530, -0.260)],
                 [0.036, 0.060, 0.066, 0.046, 0.012], [0.034, 0.050, 0.052, 0.040, 0.012], out=(0, 0.65, -0.2), steps=20, tip=0.8)
    return hair_item(
        [Piece(whole, "primary", "hair", 2300, hair_weights, name="hair", hidden=False), Piece(tail, "primary", "hair", 600, head_only, name="tail", hidden=False),
         Piece(tie, "secondary", "cloth", 240, head_only, voxel=0.003, name="tie", hidden=False)],
        hat=[Piece(under_hat(pressed(whole)), "primary", "hair", 1900, hair_weights, name="hair", hidden=False),
             Piece(low, "primary", "hair", 450, hair_weights, name="tail", hidden=False),
             Piece(ring(low_root + (0, -0.006, -0.030), 0.046, 0.020, frame((0, -0.2, -1), (0, 1, 0))), "secondary", "cloth", 200, head_only, voxel=0.003, name="tie", hidden=False)])
