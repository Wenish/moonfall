"""Long straight hair: a sleek curtain down the back with a blunt end, parted in the middle, and two locks that frame the face."""
from kit.hair import *
from kit.cloth import loft


def build():
    mass = loft([(0.362, 0.212, 0.048, -0.186), (0.440, 0.226, 0.058, -0.178), (0.520, 0.244, 0.090, -0.148), (0.600, 0.264, 0.164, -0.086), (0.690, 0.276, 0.224, -0.032),
                 (0.800, 0.268, 0.248, -0.010), (0.900, 0.240, 0.236, -0.006), (0.985, 0.176, 0.176, -0.004), (1.036, 0.070, 0.070, -0.004)], 2.3, 0.022)
    # the crown slopes so much that its distance comes out too large, and the mesh gets a hole there
    curtain = mass
    mass = Field(lambda p: curtain(p) * (1 - 0.5 * smooth(0.86, 0.97, p[:, 1])), curtain.low, curtain.high)
    mass = grooves(mass, (92, 124, 148, 169, -169, -148, -124, -92), deep=0.013, wide=4.0, top=0.95, full=0.74, tips=0.018)
    window = pillow((0, 0.60, 0.25), (0.190, 0.330, 0.240), 2.7)
    mass = cut(mass, window, k=0.030)
    front = strand([on_head(6, 80, 0.024), on_head(17, 58, 0.036), on_head(39, 38, 0.042), on_head(62, 14, 0.044), on_head(71, -12, 0.044), (0.232, 0.620, 0.086), (0.226, 0.520, 0.074)],
                   [0.036, 0.062, 0.068, 0.058, 0.050, 0.046, 0.040], [0.020, 0.030, 0.032, 0.032, 0.030, 0.028, 0.024], out=HEAD, steps=28, tip=0.8)
    whole = fuse(mass, pair(front, k=0.003), k=0.034)
    line = lambda x, y, z: -0.015 * np.exp(-(x / 0.010) ** 2) * smooth(0.88, 0.94, y) * smooth(-0.16, -0.06, z)
    whole = cut(rough(whole, line, 0.015), grow(head, 0.0015), k=0.004)
    return hair_item([Piece(whole, "primary", "hair", 3000, hair_weights, name="hair", hidden=False)])
