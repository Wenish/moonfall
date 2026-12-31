"""Miniature architecture and costume silhouettes for the Echoes card paintings."""
from people import *

GOLD, SUN, IVORY, RED = 0xE89738, 0xFFDD69, 0xFFEAD2, 0xA92239
INK, IRON, SILVER, LILAC = 0x17172F, 0x3F446B, 0xB8C9ED, 0xBE84FF
JADE, ICE, OCEAN, COPPER = 0x58FFAD, 0x67F6FF, 0x166778, 0xB75632
TAU = math.tau


class Diorama(Person):
    def piece(self, shape, color, mat="metal", glow=0, voxel=.009):
        self.add(Part(shape, mat, color, 200, f"piece{len(self.parts)}", voxel, glow=glow))

    def halo(self, center, size, width, color, tilt=(90, 0, 0), glow=.6):
        self.piece(ring(center, size, width, turn(*tilt)), color, "neon" if glow else "gold", glow, min(width, .009))

    def spark(self, at, r, tint):
        self.piece(ball(at, r), tint, "neon", .96)

    def tile(self, points, at, color, tilt=(0, 0, 0), mat="metal", glow=0, thick=.035):
        def lip(t, x, y, d):
            draw(t, line(d + .012, .004), IVORY, .38)
        self.add(sheet_of(points, at, tilt, color, f"tile{len(self.parts)}", thick, mat, glow,
                          paint=lip, voxel=.007))

    def crystal(self, at, r, tint, tilt=(0, 0, 0)):
        pts = [(0, 1), (.43, .23), (.36, -.48), (0, -1), (-.47, -.37), (-.4, .31)]
        self.tile([(x*r, y*r) for x, y in pts], at, tint, tilt, "holo", .52, r*.46)
        self.piece(move(rod((0, -.72*r, .23*r), (0, .72*r, .23*r), .065*r), at, turn(*tilt)), IVORY, "neon", .9, min(.008, .074*r))

    def towers(self, places, color=IRON, lamps=SUN):
        solids, lit = [], []
        for x, y, z, h in places:
            solids.append(box((x, y+h/2, z), (.078, h, .10), .005))
            solids.append(rod((x, y+h, z), (x, y+h+.08, z), .032, .006))
            lit.extend(box((x, y+h-i*.054-.022, z+.051), (.053, .015, .016), .003) for i in range(int(h/.054)))
        self.piece(fuse(*solids), color)
        self.piece(fuse(*lit), lamps, "neon", .86, .007)

    def pilgrim(self, at, h, coat, light, arms=.66, face=1):
        def place(f): return move(f, at, turn(0, face*24, 0), h)
        robe = lathe([(0, 0), (.21, .02), (.11, .54), (.17, .72), (.09, .81), (0, .78)], deep=.71)
        self.piece(place(robe), coat, "silk")
        self.piece(place(ball((0,.894,0), (.108,.141,.121))), INK)
        self.piece(place(fuse(ring((0,.81,0),.12,.028), box((0,.908,.117),(.156,.034,.03)))), light, "neon", .87)
        self.piece(place(fuse(*[rod((i*.13,.73,0), (i*.33,arms,.048), .071,.041) for i in [-1,1]])), coat, "silk")
        self.piece(place(fuse(*[rod((i*.32,arms,.048), (i*.38,arms+.046,.098), .037) for i in [-1,1]])), light, "gold", .36)
        self.piece(place(rod((0,.71,.116),(0,.056,.152),.016,.008)),light,"neon",.72,.005)

    def fleet(self, at, size, tilt, accent):
        def part(f): return move(f, at, turn(*tilt), size)
        wing = plate(outline([(-.54,-.14),(-.36,.04),(0,.26),(.36,.04),(.54,-.14),(.18,-.08),(0,-.15),(-.18,-.08)]),.16)
        self.piece(part(wing), SILVER)
        self.piece(part(ball((0,.035,.1),(.163,.21,.14))), IRON)
        self.piece(part(ball((0,.077,.205),(.116,.09,.055))), accent, "holo", .83)
        for i in [-1,1]:
            self.piece(part(rod((i*.27,-.064,.02),(i*.27,-.34,.02),.039,.01)),accent,"neon",.92)
