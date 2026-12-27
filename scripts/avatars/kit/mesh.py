"""From distance fields to the file the game reads: meshes each piece, takes triangles away, puts the points that are left back
on the exact surface, and works out normals, shading and bones from the fields."""
import gzip, json
from dataclasses import dataclass, field as dc
from typing import Callable
import bpy, openvdb
import numpy as np
from .field import F, Field
from .rig import BONES, REGIONS, SCALE, body_weights, region_of

"""What a point is painted with: the first five are colors the wearer picks, the others are fixed. The same list is in src/client/avatarFile.ts."""
PAINTS = ["skin", "primary", "secondary", "accent", "detail", "ink", "white", "mouth", "tongue", "gold", "silver", "glass", "cyan", "warm", "brow", "leaf", "wood", "dark"]
"""What it's made of."""
FINISHES = ["skin", "hair", "cloth", "rubber", "vinyl", "metal", "eye", "glass", "glow"]


@dataclass
class Piece:
    field: Field
    paint: str = "primary"
    finish: str = "cloth"
    tris: int = 400
    weights: Callable = body_weights
    shade: Callable | None = None     # (x, y, z) -> 0 to 1: painted darker, for folds and seams
    region: str = ""                  # only the body: "body" or "arms", whose parts can be hidden
    voxel: float = 0.0042
    hidden: bool = True               # leave out what lies inside other pieces
    name: str = ""


@dataclass
class Item:
    """`meshes` has "full", and hair also has "hat": what's left of it under a closed hat."""
    meshes: dict[str, list[Piece]]
    hides: list[str] = dc(default_factory=list)
    about: dict = dc(default_factory=dict)    # more for the game: see avatarFile.ts
    around: list[Field] = dc(default_factory=list)  # what else throws shade on it


def sample(f: Field, h: float):
    """The field on a grid, worked out only where the surface is."""
    n = 8
    low = f.low - h * 3
    cells = np.ceil((f.high + h * 3 - low) / (h * n)).astype(int)
    grid = np.stack(np.meshgrid(*[np.arange(c) for c in cells], indexing="ij"), -1).reshape(-1, 3)
    d = f((low + (grid + 0.5) * h * n).astype(F))
    size = h * n
    out = np.empty(tuple(cells * n), F)
    signs = np.where(d > 0, 3 * h, -3 * h).astype(F).reshape(tuple(cells))
    out[:] = np.repeat(np.repeat(np.repeat(signs, n, 0), n, 1), n, 2)
    near = grid[np.abs(d) < size * 1.2]  # half a cell's diagonal is 0.87: the rest is for fields that aren't exact
    local = np.stack(np.meshgrid(*[np.arange(n)] * 3, indexing="ij"), -1).reshape(-1, 3)
    # neighbours together, so each block only meets the shapes around it
    side = near // 3
    near = near[np.lexsort((side[:, 2], side[:, 1], side[:, 0]))]
    _, starts = np.unique(side[np.lexsort((side[:, 2], side[:, 1], side[:, 0]))], axis=0, return_index=True)
    for part in np.split(near, np.sort(starts)[1:]):
        if not len(part):
            continue
        at = (part[:, None, :] * n + local[None]).reshape(-1, 3)
        out[at[:, 0], at[:, 1], at[:, 2]] = np.clip(f((low + at * h).astype(F)), -3 * h, 3 * h)
    return out, low


def gradient(f, p, e=0.0016):
    g = np.stack([f(p + d) - f(p - d) for d in np.eye(3, dtype=F) * F(e)], 1)
    return g / np.maximum(np.linalg.norm(g, axis=1, keepdims=True), 1e-9)


def fewer(points, faces, wanted):
    """Takes triangles away where they matter least."""
    mesh = bpy.data.meshes.new("m")
    mesh.vertices.add(len(points)); mesh.loops.add(faces.size); mesh.polygons.add(len(faces))
    mesh.vertices.foreach_set("co", points.astype(F).ravel()); mesh.loops.foreach_set("vertex_index", faces.astype(np.int32).ravel())
    mesh.polygons.foreach_set("loop_start", np.arange(0, faces.size, 4, dtype=np.int32))
    mesh.update(calc_edges=True)
    thing = bpy.data.objects.new("m", mesh)
    bpy.context.scene.collection.objects.link(thing)
    count = len(faces) * 2
    way = thing.modifiers.new("d", "DECIMATE")
    way.ratio, way.use_collapse_triangulate = min(1, wanted / count), True
    done = thing.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    done.calc_loop_triangles()
    p, t = np.empty(len(done.vertices) * 3, F), np.empty(len(done.loop_triangles) * 3, np.int32)
    done.vertices.foreach_get("co", p); done.loop_triangles.foreach_get("vertices", t)
    bpy.data.objects.remove(thing); bpy.data.meshes.remove(mesh)
    return p.reshape(-1, 3), t.reshape(-1, 3)


def mesh(piece: Piece):
    f, h = piece.field, piece.voxel
    values, low = sample(f, h)
    grid = openvdb.FloatGrid(3 * h)
    grid.copyFromArray(values)
    points, quads = grid.convertToQuads(isovalue=0.0)
    if not len(points):
        raise ValueError(f"{piece.name or piece.paint}: nothing there")
    p, t = fewer(points * h + low, quads, piece.tris)
    for _ in range(3):
        p = p - gradient(f, p) * np.clip(f(p), -h, h)[:, None]
    n = gradient(f, p)
    # the way round the triangles go has to match the way out
    face = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]])
    wrong = (face * n[t].sum(1)).sum(1) < 0
    if wrong.mean() > 0.5:
        t = t[:, ::-1]
        face = -face
    keep = np.linalg.norm(face, axis=1) > 1e-9
    return p.astype(F), n.astype(F), t[keep]


