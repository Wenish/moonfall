"""What several tops share: openings in front, points on their front, and collars that stay open."""
from kit.cloth import *


def front_cut(points, r=0.004):
    """Takes this outline out of the front of something."""
    flat = outline(points, r)
    return Field(lambda p: np.maximum(flat(p[:, 0], p[:, 1]), F(0.012) - p[:, 2]), v(*flat.low, 0), v(*flat.high, 0.3))


def front(field, x, y, out=0.0):
    """The point on the front of something at (x, y)."""
    z = np.linspace(0.25, 0, 600, dtype=F)
    inside = np.flatnonzero(field(np.stack([np.full(600, x, F), np.full(600, y, F), z], 1)) < 0)
    return (x, y, float(z[inside[0]]) + out)


def around(field, turned, y):
    """The point on the outside of something, `turned` degrees around it: 0 in front, 90 at +x, 180 behind."""
    a = np.radians(turned)
    t = np.linspace(0.3, 0, 600, dtype=F)
    p = np.stack([t * np.sin(a), np.full(600, y, F), t * np.cos(a)], 1).astype(F)
    return tuple(float(c) for c in p[np.flatnonzero(field(p) < 0)[0]])


def facing(field, points):
    """Which way the surface looks at each of these points."""
    p = np.asarray(points, F)
    g = np.stack([field(p + d) - field(p - d) for d in np.eye(3, dtype=F) * F(0.002)], 1)
    return g / np.maximum(np.linalg.norm(g, axis=1, keepdims=True), 1e-9)


def open_collar(whole, edge, y=0.546, wide=0.018, thick=0.013, out=0.003, rise=0.0, back=0.006, lean=0.3, stand=0.0, sizes=None, tip=0.6, steps=64, tail=()):
    """A collar that goes around the back of the neck and ends on both edges of an opening.

    `edge` is the line it follows along the left edge of the opening, as (x, y), from where it ends up to where it turns around the neck.
    Around the neck it lies on `whole` at height `y`, lifted by `rise` and `back` more behind. `wide` is half its width across,
    `thick` half how far it stands out, `lean` tilts its face up around the neck, `stand` (0 to 1) turns it upright all along.
    `sizes` scales its width at each point of `edge`.
    `tail` carries the left end on down the front, as (x, y) from the lowest up.
    """
    sizes = [1.0] * len(edge) if sizes is None else list(sizes)
    last = front(whole, *edge[-1])
    start = np.degrees(np.arctan2(last[0], last[2]))
    turns = np.linspace(start, 180, 6)[1:]
    neck = [around(whole, t, y) for t in turns]
    half_ = [front(whole, *q) for q in edge] + neck
    n = facing(whole, half_)
    # how far around the neck each point is
    on_neck = np.array([float(smooth(edge[-1][1] - 0.04, edge[-1][1] + 0.01, q[1])) for q in edge] + [1.0] * len(neck))
    behind = np.array([0.0] * len(edge) + [float(smooth(start, 180, t)) for t in turns])
    face = n + np.outer(on_neck * lean, (0, 1, 0))
    if stand:
        level = np.asarray(half_) * (1, 0, 1)
        level /= np.maximum(np.linalg.norm(level, axis=1, keepdims=True), 1e-9)
        face = face * (1 - stand) + level * stand
    face /= np.linalg.norm(face, axis=1, keepdims=True)
    pts = np.asarray(half_) + n * out + np.outer(on_neck * rise + behind * back, (0, 1, 0))
    scale = np.array(sizes + [1.0] * len(neck))
    other = pts[:-1][::-1] * (-1, 1, 1)
    line = np.vstack([pts, other])
    faces = np.vstack([face, face[:-1][::-1] * (-1, 1, 1)])
    scales = np.concatenate([scale, scale[:-1][::-1]])
    if len(tail):
        more = [front(whole, *q) for q in tail]
        m = facing(whole, more)
        line = np.vstack([np.asarray(more) + m * out, line])
        faces = np.vstack([m, faces])
        scales = np.concatenate([np.ones(len(more)), scales])
    return strand(line, wide * scales, np.minimum(thick, wide * scales), out=faces, steps=steps, tip=tip)
