"""Two plump hearts around the eyes."""
from _shared import *


def heart(w, h, steps=72):
    t = np.linspace(0, 2 * np.pi, steps, endpoint=False)
    x = 16 * np.sin(t) ** 3 / 16
    y = 13 * np.cos(t) - 5 * np.cos(2 * t) - 2 * np.cos(3 * t) - np.cos(4 * t)
    y = (y - (y.max() + y.min()) / 2) / ((y.max() - y.min()) / 2)
    # fuller below and a shallower dip above, so the eye stays inside
    x = x * (1 + 0.45 * np.clip(-y, 0, 1))
    y = np.where(y > 0, y + 0.22 * np.exp(-(x / 0.30) ** 2), y)
    return np.stack([x * w, y * h], 1)


def build():
    w, h, x, y = 0.070, 0.072, X + 0.008, Y - 0.004
    shape = heart(w, h)
    rims = place(rim(shape, 0.0082), x, y)
    # where the heart is widest, outside and inside
    outer, inner = shape[np.argmax(shape[:, 0])], shape[np.argmin(shape[:, 0])]
    arm_ = temple((x + outer[0] - 0.002, y + outer[1], Z - 0.009), 0.0078)
    return glasses(fuse(pair(fuse(rims, arm_, k=0.006)), bridge(x + inner[0] + 0.002, y + inner[1], 0.0080), k=0.006), 880, "vinyl")
