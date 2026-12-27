"""The body everything is worn on. Clothes and hair are measured from these shapes, so they fit."""
import numpy as np
from .field import *
from .rig import ARM, ELBOW, HAND, HEAD, HIP, LEG_X, SHOULDER, WRIST, on_arm

HEAD_R = (0.224, 0.213, 0.200)


def _head():
    base = pillow((0, 0, 0), HEAD_R, 3.1)

    def warp(x, y, z):
        # cheeks a little wider than the top, a flat face, a soft chin
        wide = 1 + 0.05 * smooth(0.10, -0.10, y)
        front = np.where(z > 0, 1.0 - 0.02 * smooth(0.0, 0.2, z), 1.03)
        return x / wide, y, z / front
    return move(bent(base, warp, 0.012), HEAD)


head = _head()


def on_head(turned, up, out=0.0):
    """A point on the head: `turned` in degrees around it, 0 is the face, 90 its left, 180 the back. `up` is 0 at the middle, 90 on top."""
    a, b = np.radians(turned), np.radians(up)
    ray = np.array([np.sin(a) * np.cos(b), np.sin(b), np.cos(a) * np.cos(b)], F)
    t = 0.2
    for _ in range(12):
        t -= float(head((HEAD + ray * t)[None])[0])
    return HEAD + ray * (t + out)


neck = rod((0, 0.50, -0.004), (0, 0.60, -0.004), 0.052)
torso = fuse(pillow((0, 0.425, 0), (0.112, 0.135, 0.088), 2.5), pillow((0, 0.325, 0), (0.112, 0.075, 0.092), 2.6), k=0.05)
arm = fuse(rod(SHOULDER - ARM * 0.012, on_arm(ELBOW), 0.040, 0.036), rod(on_arm(ELBOW), on_arm(WRIST), 0.036, 0.040), k=0.01)
hand = fuse(move(pillow((0, 0, 0), (0.052, 0.060, 0.056), 2.25), on_arm(HAND + 0.002), frame(-ARM, (0, 0, 1))),
            rod(on_arm(HAND - 0.018) + v(-0.018, 0.006, 0.030), on_arm(HAND + 0.006) + v(-0.022, 0.004, 0.040), 0.018), k=0.034)
leg = fuse(rod((LEG_X * 0.92, 0.30, 0), (LEG_X, 0.19, 0), 0.066, 0.054), rod((LEG_X, 0.19, 0), (LEG_X, 0.07, 0), 0.054, 0.046), k=0.01)
foot = pillow((LEG_X + 0.004, 0.036, 0.022), (0.050, 0.038, 0.074), 2.5)
arms = pair(fuse(arm, hand, k=0.03))
legs = pair(fuse(leg, foot, k=0.03), k=0.012)
trunk = fuse(torso, neck, pair(ball(SHOULDER - v(0.018, 0.004, 0), 0.040)), k=0.05)
body = fuse(trunk, arms, legs, k=0.03)
"""What clothes shade against."""
everything = fuse(body, head)

"""Closed hats sit with their band here: a plane that rises to the front."""
HAT_Y, HAT_TILT = 0.868, 9
_n = np.array([0, np.cos(np.radians(HAT_TILT)), -np.sin(np.radians(HAT_TILT))], F)
over_hat_line = lambda p: (p - v(0, HAT_Y, 0)) @ _n


def pressed(hair, by=0.8):
    """What a hat does to thick hair: the same locks, flat on the head. Only cut off at the band, they'd leave a ledge below it."""
    def f(p):
        q = p - HEAD
        return hair(p + q / np.maximum(np.linalg.norm(q, axis=1, keepdims=True), 1e-6) * np.clip(head(p), 0, 0.2)[:, None] * F(by)) / F(1 + by * 0.6)
    return Field(f, hair.low, hair.high)


def under_hat(hair, room=0.010):
    """What's left of hair under a closed hat: flat on the head above the band, all of it a little below."""
    def f(p):
        up = over_hat_line(p)
        most = F(room) + smooth(0.004, -0.085, up) * F(0.16)
        return np.maximum(hair(p), head(p) - most)
    return Field(f, hair.low, np.minimum(hair.high, head.high + 0.02))
