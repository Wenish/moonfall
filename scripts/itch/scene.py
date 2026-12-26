"""
The wide pictures of the itch.io page: the cover's dragons again, further apart, so the name or the Run button has room between them.
Everything is built by the functions of `scripts/cover/scene.py`; only where it stands is said here. `finish.py` finishes them.

  python scripts/itch/scene.py banner|embed [--quick] [--work dist/itch]      # with bpy. `make.sh` runs all of it
"""
import sys
from pathlib import Path

KIND = next(a for a in sys.argv if a in ("banner", "embed")); BANNER = KIND == "banner"
if "--work" not in sys.argv: sys.argv += ["--work", "dist/itch"]
source = Path("scripts/cover/scene.py").read_text(encoding="utf-8"); mark = "# --- the scene. x is right"; end = "# --- the render: "
assert mark in source and end in source, "scripts/cover/scene.py has changed: its headings are where this script cuts it"
exec(compile(source[:source.index(mark)], "scripts/cover/scene.py", "exec"))
W, H = (1920, 600) if BANNER else (1920, 1080)
if QUICK: W, H = W // 2, H // 2

side = 3.42 if BANNER else 2.45  # how far the dragons stand from the middle
creature("cindra-wyvern", (-side, 0.55, 0.06), 34, 1.72 if BANNER else 1.78)
creature("vitrix-m6", (side + 0.05, -0.1, -0.12), -50, 1.50 if BANNER else 1.72)
dark = stone("dark rock", 0x1A1430, 0x4A3560, 2.2); floor = ground(dark)
for v in floor.data.vertices: v.co.x = (v.co.x - 0.25) * 2.1  # a wider drop between the ledges
MOON = (0.5, 26, 5.0) if BANNER else (0.4, 26, 8.3); R = 4.0 if BANNER else 5.2
moon(MOON, R, (0.66, -0.64, 0.40), stone("moon rock", 0x8A7C92, 0xFFF4E4, 2.6, 0.012, 1.0), molten(MOON, R))

rng = np.random.default_rng(8)
for x, y, z, s in ((-side - 1.7, 0.2, 0.0, 0.62), (-side - 0.9, 2.0, 0.0, 0.8), (side + 1.3, 1.5, 0.0, 0.9), (side + 1.4, -0.7, -0.05, 0.42), (-side + (-1.2 if BANNER else 1.05), 0.1, -0.05, 0.22), (-side - 0.8, -0.8, -0.1, 0.3)):
    me = hewn(rng, s, 16, (1, 1, 0.8)); me.materials.append(dark); o = put("rock", me); o.location = (x, y, z); o.rotation_euler = rng.uniform(0, 6, 3)
debris = stone("debris", 0x6A5570, 0xE8D0D0, 1.5)
for i in range(60):  # what has come off the moon already, up and to the right of it
    s = 0.05 + 0.30 * rng.random() ** 4; y = rng.uniform(12, 24); k = rng.random(); me = hewn(rng, s * (1 + y * 0.03), 12)
    me.materials.append(debris); o = put("debris", me); o.location = (MOON[0] + R * (0.55 + 0.9 * k) + rng.normal(0, 0.7), y, MOON[2] + R * (0.15 + 0.5 * k) - (26 - y) * 0.09 + rng.normal(0, 0.8)); o.rotation_euler = rng.uniform(0, 6, 3)
if BANNER:  # the Run button lies where they would be on the other picture
    back = stone("card back", 0x1C1838, 0x2A2450, 6.0, 0.05, 0.35); gold = lamp("card gold", 0xFFB45E, 2.4)
    card((-1.15, 0.6, 1.98), (72, 24, 16), 0.50, back, gold); card((0.15, 1.6, 2.22), (104, -30, -20), 0.50, back, gold); card((1.35, 2.6, 2.32), (62, 34, 38), 0.52, back, gold)
def sparks(n, mid, spread, material, size):
    for _ in range(n):
        me = hewn(rng, size * rng.uniform(0.4, 1.3), 5, (0.6, 0.6, 1.4)); me.materials.append(material); o = put("spark", me); o.location = Vector(mid) + Vector(rng.normal(size=3) * spread); o.rotation_euler = rng.uniform(0, 6, 3)
sparks(70, (-side - 0.2, 0.5, 1.2), (0.8, 0.9, 0.8), lamp("ember", 0xFF7A30, 16), 0.014); sparks(45, (side + 0.1, -0.1, 1.0), (0.6, 0.6, 0.8), lamp("frost", 0x50E8E0, 9), 0.013)

light("SUN", (-13, 9, 16), (0.4, 26, 5.7), 0xFFEBDC, 5.2, angle=0.01)
for s in (-1, 1): light("AREA", (s * (side - 0.9), 5.5, 4.6), (s * side, 0, 0.9), 0xFFE0C4, 700, 3.0); light("AREA", (s * (side - 0.4), -4.6, 3.4), (s * side, 0, 1.1), 0xB8C0FF, 52, 1.0)
light("AREA", (-side - 2.9, 2.8, 1.6), (-side, 0.4, 1.2), 0xFF4FA0, 200, 0.8); light("AREA", (side + 2.7, 2.4, 2.0), (side, -0.3, 1.1), 0x40E5D0, 260, 0.8)
light("POINT", (-side + 0.66, -0.30, 0.95), (0, 0, 0), 0xFF7A2C, 14, 0.12)
world = bpy.data.worlds.new("world"); scene.world = world; world.use_nodes = True; world.node_tree.nodes["Background"].inputs[0].default_value = (*rgb(0x26264E), 1); world.node_tree.nodes["Background"].inputs[1].default_value = 0.12

d = bpy.data.cameras.new("camera"); camera = put("camera", d); scene.camera = camera; d.lens = 45
at, to = (Vector((0, -12, 0.55)), Vector((0, 0, 1.12))) if BANNER else (Vector((0, -9.2, 0.45)), Vector((0, 0, 1.18)))
camera.location = at; camera.rotation_euler = (to - at).to_track_quat("-Z", "Y").to_euler(); d.dof.use_dof = True; d.dof.focus_distance = -at.y; d.dof.aperture_fstop = 1.6

exec(compile(source[source.index(end):].replace("scene.exr", f"{KIND}.exr"), "scripts/cover/scene.py", "exec"))
