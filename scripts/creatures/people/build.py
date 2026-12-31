"""
Makes a person from its file in roster/, in Blender (5.0 or later, for its openvdb) with the packages of the painter:

  blender -b --factory-startup -P scripts/creatures/people/build.py -- <work> <id> [--size 1024] [--card] [--look out.png] [--no-game]

Writes <work>/<id>.bin, .json, -color.webp and -detail.webp for pack.mjs. With --card also <work>/ply/<id>.ply for the card painter, with
--look a sheet of pictures. PACKAGES is the folder with numpy's friends (scipy, pillow, xatlas) if Blender's Python hasn't them.
"""
import importlib.util, json, os, sys, time, traceback
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.dirname(HERE))
sys.path.append(os.environ.get("PACKAGES", ""))
import numpy as np
import bpy, openvdb  # noqa

"""How large people are for card pictures, and on the table: there they're as tall as the other creatures of their cost, about 1.26. `STATURE = 1.1` in a character's file changes it."""
SCALE = 1.10; STATURE = 0.97


def meshes(part, voxel, tris=None):
    """The surface of a part: close to exact, or with only so many triangles."""
    from kit.field import F
    from kit.mesh import sample, fewer
    from people.part import settle
    values, low = sample(part.field, voxel); grid = openvdb.FloatGrid(3 * voxel); grid.copyFromArray(values); points, quads = grid.convertToQuads(isovalue=0.0)
    if not len(points): raise ValueError(f"{part.name}: nothing there")
    p = (points * voxel + low).astype(F); t = np.concatenate([quads[:, [0, 1, 2]], quads[:, [0, 2, 3]]]).astype(np.int64)
    if tris: p, t = fewer(p, quads, tris)
    p, n = settle(part.field, p, voxel); face = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]])
    if ((face * n[t].sum(1)).sum(1) < 0).mean() > 0.5: t = t[:, ::-1]; face = -face
    return p.astype(F), n.astype(F), t[np.linalg.norm(face, axis=1) > 1e-10]


def visible(part, person, p, t, close=True):
    """Leaves out what lies inside other parts."""
    if not part.hidden: return t
    deep = np.zeros(len(t), bool); solid = [q for q in person.parts if q is not part and q.mat != "holo" and not q.clear]; W = ((1/3, 1/3, 1/3), (1, 0, 0), (0, 1, 0), (0, 0, 1))[:4 if close else 1]
    low = np.full((4, len(t)), 1.0)
    for q in solid:
        for k, w in enumerate(W):
            c = np.einsum("j,ijk->ik", np.array(w, np.float32), p[t]); ok = ((c > q.field.low) & (c < q.field.high)).all(1)
            if ok.any(): i = np.flatnonzero(ok); low[k, i] = np.minimum(low[k, i], q.field(c[i].astype(np.float32)))
    return t[~((low[0] < -0.004) & (low[1:] < -0.0015).all(0))] if close else t[low[0] >= -0.0025]


def side_by_side(job, things):
    """numpy lets go of the interpreter while it counts, so threads help."""
    from concurrent.futures import ThreadPoolExecutor
    with ThreadPoolExecutor(int(os.environ.get("THREADS", "6"))) as pool: return list(pool.map(job, things))


def compact(p, n, t):
    used = np.unique(t); back = np.full(len(p), -1); back[used] = np.arange(len(used)); return p[used], n[used], back[t]


def finish(person, part, p, n, k):
    from people.part import MATERIALS
    m = MATERIALS[part.mat]; one = np.ones(len(p)); sway = np.clip(part.sway(p[:, 0], p[:, 1], p[:, 2]), 0, 1) if part.sway else one * 0
    return np.column_stack([sway, one * part.phase, one * part.mode]), np.column_stack([one * m["rough"], one * m["metal"], one * 0.3 * m["edge"], one * (part.clear or (part.line * 0.094 if part.line < 1 else 0))])


