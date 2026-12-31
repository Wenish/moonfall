"""Neon Stampede: more hooves, claws and light than any street is wide."""
import importlib.util, os
from people import *

ACID, AMBER = 0x9CFF5A, 0xFFB84A
PERSON = p = Person(rim="mosshara"); HEIGHT = 1.8
def animal(id):
    s = importlib.util.spec_from_file_location(id, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "roster", f"{id}.py")); m = importlib.util.module_from_spec(s); s.loader.exec_module(m); return m.PERSON.parts
for n, (at, by, size) in enumerate((((0.02, 0.0, 0.30), 16, 0.92), ((-0.44, 0.10, -0.22), 24, 0.74), ((0.46, 0.12, -0.30), 4, 0.72))): p.add(shifted(animal("mosshara-raptor"), at, turn(0, by, 0), size, f"n{n}"))
for n, (x, y, z) in enumerate(((-0.70, 0.22, 0.1), (-0.60, 0.58, 0.0), (0.68, 0.30, 0.1), (0.72, 0.66, 0.0), (-0.24, 1.10, -0.3), (0.30, 1.12, -0.3))): p.add(glow_line([(x, y, z + 0.16), (x * 1.12, y + 0.05, z - 0.40)], 0.014, (ACID, AMBER)[n % 2], f"track{n}", ends=(1, 0.1), tris=40))
