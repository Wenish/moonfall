"""Leviathan-Class Worldship. A pearl city rides the shadow of a living wing."""
from kit.eternity import *

TABLE_ATLAS = 230

MIST, SEA, NAVY = 0xABD4E1, 0x157B89, 0x272153


def build(c):
    c.add("cowl",stone([(.099,-.464),(.236,-.193),(.278,.111),(.206,.32),(.088,.403)],
                       (0,.73,0),(0,-.133,1),shades(SEA),wide=(1.18,.509)),
          both(block([(.151,.692,.239,.082),(.221,.691,.401,.069),(.149,.743,.524,.031)],
                     shades(NAVY),sides=6)),mat="jelly",rough=.036)
    eyes(c,(.179,.752,.331),.097,out=.54,iris=TIDE,glow=.62,tall=.63)
    for s in PAIR:
        root=(s*.179,.738,-.069)
        units=dict(follow=(root,.684,.27),phase=s*.077+.15)
        c.add(f"fin {s}",plate([(s*.196,.704,-.04),(s*.487,.811,-.041),(s*.682,1.241,-.073)],
                              .284,.048,[(0,NAVY),(.6,SEA),(1,TIDE)],face=(s*-.53,1,0),
                              outline=[(0,.84),(.19,1),(.57,.713),(1,.071)],cup=.292,twist=s*.51),
              [plate([(s*.197,.738,z),(s*.416,.86,z-.045),(s*.628,1.16,z*.19-.071)],
                     .021,.012,TIDE,face=(s*-.62,1,0),outline="blade") for z in (-.169,.026,.142)],
              mat="jelly",glow=.148,**units)
        c.add(f"tendrils {s}",[ribbon([(s*.138,.704,z),(s*.252,.47,z-.188),
                                      (s*(.152+.083*i),.269,z-.23),(s*(.352-.09*i),.022+.072*i,z-.367)],
                                     .032,.014,[(0,NAVY),(.656,0x584ABE),(1,TIDE)],
                                     few=6,twist=s*.58) for i,z in enumerate((-.24,-.079,.094,.226))],
              mat="energy",follow=(root,.854,.432),phase=.28+s*.068)
    c.add("spire",turned([(.054,.796),(.076,.857),(.038,1.193),(.011,1.358)],color=shades(MIST)),
          [tower(x,.826,z,h,.052,MIST) for x,z,h in ((-.093,.077,.218),(.116,.065,.286),
                                                     (.027,.164,.195),(-.053,-.152,.319))],
          mat="ceramic",rough=.033)
    c.add("habitats", [ball((x,y,z),(.127,.154,.13),[(0,SEA),(.47,TIDE),(1,MIST)],n=8)
                       for x,y,z in ((-.094,1.019,.077),(.122,1.065,.065),(.046,.957,.164),
                                     (-.089,1.147,-.142),(0,1.217,0))],mat="jelly",glow=.307)