def fine_mesh(person, scale=1.0):
    """Every part with many points, painted point by point: for cards and pictures."""
    from people.painter import paint
    from people.part import MATERIALS
    out, base = {k: [] for k in ("v", "n", "f", "color", "glow", "open", "rough", "metal", "rim", "clear", "line")}, 0
    def one_part(k):
        part = person.parts[k]; began = time.time(); p, n, t = meshes(part, min(part.voxel * scale / (1.45 if part.fine > 1.8 else 1), part.thin)); two = time.time(); p, n, t = compact(p, n, visible(part, person, p, t, False)); three = time.time(); made = (p, n, t, *paint(part, person, p, k, n)[:3]) if len(t) else None
        if "--times" in sys.argv: print(f"NOTE   {part.name}: {len(p)} points, mesh {two - began:.1f} visible {three - two:.1f} paint {time.time() - three:.1f}", flush=True)
        return made
    for part, made in zip(person.parts, side_by_side(one_part, range(len(person.parts)))):
        if not made: continue
        p, n, t, c, g, ao = made; m = MATERIALS[part.mat]; one = np.ones(len(p))
        for name, a in (("v", p), ("n", n), ("f", t + base), ("color", c), ("glow", g), ("open", ao), ("rough", one * m["rough"]), ("metal", one * m["metal"]), ("rim", one * 0.3 * m["edge"]), ("clear", one * part.clear), ("line", one * part.line)): out[name].append(a)
        base += len(p)
    made = {k: np.concatenate(a) for k, a in out.items()}; made["v"] = made["v"] * np.float32(SCALE); return made


def ply(path, d):
    """What scripts/art/paint.py reads."""
    n = len(d["v"]); rows = np.column_stack([d["v"], d["n"], d["color"], d["open"], d["glow"] * 0.42, np.maximum(d["rough"], 0.55), d["metal"] * 0.3, np.where(d["clear"] > 0.5, 1.0, d["rim"] * 0.5)]).astype("<f4"); names = ["x", "y", "z", "nx", "ny", "nz", "r", "g", "b", "open", "glow", "rough", "metal", "rim"]
    head = "ply\nformat binary_little_endian 1.0\nelement vertex %d\n%s\nelement face %d\nproperty list uchar int vertex_indices\nend_header\n" % (n, "\n".join(f"property float {x}" for x in names), len(d["f"])); faces = np.zeros(len(d["f"]), np.dtype([("n", "u1"), ("i", "<i4", 3)])); faces["n"] = 3; faces["i"] = d["f"]
    with open(path, "wb") as file: file.write(head.encode() + rows.tobytes() + faces.tobytes())


