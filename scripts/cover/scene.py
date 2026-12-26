"""
The cover's picture: the wyvern of Cindra and the sea dragon of Vitrix face each other while the moon behind them breaks apart.
Built from the fine models the card pictures are painted from, lit and rendered with Cycles. `title.py` finishes it.

  python scripts/cover/scene.py [--quick] [--work dist/cover]      # with bpy. `make.sh` runs all of it
"""
import math
import os
import sys
import bpy
import bmesh
import numpy as np
from mathutils import Vector, noise
from mathutils.bvhtree import BVHTree

QUICK = "--quick" in sys.argv
WORK = sys.argv[sys.argv.index("--work") + 1] if "--work" in sys.argv else "dist/cover"
MODELS = "node_modules/.cache/creatures/ply"
W, H = (630, 500) if QUICK else (1260, 1000)

def rgb(h, k=1.0): return tuple(((x / 12.92) if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4) * k for x in (((h >> s) & 255) / 255 for s in (16, 8, 0)))

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
def put(name, data): ob = bpy.data.objects.new(name, data); scene.collection.objects.link(ob); return ob

# --- what things are made of -------------------------------------------------------------------------------------------

def tree(name): m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); return m, t
def node(t, kind, inputs=(), **props):
    n = t.nodes.new(kind)
    for k, v in props.items(): setattr(n, k, v)
    for k, v in dict(inputs).items():
        if isinstance(v, bpy.types.NodeSocket): t.links.new(v, n.inputs[k])
        else: n.inputs[k].default_value = v
    return n
def maths(t, op, a, b=0.0, clamp=False): return node(t, "ShaderNodeMath", {0: a, 1: b}, operation=op, use_clamp=clamp).outputs[0]

def skin(own):
    """The creatures' own paint. `own` is how much of it shows without a lamp: little, so the scene's light shapes them."""
    m, t = tree("skin"); tint = node(t, "ShaderNodeAttribute", attribute_name="tint"); col = node(t, "ShaderNodeGamma", {"Color": tint.outputs["Color"], "Gamma": 1.15}).outputs[0]
    f = node(t, "ShaderNodeSeparateColor", {0: node(t, "ShaderNodeAttribute", attribute_name="finish").outputs["Color"]})
    p = node(t, "ShaderNodeBsdfPrincipled", {"Base Color": col, "Roughness": maths(t, "MULTIPLY", f.outputs[1], 0.85), "Metallic": maths(t, "MULTIPLY", f.outputs[2], 0.5), "Emission Color": col, "Emission Strength": maths(t, "ADD", maths(t, "MULTIPLY", f.outputs[0], 7.0), own), "Specular IOR Level": 0.4})
    node(t, "ShaderNodeOutputMaterial", {0: p.outputs[0]}); return m

def stone(name, dark, light, scale=3.0, own=0.0, rough=0.85):
    """Hewn rock: each face a flat plane, with paint of its own."""
    m, t = tree(name); n = node(t, "ShaderNodeTexNoise", {"Vector": node(t, "ShaderNodeTexCoord").outputs["Object"], "Scale": scale, "Detail": 6.0, "Roughness": 0.62})
    r = node(t, "ShaderNodeValToRGB", {0: n.outputs[0]}); r.color_ramp.elements[0].position = 0.34; r.color_ramp.elements[1].position = 0.68; r.color_ramp.elements[0].color = (*rgb(dark), 1); r.color_ramp.elements[1].color = (*rgb(light), 1)
    p = node(t, "ShaderNodeBsdfPrincipled", {"Base Color": r.outputs[0], "Roughness": rough, "Emission Color": r.outputs[0], "Emission Strength": own}); node(t, "ShaderNodeOutputMaterial", {0: p.outputs[0]}); return m

