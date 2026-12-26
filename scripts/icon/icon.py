"""
The game's icon: the crescent and star from the back of every card (`cardBack` in src/client/booster.ts), cut from amber and lit with Cycles.

  uv run --python 3.13 --with bpy python scripts/icon/icon.py [out.png] [--size 1024] [--dot]     # --dot: a small moon instead of the star
"""
import math
import os
import sys
import bpy
import numpy as np
from mathutils import Vector

args = sys.argv[1:]; SIZE = int(args.pop(args.index("--size") + 1)) if "--size" in args else 1024; DOT = "--dot" in args
OUT = os.path.abspath(next((a for a in args if a.endswith(".png")), "icon.png"))
def rgb(h): return tuple((x / 12.92) if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in (((h >> s) & 255) / 255 for s in (16, 8, 0)))

bpy.ops.wm.read_factory_settings(use_empty=True); scene = bpy.context.scene
def put(name, data): ob = bpy.data.objects.new(name, data); scene.collection.objects.link(ob); return ob
def solid(name, points, faces, material): me = bpy.data.meshes.new(name); me.from_pydata([tuple(p) for p in points], [], faces); me.materials.append(material); return put(name, me)

def paint(name, color, rough, own=0.0, metal=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True; p = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    for k, v in {"Base Color": (*rgb(color), 1), "Roughness": rough, "Metallic": metal, "Emission Color": (*rgb(color), 1), "Emission Strength": own}.items(): p.inputs[k].default_value = v
    return m
amber = paint("amber", 0xFFAE52, 0.45, 0.24)

# the card's own numbers: a circle of 74 with one of 58 taken out of it, 34 to the right. One unit is 100 of them
R, BITE, ASIDE = 0.74, 0.58, 0.34; TIP = math.acos((R * R + ASIDE * ASIDE - BITE * BITE) / (2 * R * ASIDE))
def crescent(steps=13, high=0.15, base=-0.10):
    """A ridge runs along its middle, and both sides fall away from it in flat cuts."""
    points, faces = [], []; end = R * np.array([math.cos(TIP), math.sin(TIP)]); inner = math.atan2(end[1], end[0] - ASIDE)
    for i in range(steps + 1):
        t = i / steps; a = TIP + (2 * math.pi - 2 * TIP) * t; b = inner + (2 * math.pi - 2 * inner) * t
        o = np.array([math.cos(a), math.sin(a)]) * R; n = np.array([ASIDE + math.cos(b) * BITE, math.sin(b) * BITE]); wide = np.linalg.norm(o - n); mid = o * 0.52 + n * 0.48
        points += [(*o, base), (*o, 0), (*mid, high * min(1, wide / 0.42)), (*n, 0), (*n, base)]
    for i in range(steps):
        for k in range(4): a = i * 5 + k; faces.append((a, a + 1, a + 6, a + 5))
    return solid("crescent", points, faces, amber)
def star(x, y, out, into, high, base=-0.10):
    ring = [((out if i % 2 == 0 else into) * math.sin(i * math.pi / 5) + x, (out if i % 2 == 0 else into) * math.cos(i * math.pi / 5) + y) for i in range(10)]
    return solid("star", [(x, y, high)] + [(*p, 0) for p in ring] + [(*p, base) for p in ring], [(0, 1 + (i + 1) % 10, 1 + i) for i in range(10)] + [(1 + i, 1 + (i + 1) % 10, 11 + (i + 1) % 10, 11 + i) for i in range(10)], amber)
def dot(x, y, r):
    import bmesh
    b = bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=2, radius=r); me = bpy.data.meshes.new("dot"); b.to_mesh(me); b.free(); me.materials.append(amber); o = put("dot", me); o.location = (x, y, 0); o.scale = (1, 1, 0.7); o.rotation_euler = (0.3, 0.2, 0.4)
crescent()
if DOT: dot(0.36, 0, 0.17)
else: star(0.365, 0, 0.255, 0.118, 0.085)

# the night of the card behind it, light around the moon
m = bpy.data.materials.new("night"); m.use_nodes = True; t = m.node_tree; p = next(n for n in t.nodes if n.type == "BSDF_PRINCIPLED"); where = t.nodes.new("ShaderNodeNewGeometry").outputs["Position"]
far = t.nodes.new("ShaderNodeVectorMath"); far.operation = "DISTANCE"; far.inputs[1].default_value = (0, 0, -0.10); t.links.new(where, far.inputs[0])
ramp = t.nodes.new("ShaderNodeValToRGB"); t.links.new(far.outputs["Value"], ramp.inputs[0]); e = ramp.color_ramp.elements; ramp.color_ramp.interpolation = "EASE"
e[0].position, e[0].color = 0.15, (*rgb(0x4E2E80), 1); e[1].position, e[1].color = 1.0, (*rgb(0x241848), 1)
t.links.new(ramp.outputs[0], p.inputs["Base Color"]); t.links.new(ramp.outputs[0], p.inputs["Emission Color"]); p.inputs["Emission Strength"].default_value = 0.42; p.inputs["Roughness"].default_value = 0.9; p.inputs["Specular IOR Level"].default_value = 0.1
solid("back", [(-3, -3, -0.10), (3, -3, -0.10), (3, 3, -0.10), (-3, 3, -0.10)], [(0, 1, 2, 3)], m)

def light(at, color, power, size):
    d = bpy.data.lights.new("light", "AREA"); d.color = rgb(color); d.energy = power; d.size = size; o = put("light", d); o.location = at; o.rotation_euler = (-Vector(at)).to_track_quat("-Z", "Y").to_euler()
light((-1.7, 2.3, 2.3), 0xFFF2DE, 150, 0.9); light((-2.6, -1.0, 0.8), 0xFF4FAD, 22, 1.0); light((2.6, -1.4, 1.0), 0xFFB070, 34, 1.0)
w = bpy.data.worlds.new("world"); scene.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (*rgb(0x8A6A9A), 1); w.node_tree.nodes["Background"].inputs[1].default_value = 0.35

# Discord cuts it round: the moon stays well inside that circle
d = bpy.data.cameras.new("camera"); d.type = "ORTHO"; d.ortho_scale = 2.16; c = put("camera", d); c.location = (-0.035, 0, 5); scene.camera = c
scene.render.engine = "CYCLES"; scene.cycles.samples = 256; scene.cycles.use_denoising = True; scene.cycles.device = "CPU"
r = scene.render; r.resolution_x = r.resolution_y = SIZE; scene.view_settings.view_transform = "Standard"; r.image_settings.file_format = "PNG"; r.image_settings.color_mode = "RGB"; r.filepath = OUT; bpy.ops.render.render(write_still=True)