def game(person, work, id, size, slim=1.0, budget=None):
    """The light mesh, laid out flat, and its two pictures. With too many points it starts again with fewer (`slim`)."""
    from PIL import Image
    from scipy import ndimage as nd
    import xatlas
    from people.painter import paint, openness
    P, N, T, K, U = [], [], [], [], []; base = 0
    for k, part in enumerate(person.parts):
        p, n, t = meshes(part, part.voxel, max(16, int(part.tris * slim))); p, n, t = compact(p, n, visible(part, person, p, t))
        if len(t): P.append(p); N.append(n); T.append(t); K.append(k)
    a = xatlas.Atlas()
    for p, n, t, k in zip(P, N, T, K): a.add_mesh((p * person.parts[k].fine ** 0.5 * 10).astype(np.float32), t.astype(np.uint32), n.astype(np.float32))
    c = xatlas.ChartOptions(); c.normal_deviation_weight = 0.45; c.normal_seam_weight = 0; c.roundness_weight = 0.01; c.straightness_weight = 1.0; c.max_cost = 14.0; c.max_iterations = 3; o = xatlas.PackOptions(); o.resolution = size; o.padding = 3; o.bilinear = True; o.bruteForce = size <= 512; o.create_image = False; a.generate(c, o)
    V, M, UV, TR, S = [], [], [], [], []; base = 0; who = np.full((size, size), -1, np.int32); bary = np.zeros((size, size, 3), np.float32); W, H = a.width, a.height; tri_part = []
    for j, k in enumerate(K):
        src, tris, uv = a[j]; V.append(P[j][src]); M.append(N[j][src]); UV.append(uv.astype(float)); TR.append(tris.astype(int) + base); S.append(np.full(len(src), k)); tri_part.append(np.full(len(tris), k)); base += len(src)
    V, M, UV, TR, S, tri_part = (np.concatenate(x) for x in (V, M, UV, TR, S, tri_part))
    if len(V) > 5950 and slim > 0.6: print(f"NOTE {id}: {len(V)} points, again with fewer", flush=True); return game(person, work, id, size, slim * 5750 / len(V), budget)
    UV = UV / UV.max(); raster(UV, TR, size, who, bary); full = who >= 0; ys, xs = np.nonzero(full); w, b = who[full], bary[full]; tri = TR[w]; pos = (V[tri] * b[..., None]).sum(1); kind = tri_part[w]
    color, glow = np.zeros((size, size, 3), np.float32), np.zeros((size, size), np.float32)
    def one(k):
        i = np.flatnonzero(kind == k); return (i, *paint(person.parts[k], person, pos[i], k)[:2]) if len(i) else None
    for r in side_by_side(one, K):
        if r: i, c_, g = r; color[ys[i], xs[i]], glow[ys[i], xs[i]] = c_, g
    idx = nd.distance_transform_edt(~full, return_distances=False, return_indices=True); color, glow = color[tuple(idx)], glow[tuple(idx)]
    # as good as fits: a point takes about 12.7 bytes in the file, and test/art.test.ts limits the whole of it
    room = (192 if size > 768 else 133) * 1024 - len(V) * 12.7; picture = Image.fromarray((np.clip(color, 0, 1) * 255 + 0.5).astype(np.uint8))
    # A roster may opt into a tighter table budget. Always paint at full resolution
    # first. Keep the original glow map and shrink the diffuse map only as needed.
    widths = (size,) * 8
    if budget:
        room = budget * 1024 - len(V) * 12.7 - 9000
        widths = (512, 448, 384, 352, 320, 288, 256, 224)
    for width, quality in zip(widths, (78, 74, 70, 66, 62, 58, 54, 50)):
        layer = picture if width >= size else picture.resize((width, width), Image.Resampling.LANCZOS)
        layer.save(f"{work}/{id}-color.webp", quality=quality, method=6)
        if os.path.getsize(f"{work}/{id}-color.webp") < room: break
    s = size // 256; small = nd.zoom(glow, 1) if s == 1 else glow.reshape(256, s, 256, s).mean((1, 3)); Image.fromarray((np.repeat(small[..., None], 3, 2) * 255 + 0.5).astype(np.uint8)).save(f"{work}/{id}-detail.webp", quality=70, method=6)
    fields = [q.field for q in person.parts if q.mat != "holo"]; ao = openness(V, M, fields); mo, fi = np.zeros((len(V), 3)), np.zeros((len(V), 4))
    for k in K: i = S == k; mo[i], fi[i] = finish(person, person.parts[k], V[i], M[i], k)
    parts = [("position", V * np.float32(person.stature), "<f4"), ("normal", M, "<f4"), ("uv", UV, "<f4"), ("motion", np.column_stack([mo, ao]), "<f4"), ("finish", fi, "<f4"), ("index", TR, "<u4")]; dim = color[full][glow[full] < 0.15].max(1)
    info = dict(id=id, points=len(V), corners=int(TR.size), order=[x for x, _, _ in parts], covered=round(float(full.mean()), 3), islands=int(a.chart_count), light=round(float((glow[full] > 0.15).mean()), 3), value=round(float(dim.mean()), 3), dark=round(float((dim < 0.30).mean()), 3))
    with open(f"{work}/{id}.bin", "wb") as file: file.write(b"".join(np.ascontiguousarray(x, y).tobytes() for _, x, y in parts))
    with open(f"{work}/{id}.json", "w") as file: json.dump(info, file)
    kb = (os.path.getsize(f"{work}/{id}-color.webp") + os.path.getsize(f"{work}/{id}-detail.webp")) / 1024; print(f"PAINTED {id}: {len(V)} points, {TR.size // 3} triangles, {info['islands']} islands, {info['covered']:.0%} of the texture used, {kb:.0f} KB of pictures", flush=True)