def molten(at, radius):
    """The inside of the moon: white hot in its middle, dark rock further out."""
    m, t = tree("molten"); where = node(t, "ShaderNodeNewGeometry").outputs["Position"]; n = node(t, "ShaderNodeTexNoise", {"Vector": where, "Scale": 0.55, "Detail": 5.0, "Roughness": 0.6})
    off = node(t, "ShaderNodeVectorMath", {0: where, 1: at}, operation="DISTANCE").outputs["Value"]; k = maths(t, "ADD", maths(t, "DIVIDE", off, radius), maths(t, "MULTIPLY", maths(t, "SUBTRACT", n.outputs[0], 0.5), 0.9))
    r = node(t, "ShaderNodeValToRGB", {0: k}); e = r.color_ramp.elements; e[0].position, e[0].color = 0.42, (*rgb(0xFFE0B0, 12), 1); e[1].position, e[1].color = 1.0, (*rgb(0x2A1030, 0.25), 1)
    for at_, c, power in ((0.62, 0xFF8A3C, 9.0), (0.80, 0xF0443C, 4.5), (0.92, 0x7A1C3C, 0.8)): x = e.new(at_); x.color = (*rgb(c, power), 1)
    p = node(t, "ShaderNodeBsdfPrincipled", {"Base Color": (*rgb(0x5A4658), 1), "Roughness": 1.0, "Emission Color": r.outputs[0], "Emission Strength": 1.0}); node(t, "ShaderNodeOutputMaterial", {0: p.outputs[0]}); return m

def lamp(name, color, strength): m, t = tree(name); node(t, "ShaderNodeOutputMaterial", {0: node(t, "ShaderNodeEmission", {0: (*rgb(color), 1), 1: strength}).outputs[0]}); return m

# --- things ------------------------------------------------------------------------------------------------------------

def creature(name, at, turn, size, own=0.05):
    """What scripts/creatures/texture.py wrote. The game's y is up; here it's z."""
    path = f"{MODELS}/{name}.ply"
    if not os.path.exists(path): sys.exit(f"{path} is missing: scripts/cover/make.sh makes it")
    data = open(path, "rb").read(); end = data.index(b"end_header\n") + 11; head = data[:end].decode(); n, f = (int(head.split(f"element {k} ")[1].split()[0]) for k in ("vertex", "face"))
    v = np.frombuffer(data, "<f4", n * 14, end).reshape(n, 14); faces = np.frombuffer(data, np.dtype([("n", "u1"), ("i", "<i4", 3)]), f, end + n * 56)["i"]
    at_ = np.column_stack([v[:, 0], -v[:, 2], v[:, 1]]); corners = at_[faces]; out = np.cross(corners[:, 1] - corners[:, 0], corners[:, 2] - corners[:, 0]); out /= np.linalg.norm(out, axis=1)[:, None] + 1e-12; mid = corners.mean(1)
    solid = BVHTree.FromPolygons(at_.tolist(), faces.tolist())
    twice = np.array([any(hit[1].dot(Vector(o)) < -0.9 for hit in solid.find_nearest_range(Vector(m), 2e-5)) for m, o in zip(mid, out)])  # two sides in the same place, as between the tips of one wing, flicker
    rim = np.intersect1d(faces[twice], faces[~twice]); faces = faces[~twice]; near = np.linalg.norm(at_[rim][:, None] - at_[rim][None], axis=2) < 0.035; at_[rim] = near @ at_[rim] / near.sum(1)[:, None]  # and leaves a clean edge
    me = bpy.data.meshes.new(name); me.from_pydata(at_, [], faces); me.shade_smooth(); me.normals_split_custom_set_from_vertices(np.column_stack([v[:, 3], -v[:, 5], v[:, 4]]))
    lin = np.where(v[:, 6:9] <= 0.04045, v[:, 6:9] / 12.92, ((v[:, 6:9] + 0.055) / 1.055) ** 2.4)
    paint = np.column_stack([lin, v[:, 9]]); ends = np.concatenate([faces[:, [0, 1]], faces[:, [1, 2]], faces[:, [2, 0]]]); a, b = np.concatenate([ends, ends[:, ::-1]]).T; count = np.bincount(a, minlength=n)[:, None] + 1
    for _ in range(2): paint = (paint + np.column_stack([np.bincount(a, paint[b, i], n) for i in range(4)])) / count  # the cards are smaller: this close, its points would show as teeth
    for key, a in (("tint", paint), ("finish", v[:, 10:14])): me.attributes.new(key, "FLOAT_COLOR", "POINT").data.foreach_set("color", a.astype(np.float32).ravel())
    ob = put(name, me); me.materials.append(skin(own)); ob.location = at; ob.rotation_euler = (0, 0, math.radians(turn)); ob.scale = (size,) * 3; return ob

