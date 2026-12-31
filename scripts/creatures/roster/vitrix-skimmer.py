"""Glasswing Skimmer. Ribbed turquoise storm sails support an amber observation pod."""
from kit.eternity import *

TABLE_ATLAS = 230


def build(c):
    c.add("gondola",block([(0,.418,-.366,.03), (0,.429,-.085,.132,.112),
                           (0,.457,.216,.155,.121),(0,.487,.357,.052,.041)],shades(0x29305C)),
          rod((0,.506,-.179),(0,.707,-.031),.055,GOLD,.45),
          rod((0,.494,.208),(0,.704,.08),.055,GOLD,.45),mat="metal",rough=.045)
    c.add("windshield",ball((0,.504,.192),(.268,.168,.289),[(0,0xA33B2D),(.66,GOLD),(1,FLARE)]),
          mat="crystal",glow=.29)
    c.add("keel", block([(0,.672,-.485,.012),(0,.659,-.172,.066),(0,.731,.267,.063),
                         (0,.724,.513,.004)],shades(0xAA865A),sides=5),mat="metal")
    for s in PAIR:
        for i in range(3):
            z = .271-.208*i
            end=(s*(.678-.059*i),1.137-.132*i,.064-.273*i)
            c.add(f"sail {i} {s}",
                  plate([(0,.673,z),(s*.301,.716,z-.057),end],.159,.026,
                        [(0,0x23607A),(.451,0x47CBC7),(1,0xBBE7ED)],outline="blade",
                        face=(-s*.44,1,.232),cup=.24,twist=-s*.37),
                  mat="crystal",glow=.17,follow=((0,.651,z),.72,.163),phase=.22*i)
            c.add(f"rib {i} {s}",block([(0,.69,z,.039),(s*.286,.732,z-.043,.024),(*end,.008)],
                                       shades(0x28457F),sides=4),mat="metal",
                  follow=((0,.651,z),.72,.163),phase=.22*i)
    c.add("tail",ribbon([(0,.658,-.247),(0,.542,-.499),(.082,.239,-.615),(.112,.063,-.734)],
                        .043,.023,[(0,0x322862),(1,TIDE)],few=6),mat="energy",glow=.4,
          follow=((0,.687,-.264),.726,.37))
