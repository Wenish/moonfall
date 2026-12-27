"""Two sizes too large: shoulders that drop onto the arms, sleeves past the elbows, and a ringed planet over the whole chest."""
from kit.cloth import *

HEM, END = 0.272, 0.134


def planet(r=0.050, a=0.098, b=0.030, wide=0.0105, gap=0.0075):
    """A ball with a ring around it: the ring passes in front below and behind above."""
    oval = lambda a, b: outline([(a * np.cos(t), b * np.sin(t)) for t in np.linspace(0, 2 * np.pi, 40, endpoint=False)])
    out, inner = oval(a, b), oval(a - wide * 1.5, b - wide)

    def f(x, y):
        ball_, ring_ = np.hypot(x, y) - F(r), np.maximum(out(x, y), -inner(x, y))
        front = np.maximum(ring_, y - F(0.0))
        behind = np.maximum(ring_, -(ball_ - F(gap)))
        return np.minimum(np.maximum(ball_, -(front - F(gap))), np.where(y < 0, ring_, behind))
    f.low, f.high = v(-a, -r), v(a, r)
    return f


def build():
    trunk_ = loft([(HEM, 0.174, 0.140), (HEM + 0.05, 0.171, 0.138), (0.40, 0.156, 0.126), (0.460, 0.140, 0.108), (0.500, 0.124, 0.094), (0.530, 0.094, 0.080), (0.556, 0.066, 0.064)], 2.6, 0.016)
    trunk_ = groove(trunk_, hem_line(HEM, 0.024), 0.004, 0.005)
    whole = tube_on_arm([(-0.012, 0.056), (0.040, 0.074), (END - 0.03, 0.090), (END, 0.092)], 0.98, 0.013)
    arm_ = cut(whole, tube_on_arm([(END - 0.026, 0.074), (END + 0.03, 0.077)], 0.98, 0.006), k=0.006)
    arm_ = groove(arm_, sleeve_line(END, 0.024), 0.004, 0.005)
    print_ = on_surface(trunk_, planet(), (0, 0.412), 0.0085, turned=18)
    return Item({"full": [
        Piece(trunk_, "primary", "cloth", 860, trunk_weights, shade=seam(hem_line(HEM, 0.024)), name="trunk"), *sides(arm_, tris=380, shade=seam(sleeve_line(END, 0.024))),
        Piece(collar(0.548, 0.070, 0.016, 10), "primary", "cloth", 260, trunk_weights), Piece(print_, "secondary", "rubber", 760, trunk_weights, voxel=0.0026),
    ]}, hides=TOP_HIDES, around=[everything])