def hewn(rng, size, cuts, squash=(1, 1, 1)):
    """A ball cut flat from random sides."""
    b = bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=3, radius=1)
    for _ in range(cuts):
        d = Vector(rng.normal(size=3)).normalized(); bmesh.ops.bisect_plane(b, geom=b.verts[:] + b.edges[:] + b.faces[:], plane_co=d * rng.uniform(0.62, 0.86), plane_no=d, clear_outer=True); bmesh.ops.holes_fill(b, edges=[e for e in b.edges if e.is_boundary])
    bmesh.ops.scale(b, vec=[size * s for s in squash], verts=b.verts); me = bpy.data.meshes.new("rock"); b.to_mesh(me); b.free(); return me

def moon(at, radius, toward, rock, core):
    """A cratered moon in pieces. They fly apart where it breaks, `toward`, and the rest only has cracks."""
    rng = np.random.default_rng(11); toward = Vector(toward).normalized(); ball = bmesh.new(); bmesh.ops.create_icosphere(ball, subdivisions=6, radius=1)
    craters = [(Vector(rng.normal(size=3)).normalized(), r) for r in (*rng.uniform(0.20, 0.34, 9), *rng.uniform(0.07, 0.17, 70), *rng.uniform(0.025, 0.06, 160))]
    for v in ball.verts:
        d = v.co.normalized(); h = 0.030 * noise.fractal(d * 2.2, 0.9, 2.1, 5) + 0.010 * noise.fractal(d * 14, 0.8, 2.0, 3)
        for c, r in craters:
            x = (d - c).length / r
            if x < 1.5: h += r * (0.26 * (x * x - 1) if x < 1 else 0) + r * 0.13 * math.exp(-((x - 1) / 0.16) ** 2)
        v.co = d * (1 + h)
    seeds = [Vector(rng.normal(size=3)).normalized() * rng.uniform(0.45, 1.0) for _ in range(26)] + [(toward + Vector(rng.normal(size=3)) * 0.40).normalized() * rng.uniform(0.35, 1.02) for _ in range(80)]
    for i, s in enumerate(seeds):
        b = ball.copy()
        for o in sorted(seeds, key=lambda o: (o - s).length)[1:26]:
            if not b.verts: break
            bmesh.ops.bisect_plane(b, geom=b.verts[:] + b.edges[:] + b.faces[:], plane_co=(s + o) / 2, plane_no=o - s, clear_outer=True); new = bmesh.ops.holes_fill(b, edges=[e for e in b.edges if e.is_boundary])
            for f in new["faces"]: f.material_index = 1
        if len(b.verts) < 4: b.free(); continue
        mid = sum((v.co for v in b.verts), Vector()) / len(b.verts); bmesh.ops.translate(b, vec=-mid, verts=b.verts); me = bpy.data.meshes.new("moon"); b.to_mesh(me); b.free(); me.materials.append(rock); me.materials.append(core); ob = put(f"moon {i}", me)
        near = max(0.0, 1 - (s - toward * 0.98).length / 0.86); away = mid * (1.0 + 0.07 * near) + (toward * 0.62 + mid * 0.45) * near ** 2.2 * rng.uniform(0.3, 1.5)
        ob.location = Vector(at) + away * radius; ob.scale = (radius * (1 - 0.35 * near ** 2),) * 3; ob.rotation_euler = rng.normal(size=3) * 0.75 * near ** 1.6
    ball.free(); heart = bpy.data.meshes.new("heart"); b = bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=4, radius=0.60 * radius); b.to_mesh(heart); b.free(); heart.materials.append(core); put("heart", heart).location = at

