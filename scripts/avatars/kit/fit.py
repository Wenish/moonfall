"""How far hair, hats and tops stand off the bare body, so the game can move what's worn over them. Scarves, backpacks, headphones,
clips and wristbands are all modeled as if on bare skin: `fitted()` in src/client/avatars.ts moves them out by these numbers."""
import numpy as np
from .body import arm, body, head, on_head
from .field import F, fuse
from .rig import ARM, HEAD, SHOULDER, WRIST, arm_weights, on_arm

"""Where a clip is modeled: to the left over the forehead, in degrees as in `on_head`. The game has the same. Hair says how far up it really goes."""
CLIP = (38, 33)


def reach(field, start, way, far=0.6):
    """How far from `start` the outside of something is that way, or None."""
    t = np.linspace(far, 0.0, 700, dtype=F)
    inside = np.flatnonzero(field(np.asarray(start, F) + np.outer(t, np.asarray(way, F)).astype(F)) < 0)
    return float(t[inside[0]]) if len(inside) else None


def over(field, bare, start, way, far=0.6):
    """How much further out it is than the body there, never less than 0."""
    mine = reach(field, start, way, far)
    return 0.0 if mine is None else max(0.0, mine - (reach(bare, start, way, far) or 0.0))


def _way(turned, up):
    a, b = np.radians(turned), np.radians(up)
    return np.array([np.sin(a) * np.cos(b), np.sin(b), np.cos(a) * np.cos(b)], F)


def _ear(field, heights=(-14, -6, 2)):
    return max(over(field, head, HEAD, _way(side * turned, up)) for side in (1, -1) for turned in (82, 90, 98) for up in heights)


def _lobe(field):
    """Where earrings hang, lower than headphones sit."""
    return _ear(field, (-32, -26, -20))


def _clip(field):
    """The lowest place over the forehead with hair all around it: how many degrees further up, and how far out from where clips are modeled."""
    near = [(0, 0), (6, 0), (-6, 0), (0, 6), (0, -6), (4, 4), (-4, 4), (4, -4), (-4, -4)]
    turned, up = CLIP
    for more in range(0, 40, 3):
        there = [reach(field, HEAD, _way(turned + a, up + more + b)) or 0.0 for a, b in near]
        bare = [reach(head, HEAD, _way(turned + a, up + more + b)) for a, b in near]
        if min(t - b for t, b in zip(there, bare)) > 0.006:
            break
    # nearly on the highest lock there, so none grows over it
    return dict(clipUp=more, clip=sorted(there)[-2] * 0.75 + there[0] * 0.25 - reach(head, HEAD, _way(turned, up)))


def measures(slot, item):
    whole = lambda key: fuse(*[p.field for p in item.meshes[key]])
    if slot == "hair":
        full = whole("full")
        return dict(lift=over(full, head, HEAD, (0, 1, 0)), ear=_ear(full), hatEar=_ear(whole("hat")), lobe=_lobe(full), hatLobe=_lobe(whole("hat")), **_clip(full))
    if slot == "headwear":
        full = whole("full")
        return dict(lift=over(full, head, HEAD, (0, 1, 0)), ear=_ear(full))
    if slot == "top":
        full = whole("full")
        sleeves = [p.field for p in item.meshes["full"] if p.weights is arm_weights]
        around = [over(full, body, (0, y, 0), (np.sin(a), 0, np.cos(a)), 0.2) for y in (0.548, 0.562) for a in np.linspace(0, 2 * np.pi, 12, endpoint=False)]
        side = np.cross(ARM, (0, 0, 1)); side = side / np.linalg.norm(side)
        return dict(
            collar=float(np.mean(around)), front=max(over(full, body, (x, y, 0), (0, 0, 1), 0.3) for x in (-0.05, 0, 0.05) for y in (0.42, 0.46, 0.50)),
            back=max(over(full, body, (x, y, 0), (0, 0, -1), 0.3) for x in (-0.05, 0, 0.05) for y in (0.34, 0.40, 0.46)),
            shoulder=over(full, body, (0.075, 0.44, 0), (0, 1, 0), 0.2), cuff=max(over(fuse(*sleeves), arm, on_arm(WRIST - 0.004), way, 0.12) for way in (side, -side, (0, 0, 1), (0, 0, -1))) if sleeves else 0.0)
    return {}
