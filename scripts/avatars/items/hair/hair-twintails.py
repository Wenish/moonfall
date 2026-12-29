"""Twintails: two fat tails tied high at the sides, swinging out and down past the shoulders, with a middle part and soft bangs."""
from kit.hair import *

ROOT = np.array([0.222, 0.900, -0.120])
WAY = np.array([0.90, 0.30, -0.32]) / np.linalg.norm([0.90, 0.30, -0.32])
LINE = np.array([ROOT, ROOT + (0.050, 0.010, -0.024), (0.300, 0.820, -0.170), (0.312, 0.700, -0.180), (0.304, 0.580, -0.180), (0.326, 0.490, -0.170)])


def tail(line, size=1.0):
    line = np.asarray(line, float)
    wide = np.array([0.034, 0.062, 0.078, 0.076, 0.058, 0.012]) * size
    thick = np.array([0.032, 0.056, 0.068, 0.066, 0.050, 0.012]) * size
    body = strand(line, wide, thick, out=np.tile([0.3, 0.0, 1.0], (len(line), 1)), steps=28, tip=0.8)
    order = np.argsort(line[:, 1])
    ys, xs = line[order, 1], line[order, 0]

    def creases(x, y, z):
        mid = np.interp(y, ys, xs)
        return -0.009 * np.exp(-((x - mid - 0.022) / 0.010) ** 2) * smooth(line[1, 1], line[2, 1], y) * smooth(line[-1, 1], line[-2, 1], y)
    return rough(body, creases, 0.009)


def build():
    base = cap(0.038, front=28, side=-12, nape=-36, temple=60)

    def pulled(x, y, z):
        a = np.arctan2(y - ROOT[1], z - ROOT[2])
        far = np.hypot(y - ROOT[1], z - ROOT[2])
        return -0.009 * np.exp(-(np.sin(a * 4) / 0.34) ** 2) * smooth(0.06, 0.12, far) * smooth(0.02, 0.08, np.abs(x))
    base = rough(base, pulled, 0.009)
    parting = lambda x, y, z: -0.016 * np.exp(-(x / 0.011) ** 2) * smooth(0.66, 0.76, y)
    base = rough(base, parting, 0.016)
    bang = lock([(4, 70, 0.024), (10, 52, 0.044), (20, 36, 0.048), (34, 24, 0.044), (48, 14, 0.040)], [0.040, 0.062, 0.064, 0.052, 0.020], [0.020, 0.030, 0.030, 0.026, 0.014], tip=0.8)
    outer = lock([(20, 78, 0.024), (36, 62, 0.044), (50, 44, 0.046), (60, 26, 0.042), (66, 10, 0.038)], [0.036, 0.056, 0.056, 0.046, 0.018], [0.020, 0.028, 0.030, 0.026, 0.014], tip=0.8)
    cheek = strand([on_head(68, 30, 0.026), on_head(73, 8, 0.040), on_head(74, -14, 0.042), on_head(72, -32, 0.040), on_head(68, -44, 0.050)],
                   [0.034, 0.042, 0.040, 0.032, 0.012], [0.022, 0.030, 0.030, 0.024, 0.012], out=HEAD, steps=20, tip=0.8)
    whole = fuse(base, pair(locks(bang, outer, cheek, k=0.006), k=0.004), k=0.014)
    whole = cut(whole, grow(head, 0.0015), k=0.004)
    tie = ring(ROOT + WAY * 0.030, 0.042, 0.021, frame(WAY, (0, 0, 1)))
    # a closed hat moves the ties down behind the ears
    low = np.array([(0.190, 0.720, -0.170), (0.250, 0.700, -0.200), (0.300, 0.620, -0.215), (0.312, 0.530, -0.210), (0.306, 0.450, -0.200), (0.326, 0.390, -0.195)])
    low_way = low[1] - low[0]
    return hair_item(
        [Piece(whole, "primary", "hair", 1700, head_only, name="hair", hidden=False), Piece(pair(tail(LINE)), "primary", "hair", 1100, hair_weights, name="tails", hidden=False),
         Piece(pair(tie), "secondary", "cloth", 320, head_only, voxel=0.003, name="ties", hidden=False)],
        hat=[Piece(cut(under_hat(pressed(whole)), grow(head, 0.0015), k=0.003), "primary", "hair", 1500, head_only, name="hair", hidden=False),
             Piece(pair(tail(low, 0.9)), "primary", "hair", 900, hair_weights, name="tails", hidden=False),
             Piece(pair(ring(low[0] + low_way * 0.45, 0.040, 0.020, frame(low_way, (0, 0, 1)))), "secondary", "cloth", 280, head_only, voxel=0.003, name="ties", hidden=False)])