def raster(uv, tris, size, who, bary):
    for t, (a, b, c) in enumerate(uv[tris] * size - 0.5):
        x0, y0 = np.floor(np.minimum(np.minimum(a, b), c)).astype(int); x1, y1 = np.ceil(np.maximum(np.maximum(a, b), c)).astype(int); x0, y0, x1, y1 = max(x0, 0), max(y0, 0), min(x1, size - 1), min(y1, size - 1); D = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
        if x1 < x0 or y1 < y0 or abs(D) < 1e-9: continue
        X, Y = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1)); u = ((b[1] - c[1]) * (X - c[0]) + (c[0] - b[0]) * (Y - c[1])) / D; w = ((c[1] - a[1]) * (X - c[0]) + (a[0] - c[0]) * (Y - c[1])) / D; r = 1 - u - w; ok = np.minimum(np.minimum(u, w), r) > -0.001; s = (slice(y0, y1 + 1), slice(x0, x1 + 1)); who[s] = np.where(ok, t, who[s]); bary[s] = np.where(ok[..., None], np.stack([u, w, r], -1), bary[s])


def look(d, path, views, size=(420, 640)):
    """Pictures of the painted mesh as it is, without lamps, with the ink around it."""
    path = os.path.abspath(path)  # Blender resolves relative output paths from the drive root on Windows.
    import math
    from mathutils import Matrix, Vector
    from PIL import Image
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    def thing(name, v, f, color=None):
        me = bpy.data.meshes.new(name); me.vertices.add(len(v)); me.vertices.foreach_set("co", np.column_stack([v[:, 0], -v[:, 2], v[:, 1]]).astype(np.float32).ravel()); me.loops.add(f.size); me.loops.foreach_set("vertex_index", f.astype(np.int32).ravel()); me.polygons.add(len(f)); me.polygons.foreach_set("loop_start", np.arange(0, f.size, 3, dtype=np.int32)); me.update()
        if color is not None: me.attributes.new("tint", "FLOAT_COLOR", "POINT").data.foreach_set("color", np.column_stack([color, np.ones(len(v))]).astype(np.float32).ravel())
        ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob); m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); e = t.nodes.new("ShaderNodeEmission"); o = t.nodes.new("ShaderNodeOutputMaterial")
        if color is not None: a = t.nodes.new("ShaderNodeAttribute"); a.attribute_name = "tint"; t.links.new(a.outputs["Color"], e.inputs["Color"]); t.links.new(e.outputs[0], o.inputs[0])
        else:
            e.inputs["Color"].default_value = (0.03, 0.012, 0.05, 1); g = t.nodes.new("ShaderNodeNewGeometry"); x = t.nodes.new("ShaderNodeMixShader"); c = t.nodes.new("ShaderNodeBsdfTransparent"); t.links.new(g.outputs["Backfacing"], x.inputs[0]); t.links.new(c.outputs[0], x.inputs[1]); t.links.new(e.outputs[0], x.inputs[2]); t.links.new(x.outputs[0], o.inputs[0])
        me.materials.append(m)
    thing("body", d["v"], d["f"], d["color"]); thing("ink", d["v"] + d["n"] * 0.0050 * d["line"][:, None], d["f"]); s = bpy.context.scene; s.render.engine = "CYCLES"; s.cycles.device = "CPU"; s.cycles.samples = 6; s.cycles.use_denoising = False; s.cycles.max_bounces = 0; s.cycles.transparent_max_bounces = 16; s.view_settings.view_transform = "Raw"; s.render.film_transparent = False; w = bpy.data.worlds.new("w"); s.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (0.16, 0.13, 0.27, 1)
    cam = bpy.data.cameras.new("c"); co = bpy.data.objects.new("c", cam); bpy.context.collection.objects.link(co); s.camera = co; cam.type = "PERSP"; cam.sensor_fit = "VERTICAL"; cam.angle = math.radians(16); shots = []
    for yaw, pitch, middle, tall in views:
        a, b = math.radians(yaw), math.radians(pitch); way = Vector((math.sin(a) * math.cos(b), -math.cos(a) * math.cos(b), math.sin(b))); dist = tall / 2 / math.tan(math.radians(8)); at = Vector((middle[0], -middle[2], middle[1])); co.location = at + way * dist; co.rotation_euler = (-way).to_track_quat("-Z", "Y").to_euler(); s.render.resolution_x, s.render.resolution_y = size; f = f"{path}.{len(shots)}.png"; s.render.filepath = f; bpy.ops.render.render(write_still=True); shots.append(np.asarray(Image.open(f).convert("RGB"))); os.remove(f)
    n = min(len(shots), 5); rows = [np.concatenate((shots[i:i + n] + [np.zeros_like(shots[0])] * n)[:n], 1) for i in range(0, len(shots), n)]; Image.fromarray(np.concatenate(rows, 0)).save(path)


