"""Reef Guardian. The reef clings to a broad coral crab whose claws are ripe with light."""
from kit.eternity import *

TABLE_ATLAS = 236

RUST, RED, JADE = 0xA5374D, 0xEE585B, 0x277163


def build(c):
    c.add("shell",stone([(.164,.267),(.349,.427),(.321,.585),(.21,.703)],color=shades(JADE),
                        wide=(1.15,.92),seed=9),mat="painted",rough=0,finish=dict(crack=.94))
    eyes(c,(.143,.568,.284),.103,out=.48,iris=FLARE,tall=1.0)
    for s in PAIR:
        c.add(f"legs {s}",[block([(s*.206,.347,z,.074), (s*(.499-.054*i),.396,z*1.36,.05),
                                  (s*(.621-.046*i),.265,z*1.52,.063), (s*(.659-.027*i),.009,z*1.42,.01)],
                                 [(0,JADE),(.55,RUST),(1,BONE)],sides=5,cap=(0,0))
                         for i,z in enumerate((-.16,.012,.172))],mat="ceramic")
        c.add(f"claw {s}",block([(s*.218,.361,.172,.064),(s*.409,.32,.244,.068),
                                  (s*.455,.502,.356,.092)],shades(RUST),sides=5,cap=(0,0)),
              [block([(s*.472,.43,.354,.079), (s*(.47+.095*k),.571,.387,.092),
                      (s*(.486+.114*k),.699,.407,.07),(s*(.485+.042*k),.792,.398,.018)],
                     [(0,RUST),(.63,RED),(1,BONE)],sides=5,cap=(0,0))
               for k in PAIR],mat="ceramic")
        c.add(f"pearl {s}",ball((s*.473,.61,.431),.196,TIDE,n=8),mat="jelly",glow=.49)
    for i,(x,z,h) in enumerate(((-.231,-.045,.337),(-.058,.025,.506),(.163,-.038,.398))):
        c.add(f"reef {i}",block([(x,.594,z,.055),(x+.017,.817,z,.05),(x+.083,.638+h,z-.013,.036)],
                                shades(RED),sides=5),
              [rod((x+.021,.786,z),(x+.135*s,.528+h,z+.047*s),.046,shades(RED),.69) for s in PAIR],
              mat="hide",follow=((x,.648,z),.483,.16),phase=.21*i)
    c.add("kelp",[plate([(0,.57,-.08),(.173*k,.73,-.012),(.417*k,.817,-.15)],
                         .114,.026,shades(0x98BF49),outline="leaf") for k in PAIR],mat="painted")
