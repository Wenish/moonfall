"""Forge-Class Troop Carrier. Slabs of volcanic glass shelter the six hot drop chambers."""
from kit.eternity import *

TABLE_ATLAS = 230


def build(c):
    def hull(m):
        return m.turn(x=.233,z=-.24).move(y=.596)
    c.add("frame",hull(box((0,.094,0),(.698,.302,1.067),shades(INKSTONE),taper=.81)),
          hull(box((0,.27,-.043),(.481,.176,.958),shades(IRON),taper=.78)),
          hull(box((0,.152,.521),(.561,.277,.199),shades(0x3E284E),taper=.826)),
          mat="metal",rough=.028,fine=.022)
    c.add("bridge",hull(box((0,.194,.621),(.398,.048,.026),HEAT)),
          hull(box((0,.359,.167),(.154,.018,.361),0xA760EF)),mat="glow",glow=.632)
    for s in PAIR:
        for i,z in enumerate((-.29,.003,.301)):
            c.add(f"tile {s} {i}",hull(box((s*.314,.184,z),(.235,.218,.334),
                                             shades(0x614E6A),turn=(-.207,0,s*.423),taper=.87)),
                  hull(box((s*.241,-.154,z),(.312,.374,.231),shades(IRON),taper=.691)),
                  mat="ceramic",rough=.024,fine=.021)
            c.add(f"seam {s} {i}",hull(box((s*.263,-.286,z),(.327,.053,.176),HEAT)),
                  hull(box((s*.314,.212,z+.178),(.146,.032,.022),HEAT)),
                  mat="glow",glow=.593)
        c.add(f"engine {s}",hull(turned([(.139,-.079),(.168,.103),(.193,.292)],
                                        (s*.241,.132,-.312),(0,0,-1),shades(INKSTONE))),
              hull(hoop(.194,.038,.044,GOLD,n=8).move(s*.241,.133,-.59)),mat="metal",rough=.042)
        c.add(f"blast {s}",hull(rod((s*.241,.134,-.539),(s*.241,.134,-.765),.164,
                                    [(0,FLARE),(1,HEAT)],.35,sides=8)),
              mat="glow",glow=.72,follow=((s*.241,.61,-.473),.369,.136))
