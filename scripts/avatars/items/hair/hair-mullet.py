"""A mullet: short choppy tufts in front and over the ears, and a long shaggy back that falls to the shoulders and flicks out."""
from kit.hair import *
from kit.cloth import loft

W, T = np.array([0.60, 1.0, 0.95, 0.62, 0.12]), np.array([0.65, 1.0, 0.95, 0.66, 0.18])


def tuft(*keys, wide=0.062, thick=0.036):
    return lock(list(keys), W * wide, T * thick, steps=18, tip=0.8)


def back_lock(x, low, wide=0.060):
    """One long lock down the back, its end turning out."""
    s = np.sign(x)
    points = [(x * 0.50, 0.990, -0.130), (x * 0.90, 0.890, -0.226), (x * 1.04, 0.750, -0.262), (x * 1.00, 0.620, -0.256), (x * 0.98, low + 0.06, -0.250), (x * 1.04 + s * 0.014, low, -0.280)]
    outs = [(0, 0.6, -0.8), (0, 0.2, -1), (0, 0, -1), (0, 0, -1), (0, 0.1, -1), (0, 0.4, -1)]
    return strand(points, [wide * 0.6, wide, wide, wide, wide * 0.84, 0.022], [0.020, 0.034, 0.040, 0.040, 0.034, 0.018], out=outs, steps=26, tip=0.8)


def build():
    base = cap(0.046, front=32, side=6, nape=-36, temple=60)
    front = [
        tuft((30, 76, 0.030), (14, 56, 0.058), (-4, 36, 0.060), (-20, 20, 0.052), (-30, 11, 0.054), wide=0.068),
        tuft((20, 80, 0.032), (-14, 62, 0.060), (-38, 42, 0.060), (-54, 24, 0.052), (-62, 12, 0.056), wide=0.066),
        tuft((36, 74, 0.030), (34, 54, 0.056), (26, 34, 0.056), (18, 20, 0.050), (12, 12, 0.052), wide=0.060),
        tuft((44, 72, 0.030), (54, 52, 0.054), (60, 32, 0.054), (64, 16, 0.046), (66, 6, 0.050), wide=0.058),
        tuft((-50, 70, 0.030), (-64, 50, 0.054), (-72, 30, 0.052), (-76, 14, 0.044), (-78, 4, 0.050), wide=0.056),
        # fills the gap between the bangs
        tuft((10, 70, 0.026), (-10, 54, 0.046), (-26, 40, 0.048), (-38, 28, 0.042), (-46, 20, 0.040), wide=0.060, thick=0.030),
        tuft((40, 70, 0.026), (44, 52, 0.046), (44, 36, 0.048), (42, 24, 0.042), (40, 16, 0.040), wide=0.056, thick=0.030),
    ]
    sides = [tuft((s * 80, 70, 0.030), (s * 86, 50, 0.056), (s * 92, 30, 0.056), (s * 98, 14, 0.050), (s * 104, 4, 0.062), wide=0.062) for s in (1, -1)]
    sides += [tuft((s * 110, 64, 0.030), (s * 116, 44, 0.056), (s * 122, 24, 0.056), (s * 128, 6, 0.052), (s * 134, -6, 0.064), wide=0.060) for s in (1, -1)]
    # the crown is pushed up and back
    top = [tuft((s * 30, 70, 0.030), (s * 40, 82, 0.054), (s * 140, 80, 0.058), (s * 150, 64, 0.054), (s * 154, 50, 0.056), wide=0.070, thick=0.036) for s in (1, -1)]
    crown = both(ball(HEAD + v(0, 0.040, -0.020), (0.252, 0.244, 0.230)), half((0, 0.80, 0.02), (0, -0.8, 0.6)), k=0.05)
    mass = loft([(0.480, 0.120, 0.044, -0.236), (0.550, 0.150, 0.058, -0.222), (0.630, 0.176, 0.090, -0.180), (0.720, 0.196, 0.136, -0.120), (0.840, 0.196, 0.146, -0.100), (0.950, 0.140, 0.120, -0.090), (1.000, 0.050, 0.050, -0.090)], 2.3, 0.022)
    long = [back_lock(x, low, w) for x, low, w in ((0.0, 0.420, 0.064), (0.082, 0.446, 0.060), (-0.082, 0.436, 0.060), (0.150, 0.500, 0.052), (-0.150, 0.490, 0.052))]
    whole = fuse(fuse(base, mass, crown, k=0.03), locks(*front, *sides, *top, *long, k=0.008), k=0.016)
    whole = cut(whole, grow(head, 0.0015), k=0.003)
    # under a hat the short hair lies flat, and the long back hangs on as it is
    flat = cut(under_hat(pressed(fuse(base, locks(*front, *sides, k=0.008), k=0.016))), grow(head, 0.0015), k=0.003)
    hanging = fuse(mass, locks(*long, k=0.008), k=0.016)
    squeezed = pressed(hanging)
    blend = Field(lambda p: (lambda t: squeezed(p) * t + hanging(p) * (1 - t))(smooth(0.70, 0.80, p[:, 1])), hanging.low, hanging.high)
    back = cut(under_hat(blend), grow(head, 0.0015), k=0.003)
    return hair_item([Piece(whole, "primary", "hair", 3000, hair_weights, name="hair", hidden=False)],
                     hat=[Piece(flat, "primary", "hair", 1200, head_only, name="hair", hidden=False), Piece(back, "primary", "hair", 1200, hair_weights, name="back", hidden=False)])