def main():
    from people.part import Person
    args = sys.argv[sys.argv.index("--") + 1:]; work, id = args[0], args[1]; option = lambda n, o: args[args.index(n) + 1] if n in args else o
    folder = next(f for f in ("roster", "objects", "poses") if os.path.exists(os.path.join(HERE, "..", f, f"{id}.py"))); spec = importlib.util.spec_from_file_location("one", os.path.join(HERE, "..", folder, f"{id}.py")); one = importlib.util.module_from_spec(spec); began = time.time(); spec.loader.exec_module(one)
    person = one.PERSON; person.stature = getattr(one, "STATURE", STATURE); keep = option("--only", ""); keep and setattr(person, "parts", [q for q in person.parts if any(q.name.startswith(k) for k in keep.split(","))])
    clock = lambda what: print(f"NOTE {id} {what} {time.time() - began:.1f}s", flush=True); clock("shapes")
    if "--no-game" not in args:
        size = int(option("--size", "1024"))
        size = min(size, getattr(one, "TABLE_ATLAS", size))
        requested = sum(part.tris for part in person.parts)
        slim = min(1, getattr(one, "TABLE_TRIS", requested) / requested)
        game(person, work, id, size, slim, budget=getattr(one, "TABLE_KB", None))
        clock("game")
    if "--card" in args or "--look" in args:
        d = fine_mesh(person, float(option("--fine", "1"))); clock(f"fine {len(d['v'])} points")
        if "--card" in args: os.makedirs(f"{work}/ply", exist_ok=True); ply(f"{work}/ply/{id}.ply", d)
        if "--look" in args:
            h = getattr(one, "HEIGHT", 1.46) * SCALE; c = person.figure.hat((0, 0.5, 0)) * SCALE if person.figure else (0, h / 2, 0); full = [] if keep else [(y, 6, (0, h / 2 - 0.02, 0), h * 1.12) for y in (0, 35, 90, 180, -35)]; face = [(y, 2, c, 0.42 * SCALE) for y in (0, 35, 80, -30)] + ([] if keep else [(12, 24, (0, h / 2, 0), h * 1.2)]); look(d, option("--look", ""), full + face); clock("look")


if __name__ == "__main__":
    try: main()
    except Exception: traceback.print_exc(); sys.exit(1)