def card(at, turn, size, body, gold):
    """One of the game's cards, its back to us: a crescent and a star in a thin frame."""
    def flat(name, points, up, material, holes=()):
        c = bpy.data.curves.new(name, "CURVE"); c.dimensions = "2D"; c.fill_mode = "BOTH"; c.extrude = up
        for ring in (points, *holes):
            line = c.splines.new("POLY"); line.points.add(len(ring) - 1); line.use_cyclic_u = True
            for p, (x, y) in zip(line.points, ring): p.co = (x, y, 0, 1)
        c.materials.append(material); o = put(name, c); o.parent = root; return o
    def frame(w, h, r): return [(sx * (w - r) + r * math.cos(a), sy * (h - r) + r * math.sin(a)) for k, (sx, sy) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))) for a in np.linspace(k * math.pi / 2, (k + 1) * math.pi / 2, 7)]
    root = put("card", None); root.location = at; root.rotation_euler = [math.radians(a) for a in turn]; root.scale = (size,) * 3
    flat("body", frame(0.36, 0.5, 0.05), 0.008, body); flat("frame", frame(0.325, 0.465, 0.035), 0.0095, gold, [frame(0.312, 0.452, 0.026)])
    out = [(0.15 * math.cos(a), 0.15 * math.sin(a)) for a in np.linspace(0.75, 2 * math.pi - 0.15, 40)]; mid = (0.084, 0.026); a0, a1 = (math.atan2(p[1] - mid[1], p[0] - mid[0]) for p in (out[-1], out[0])); k = math.hypot(out[0][0] - mid[0], out[0][1] - mid[1])
    flat("crescent", out + [(mid[0] + k * math.cos(a), mid[1] + k * math.sin(a)) for a in np.linspace(a0 % (2 * math.pi), a1 % (2 * math.pi), 30)], 0.0095, gold)
    flat("star", [((0.045 if i % 2 == 0 else 0.018) * math.sin(i * math.pi / 5) + 0.10, (0.045 if i % 2 == 0 else 0.018) * math.cos(i * math.pi / 5) + 0.055) for i in range(10)], 0.0095, gold)

def ground(rock):
    """Two ledges with a drop between them."""
    n, m = 90, 70; rng = np.random.default_rng(4); x, y = np.meshgrid(np.linspace(-7, 7, n), np.linspace(-5.2, 9, m)); x += rng.normal(0, 0.045, x.shape); y += rng.normal(0, 0.045, y.shape); z = np.zeros_like(x)
    for i in np.ndindex(x.shape): z[i] = 0.30 * noise.fractal(Vector((x[i] * 0.7, y[i] * 0.7, 3)), 0.9, 2.1, 4)
    z -= 1.6 * np.exp(-((x - 0.25 - 0.1 * y) / 0.55) ** 2); z -= np.clip(y - 1.8, 0, 9) * 0.9; z = np.round(z / 0.09) * 0.09 * 0.6 + z * 0.4
    i, j = np.meshgrid(np.arange(m - 1), np.arange(n - 1), indexing="ij"); a = (i * n + j).ravel(); me = bpy.data.meshes.new("ground"); me.from_pydata(np.stack([x, y, z], -1).reshape(-1, 3), [], np.concatenate([np.stack([a, a + 1, a + n + 1], -1), np.stack([a, a + n + 1, a + n], -1)])); me.materials.append(rock); return put("ground", me)

def light(kind, at, to, color, power, size=1.0, **more):
    d = bpy.data.lights.new("light", kind); d.color = rgb(color); d.energy = power
    if kind == "AREA": d.size = size
    elif kind != "SUN": d.shadow_soft_size = size
    for k, v in more.items(): setattr(d, k, v)
    o = put("light", d); o.location = at; o.rotation_euler = (Vector(to) - Vector(at)).to_track_quat("-Z", "Y").to_euler(); return o

# --- the scene. x is right, y is away from the camera ------------------------------------------------------------------

creature("cindra-wyvern", (-1.08, 0.55, 0.06), 38, 1.75)
creature("vitrix-m6", (1.27, -0.35, -0.12), -52, 1.42)
dark = stone("dark rock", 0x1A1430, 0x4A3560, 2.2); ground(dark)
MOON = (0.4, 26, 5.7); moon(MOON, 6.9, (0.66, -0.64, 0.40), stone("moon rock", 0x8A7C92, 0xFFF4E4, 2.6, 0.012, 1.0), molten(MOON, 6.9))

rng = np.random.default_rng(8)
for x, y, z, s in ((-2.75, 0.2, 0.0, 0.62), (-2.2, 1.9, 0.0, 0.8), (2.5, 1.4, 0.0, 0.9), (2.35, -0.7, -0.05, 0.38), (-0.52, 0.0, -0.05, 0.20), (-1.9, -0.6, -0.1, 0.3)):
    me = hewn(rng, s, 16, (1, 1, 0.8)); me.materials.append(dark); o = put("rock", me); o.location = (x, y, z); o.rotation_euler = rng.uniform(0, 6, 3)
