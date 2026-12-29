"""Curtain bangs on shoulder-length hair: parted in the middle, two soft curtains sweep out over the forehead to the cheekbones, and the ends flick out at the shoulders."""
from kit.hair import *
from kit.cloth import loft


def build():
    mass = loft([(0.490, 0.262, 0.110, -0.120), (0.540, 0.262, 0.150, -0.090), (0.610, 0.270, 0.200, -0.050), (0.700, 0.276, 0.240, -0.020), (0.800, 0.268, 0.250, -0.010),
                 (0.900, 0.240, 0.236, -0.006), (0.985, 0.176, 0.176, -0.004), (1.036, 0.070, 0.070, -0.004)], 2.3, 0.022)
    curtain = mass
    mass = Field(lambda p: curtain(p) * (1 - 0.5 * smooth(0.86, 0.97, p[:, 1])), curtain.low, curtain.high)
    # the ends turn out at the shoulders
    mass = bent(mass, lambda x, y, z: (x / (1 + 0.10 * smooth(0.60, 0.49, y)), y, z), 0.04)
    mass = grooves(mass, (96, 128, 158, -158, -128, -96), deep=0.013, wide=4.6, top=0.95, full=0.74, tips=0.024)
    mass = cut(mass, pillow((0, 0.60, 0.25), (0.190, 0.330, 0.240), 2.7), k=0.030)
    # the curtains: from the parting down over the forehead and out to the cheekbones
    bang = strand([on_head(6, 80, 0.020), on_head(12, 60, 0.036), on_head(22, 42, 0.044), on_head(36, 28, 0.046), on_head(52, 16, 0.046), on_head(64, 4, 0.046), on_head(70, -6, 0.050)],
                  [0.040, 0.066, 0.070, 0.066, 0.056, 0.042, 0.014], [0.020, 0.028, 0.030, 0.030, 0.028, 0.024, 0.012], out=HEAD, steps=28, tip=0.8)
    upper = strand([on_head(30, 80, 0.016), on_head(46, 62, 0.032), on_head(60, 44, 0.038), on_head(70, 26, 0.040), on_head(76, 10, 0.040)],
                   [0.030, 0.050, 0.052, 0.046, 0.020], [0.016, 0.024, 0.026, 0.026, 0.016], out=HEAD, steps=20, tip=0.8)
    side = strand([on_head(66, 36, 0.022), on_head(74, 12, 0.040), on_head(76, -12, 0.044), (0.236, 0.640, 0.072), (0.236, 0.565, 0.060), (0.242, 0.515, 0.046)],
                  [0.040, 0.050, 0.052, 0.050, 0.046, 0.034], [0.022, 0.030, 0.032, 0.032, 0.030, 0.024], out=HEAD, steps=24, tip=0.9)
    whole = fuse(mass, pair(locks(bang, upper, side, k=0.010), k=0.006), k=0.034)
    line = lambda x, y, z: -0.012 * np.exp(-(x / 0.009) ** 2) * smooth(0.90, 0.95, y) * smooth(-0.12, -0.02, z)
    whole = cut(rough(whole, line, 0.012), grow(head, 0.0015), k=0.004)
    return hair_item([Piece(whole, "primary", "hair", 3000, hair_weights, name="hair", hidden=False)])