def openness(p, n, fields):
    """How open each point is to the light, 0 to 1."""
    shut = np.zeros(len(p), F)
    for reach, weight in ((0.010, 0.8), (0.022, 0.62), (0.045, 0.45), (0.085, 0.28)):
        d = np.min([f(p + n * F(reach)) for f in fields], 0)
        shut += np.clip(reach - d, 0, reach * 1.6) / reach * weight
    return np.clip(1 - shut * 0.62, 0.05, 1)


def build(pieces: list[Piece], around: list[Field]):
    parts, fields = [], [p.field for p in pieces]
    base = 0
    for i, piece in enumerate(pieces):
        p, n, t = mesh(piece)
        if piece.hidden and any(q is not piece and q.weights is piece.weights for q in pieces):
            # only what moves along can hide something: a sleeve goes up, and then its trunk shows
            others = [f for k, f in enumerate(fields) if k != i and pieces[k].weights is piece.weights]
            # large triangles can reach out of what covers their corners
            deep = np.all([np.min([f(np.einsum("j,ijk->ik", np.array(w, F), p[t])) for f in others], 0) < -0.007 for w in ((1/3, 1/3, 1/3), (.5, .5, 0), (.5, 0, .5), (0, .5, .5))], 0)
            at = np.min([f(p) for f in others], 0) < -0.004
            t = t[~(deep & at[t].all(1))]
        used = np.unique(t)
        back = np.full(len(p), -1); back[used] = np.arange(len(used))
        p, n, t = p[used], n[used], back[t]
        w = piece.weights(p)
        order = np.argsort(-w, 1)[:, :2]
        two = np.take_along_axis(w, order, 1)
        share = two[:, 0] / np.maximum(two.sum(1), 1e-6)
        light = openness(p, n, fields + around)
        if piece.shade is not None:
            light = light * (1 - 0.6 * np.clip(piece.shade(p[:, 0], p[:, 1], p[:, 2]), 0, 1))
        parts.append(dict(p=p, n=n, t=t + base, joints=order.astype(np.uint8), share=np.round(share * 255).astype(np.uint8), light=np.round(light * 255).astype(np.uint8),
                          paint=np.full(len(p), PAINTS.index(piece.paint), np.uint8), finish=np.full(len(p), FINISHES.index(piece.finish), np.uint8),
                          region=region_of(p, piece.region == "arms") if piece.region else np.full(len(p), 255, np.uint8)))
        base += len(p)
    return {k: np.concatenate([q[k] for q in parts]) for k in parts[0]}


STEPS = 8000  # to the unit: finer than a pixel in the wardrobe


def order(m):
    """Points in the order triangles use them, so neighbours are close in the file and it packs well."""
    p, t = m["p"], m["t"]
    # triangles along a line through space
    middle = p[t].mean(1)
    cell = ((middle - middle.min(0)) / 0.02).astype(np.int64)
    key = np.zeros(len(t), np.int64)
    for bit in range(8):
        for axis in range(3):
            key |= ((cell[:, axis] >> bit) & 1) << (bit * 3 + axis)
    paint = m["paint"][t[:, 0]].astype(np.int64) << 40
    t = t[np.argsort(key + paint, kind="stable")]
    seen, first = np.unique(t.ravel(), return_index=True)
    remap = np.empty(len(p), np.int64); remap[seen[np.argsort(first)]] = np.arange(len(seen))
    back = seen[np.argsort(first)]
    return {**{k: m[k][back] for k in m if k != "t"}, "t": remap[t]}


def pack(item: Item, path: str, name: str):
    from .fit import measures
    fits = {k: round(x if k.endswith("Up") else x * SCALE, 4) for k, x in measures(name.split("/")[0], item).items() if abs(x) > 0.0005}
    head, data, notes = {"hides": [REGIONS.index(r) for r in item.hides], **fits, **item.about, "meshes": {}}, b"", []
    for key, pieces in item.meshes.items():
        m = order(build(pieces, item.around))
        count, corners = len(m["p"]), m["t"].size
        points = np.round(m["p"] * SCALE * STEPS).astype(np.int16)
        step = np.diff(points, axis=0, prepend=np.zeros((1, 3), np.int16)).astype(np.int16)
        index = m["t"].ravel().astype(np.int32)
        head["meshes"][key] = {"at": len(data), "points": count, "corners": corners}
        # each channel by itself packs best
        for part in (step.T.copy(), np.round(m["n"] * 127).astype(np.int8).T.copy(), m["joints"].T.copy(), m["share"], m["light"], m["paint"], m["finish"], m["region"]):
            data += part.tobytes()
        data += b"\0" * (-len(data) % 4)
        data += np.diff(index, prepend=0).astype(np.int16).tobytes()
        data += b"\0" * (-len(data) % 4)
        notes.append(f"{key} {count} points {corners // 3} triangles")
    text = json.dumps(head, separators=(",", ":")).encode()
    text += b" " * (-len(text) % 4)
    file = gzip.compress(len(text).to_bytes(4, "little") + text + data, 9, mtime=0)
    with open(path, "wb") as out:
        out.write(file)
    print(f"MADE {name}: {', '.join(notes)}, {len(file) / 1024:.1f} KB", flush=True)