debris = stone("debris", 0x6A5570, 0xE8D0D0, 1.5)
for i in range(70):  # what has come off the moon already
    s = 0.03 + 0.22 * rng.random() ** 4; y = rng.uniform(3, 20); me = hewn(rng, s * (1 + y * 0.05), 12); at = (rng.normal(0.2 + y * 0.10, 0.35 + y * 0.10), y, rng.uniform(0.9, 3 + y * 0.42)); turn = rng.uniform(0, 6, 3)
    if at[0] < -0.03 * (y + 6.2): continue  # the wyvern's head stays clear
    me.materials.append(debris); o = put("debris", me); o.location = at; o.rotation_euler = turn
back = stone("card back", 0x1C1838, 0x2A2450, 6.0, 0.05, 0.35); gold = lamp("card gold", 0xFFB45E, 2.4)
card((0.60, 3.6, 3.05), (62, 34, 38), 0.60, back, gold); card((0.26, 1.6, 1.95), (104, -30, -20), 0.52, back, gold); card((-0.02, -0.7, 0.98), (72, 24, 16), 0.50, back, gold)
def sparks(n, mid, spread, material, size):
    for _ in range(n):
        me = hewn(rng, size * rng.uniform(0.4, 1.3), 5, (0.6, 0.6, 1.4)); at = Vector(mid) + Vector(rng.normal(size=3) * spread); turn = rng.uniform(0, 6, 3)
        if abs(at.x - 0.2) < 0.45: continue  # not on the cards
        me.materials.append(material); o = put("spark", me); o.location = at; o.rotation_euler = turn
sparks(70, (-1.3, 0.5, 1.2), (0.9, 0.9, 0.8), lamp("ember", 0xFF7A30, 16), 0.012); sparks(45, (1.4, -0.1, 1.0), (0.6, 0.6, 0.8), lamp("frost", 0x50E8E0, 9), 0.011)

light("SUN", (-13, 9, 16), MOON, 0xFFEBDC, 5.2, angle=0.01)  # on the moon, so low that every crater has a shadow
light("AREA", (-0.6, 5.5, 4.6), (0, 0, 0.9), 0xFFE0C4, 900, 3.0)  # what the moon throws back, from behind them
light("AREA", (-4.0, 2.8, 1.6), (-1, 0.4, 1.2), 0xFF4FA0, 200, 0.8); light("AREA", (4.0, 2.4, 2.0), (1.2, -0.3, 1.1), 0x40E5D0, 260, 0.8)
light("AREA", (-1.4, -4.6, 3.4), (0, 0, 1.1), 0xB8C0FF, 48, 1.0)  # so faces can be read
light("POINT", (-0.42, -0.30, 0.95), (0, 0, 0), 0xFF7A2C, 14, 0.12)

world = bpy.data.worlds.new("world"); scene.world = world; world.use_nodes = True; world.node_tree.nodes["Background"].inputs[0].default_value = (*rgb(0x26264E), 1); world.node_tree.nodes["Background"].inputs[1].default_value = 0.12

d = bpy.data.cameras.new("camera"); camera = put("camera", d); scene.camera = camera; d.lens = 45; at, to = Vector((0.05, -6.2, 0.42)), Vector((0.05, 0, 0.98)); camera.location = at; camera.rotation_euler = (to - at).to_track_quat("-Z", "Y").to_euler(); d.dof.use_dof = True; d.dof.focus_distance = 6.2; d.dof.aperture_fstop = 2.4

# --- the render: linear color with alpha and depth, for title.py ----------------------------------------------------------

scene.render.engine = "CYCLES"; c = scene.cycles; c.samples = 48 if QUICK else 512; c.use_denoising = True; c.max_bounces = 6; c.sample_clamp_indirect = 5
gpu = bpy.context.preferences.addons["cycles"].preferences
for kind in ("OPTIX", "CUDA", "METAL", "HIP"):  # else the processor
    try: gpu.compute_device_type = kind; gpu.get_devices()
    except TypeError: continue
    if any(x.type == kind for x in gpu.devices):
        for x in gpu.devices: x.use = x.type == kind
        c.device = "GPU"; break
r = scene.render; r.resolution_x, r.resolution_y = W, H; r.film_transparent = True; scene.view_settings.view_transform = "Raw"; bpy.context.view_layer.use_pass_z = True
r.image_settings.media_type = "MULTI_LAYER_IMAGE"; r.image_settings.file_format = "OPEN_EXR_MULTILAYER"; r.filepath = os.path.abspath(f"{WORK}/scene.exr"); os.makedirs(WORK, exist_ok=True); bpy.ops.render.render(write_still=True)
