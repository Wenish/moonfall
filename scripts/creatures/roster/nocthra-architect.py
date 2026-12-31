"""The Eighth Architect. A broken wheel of eight temples around a patch of night."""
from kit.eternity import *

TABLE_ATLAS = 320


def build(c):
    for i in range(8):
        angle = i*TAU/8 + .22
        def segment(mesh):
            return mesh.turn(z=angle).move(y=.71)

        field = drift(.64, i*3/8)
        c.add(f"vault {i}", segment(box((0, .44, 0), (.145, .42, .205), INKSTONE, taper=1.35)),
              segment(box((-.072, .483, .12), (.101, .275, .102), shades(BONE), taper=1.3)),
              segment(box((.073, .401, .114), (.098, .23, .126), shades(0xAF96B7), taper=1.25)),
              segment(box((.016, .49, -.106), (.158, .22, .082), BONE)),
              mat="painted", finish=dict(crack=.65), rough=.03, fine=.018, **field)
        for y in (.446, .483, .556):
            c.mark(f"vault {i}", vec([[-.133,y,.178],[-.057,y,.178]]) @ euler(z=angle).T + [0,.71,0],
                   .008, 0x61314F, .91)
        c.add(f"hinge {i}", segment(box((0, .58, 0), (.283, .047, .233), GOLD)),
              segment(rod((0, .318, .196), (0, .513, .196), .022, FLARE)),
              segment(turned([(.052, 0), (.057, .029), (.036, .045)],
                             (0, .533, .157), (0, 0, 1), GOLD)), mat="metal", rough=.025, **field)
        c.add(f"gate {i}", segment(crystal((0, .291, 0), (0, .179, 0), .055, FLARE, sides=4)),
              segment(box((0, .553, .196), (.036, .042, .016), FLARE)),
              segment(box((0, .634, .105), (.202, .018, .018), 0xBA73FF)),
              mat="glow", glow=.68, **field)
    c.add("fold", hoop(.202, .017, .023, 0xA64BF4).move(y=.71), mat="energy")
    c.add("parallax", [crystal((.145*np.cos(a), .71+.148*np.sin(a), 0),
                              (.126*np.cos(a), .71+.125*np.sin(a), .028), .014, 0xD6B3FF, sides=4)
                       for a in np.arange(7)*TAU/7], mat="glow", glow=.6, **orbit(.4))
