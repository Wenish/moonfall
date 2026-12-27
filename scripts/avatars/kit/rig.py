"""Where the bones are and which of them moves a point. The same for both bodies and everything worn.

Everything is built 1 tall (the top of the bald head). `SCALE` makes it as large as the café needs, when it's packed.
"""
import numpy as np
from .field import F, smooth, v

SCALE = 0.93

ARM_LEAN = 42  # degrees the arms are modeled away from the body, so sleeves stay free of it. In the game they hang lower: ARMS_DOWN in avatarMotion.ts
SHOULDER = v(0.116, 0.488, 0.0)
_a = np.radians(ARM_LEAN)
ARM = v(np.sin(_a), -np.cos(_a), 0.05)
ARM = (ARM / np.linalg.norm(ARM)).astype(F)
"""Along the arm from the shoulder: where the elbow, the wrist and the middle of the hand are."""
ELBOW, WRIST, HAND = 0.095, 0.155, 0.192
on_arm = lambda t: SHOULDER + ARM * F(t)

HIP, KNEE, ANKLE, LEG_X = 0.292, 0.192, 0.1, 0.082
NECK = 0.565
HEAD = v(0, 0.785, 0)
EYE = v(0.090, 0.703, 0.2)

L, R = 1, -1
flip = lambda p, side: tuple(np.asarray(p, float) * (side, 1, 1))
# name, parent, where it turns
BONES = [
    ("hips", None, (0, HIP, 0)),
    ("chest", "hips", (0, 0.38, 0)),
    ("head", "chest", (0, NECK, 0)),
    *[b for n, s in (("L", L), ("R", R)) for b in (
        (f"arm{n}", "chest", flip(SHOULDER, s)), (f"fore{n}", f"arm{n}", flip(on_arm(ELBOW), s)), (f"hand{n}", f"fore{n}", flip(on_arm(HAND), s)),
        (f"thigh{n}", "hips", (s * LEG_X, HIP, 0)), (f"shin{n}", f"thigh{n}", (s * LEG_X, KNEE, 0)), (f"foot{n}", f"shin{n}", (s * LEG_X, ANKLE, 0)),
        (f"eye{n}", "head", flip(EYE, s)))],
    ("tail", "head", (0, 0.80, -0.19)),   # long hair and ponytails
    ("back", "chest", (0, 0.50, -0.12)),  # backpacks
]
INDEX = {name: i for i, (name, _, _) in enumerate(BONES)}

"""Parts of the body clothes can hide, as numbers in the file."""
REGIONS = ["head", "neck", "torso", "upperArm", "foreArm", "hand", "hip", "thigh", "shin", "foot"]


def arm_side(x, y):
    """How far past the line between trunk and arm a point is. It goes down from the shoulder, half way between the two, so legs and hems never hang on an arm."""
    return (x - 0.104 - np.maximum(0.50 - y, 0) * 0.40) * 0.93


def body_weights(p):
    """For the body and clothes: how much each bone moves each point, (n, bones)."""
    x, y, z = p[:, 0], p[:, 1], p[:, 2]
    w = np.zeros((len(p), len(BONES)), F)
    side = np.where(x >= 0, 1, -1)
    q = np.stack([np.abs(x), y, z], 1)
    along = (q - SHOULDER) @ ARM
    out = arm_side(q[:, 0], y)
    arm = smooth(-0.020, 0.028, out) * smooth(-0.075, -0.02, along + 0.02)
    arm = np.where((y > 0.6) | (y < 0.2), 0, arm)
    fore = smooth(ELBOW - 0.035, ELBOW + 0.035, along)
    hand = smooth(WRIST - 0.012, WRIST + 0.016, along)
    head = smooth(NECK - 0.03, NECK + 0.02, y) * (1 - arm)
    leg = smooth(HIP + 0.035, HIP - 0.045, y) * (1 - arm)
    shin, foot = smooth(KNEE + 0.03, KNEE - 0.03, y), smooth(ANKLE + 0.018, ANKLE - 0.018, y)
    chest = smooth(0.31, 0.43, y)
    rest = np.clip(1 - arm - head - leg, 0, 1)
    w[:, INDEX["hips"]], w[:, INDEX["chest"]], w[:, INDEX["head"]] = rest * (1 - chest), rest * chest, head
    left = smooth(-0.012, 0.012, x)
    for name, amount, mine in (("L", arm, side > 0), ("R", arm, side < 0)):
        a = amount * mine
        w[:, INDEX[f"arm{name}"]] = a * (1 - fore)
        w[:, INDEX[f"fore{name}"]] = a * fore * (1 - hand)
        w[:, INDEX[f"hand{name}"]] = a * fore * hand
    for name, s in (("L", left), ("R", 1 - left)):
        l = leg * s
        w[:, INDEX[f"thigh{name}"]] = l * (1 - shin)
        w[:, INDEX[f"shin{name}"]] = l * shin * (1 - foot)
        w[:, INDEX[f"foot{name}"]] = l * shin * foot
    return w


def all_on(bone):
    def weights(p):
        w = np.zeros((len(p), len(BONES)), F)
        w[:, INDEX[bone]] = 1
        return w
    return weights


def between(one, two, amount):
    """`amount(x, y, z)`, 0 to 1, is how much the second bone has."""
    def weights(p):
        w, t = np.zeros((len(p), len(BONES)), F), np.clip(amount(p[:, 0], p[:, 1], p[:, 2]), 0, 1)
        w[:, INDEX[one]], w[:, INDEX[two]] = 1 - t, t
        return w
    return weights


head_only = all_on("head")
"""Hair: what hangs down behind the shoulders swings a little."""
hair_weights = between("head", "tail", lambda x, y, z: smooth(0.62, 0.36, y) * 0.8)


def region_of(p):
    """Which part of the body a point of it belongs to."""
    x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]
    along = (np.stack([x, y, z], 1) - SHOULDER) @ ARM
    arm = (arm_side(x, y) > 0.0) & (y < 0.56) & (y > 0.2)
    r = np.select([arm & (along > WRIST - 0.006), arm & (along > ELBOW), arm, y > NECK + 0.02, y > 0.545, y > 0.33, y > 0.255, y > KNEE, y > ANKLE - 0.01],
                  [5, 4, 3, 0, 1, 2, 6, 7, 8], 9)
    r = np.where((r == 1) & (np.hypot(x, z) > 0.074), 2, r)  # what slopes from the neck to the shoulder
    return r.astype(np.uint8)
