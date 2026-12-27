"""Where the bones are and which of them moves a point. The same for both bodies and everything worn.

Everything is built 1 tall (the top of the bald head). `SCALE` makes it as large as the café needs, when it's packed.
"""
import numpy as np
from .field import F, smooth, v

SCALE = 0.93

ARM_LEAN = 29  # degrees the arms hang away from the body
SHOULDER = v(0.112, 0.486, 0.0)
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
    ("hem", "hips", (0, 0.27, 0)),        # the lower half of tops: it lies over the thighs when they sit and swings out when they walk
]
INDEX = {name: i for i, (name, _, _) in enumerate(BONES)}

"""Parts of the body clothes can hide, as numbers in the file."""
REGIONS = ["head", "neck", "torso", "upperArm", "foreArm", "hand", "hip", "thigh", "shin", "foot"]


def body_weights(p):
    """For the trunk and legs, and everything on them: how much each bone moves each point, (n, bones). Arms never pull on it."""
    x, y = p[:, 0], p[:, 1]
    w = np.zeros((len(p), len(BONES)), F)
    head = smooth(NECK - 0.03, NECK + 0.02, y)
    leg = smooth(HIP + 0.035, HIP - 0.045, y)
    chest = smooth(0.31, 0.43, y)
    rest = np.clip(1 - head - leg, 0, 1)
    w[:, INDEX["hips"]], w[:, INDEX["chest"]], w[:, INDEX["head"]] = rest * (1 - chest), rest * chest, head
    left = smooth(-0.012, 0.012, x)
    for name, s in (("L", left), ("R", 1 - left)):
        _leg(w, name, leg * s, y)
    return w


def trunk_weights(p):
    """For tops: they hang from the chest, and below that follow the hem, never the legs."""
    y = p[:, 1]
    w = np.zeros((len(p), len(BONES)), F)
    head, chest = smooth(NECK - 0.01, NECK + 0.04, y) * 0.5, smooth(0.28, 0.42, y)
    w[:, INDEX["hem"]], w[:, INDEX["chest"]], w[:, INDEX["head"]] = (1 - chest), chest * (1 - head), chest * head
    return w


def _leg(w, name, amount, y):
    shin, foot = smooth(KNEE + 0.03, KNEE - 0.03, y), smooth(ANKLE + 0.018, ANKLE - 0.018, y)
    w[:, INDEX[f"thigh{name}"]], w[:, INDEX[f"shin{name}"]], w[:, INDEX[f"foot{name}"]] = amount * (1 - shin), amount * shin * (1 - foot), amount * shin * foot


def leg_weights(p):
    """For one leg of pants: all of it follows its leg, so the two can touch without sticking together."""
    w = np.zeros((len(p), len(BONES)), F)
    left = p[:, 0].mean() > 0
    y = p[:, 1]
    hips = smooth(HIP - 0.01, HIP + 0.04, y)
    _leg(w, "L" if left else "R", 1 - hips, np.maximum(y, ANKLE + 0.03))
    w[:, INDEX["hips"]] = hips
    return w


def along_arm(p):
    return (np.stack([np.abs(p[:, 0]), p[:, 1], p[:, 2]], 1) - SHOULDER) @ ARM


def arm_weights(p):
    """For arms and sleeves: they turn in the shoulder like a doll's."""
    w, along = np.zeros((len(p), len(BONES)), F), along_arm(p)
    fore, hand = smooth(ELBOW - 0.035, ELBOW + 0.035, along), smooth(WRIST - 0.012, WRIST + 0.016, along)
    for name, mine in (("L", p[:, 0] > 0), ("R", p[:, 0] <= 0)):
        w[:, INDEX[f"arm{name}"]], w[:, INDEX[f"fore{name}"]], w[:, INDEX[f"hand{name}"]] = mine * (1 - fore), mine * fore * (1 - hand), mine * fore * hand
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


def region_of(p, arms=False):
    """Which part of the body a point of it belongs to."""
    if arms:
        along = along_arm(p)
        return np.select([along > WRIST - 0.008, along > ELBOW], [5, 4], 3).astype(np.uint8)
    x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]
    r = np.select([y > NECK + 0.02, y > 0.552, y > 0.33, y > 0.255, y > KNEE, y > ANKLE - 0.01], [0, 1, 2, 6, 7, 8], 9)
    return np.where((r == 1) & (np.hypot(x, z) > 0.064), 2, r).astype(np.uint8)  # what slopes from the neck to the shoulder
