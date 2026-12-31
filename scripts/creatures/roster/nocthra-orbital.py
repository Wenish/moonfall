"""Orbital Courier. An offset cockpit, three star drives and a tower of freight."""
from kit.eternity import *

TABLE_ATLAS = 236


def build(c):
    c.add("bridge",block([(-.159,.559,-.432,.169,.156),(-.164,.581,.18,.203,.185),
                          (-.211,.611,.574,.107,.128)],shades(0x614379),sides=7),
          box((.161,.566,-.086),(.571,.257,.361),IRON),
          box((-.238,.661,.436),(.275,.171,.306),BONE,taper=.739),mat="ceramic",rough=.034,fine=.02)
    c.add("visor",box((-.236,.681,.585),(.186,.062,.067),TIDE),mat="jelly",glow=.472)
    for i,hue in enumerate((0x94536A,0x885531,0x316C86)):
        y=.289+.265*i
        c.add(f"cargo {i}", box((.218,y,.024),(.365,.241,.848),shades(hue)),
              [box((.218,y,z),(.403,.269,.058),INKSTONE) for z in (-.29,.318)],
              box((.217,y,.448),(.226,.126,.017),BONE),mat="metal",rough=.023,fine=.022)
    for i,(x,y) in enumerate(((-.271,.31),(-.264,.937),(.381,.53))):
        c.add(f"motor {i}",turned([(.149,-.187),(.106,-.053),(.106,.069),(.033,.166)],
                                  (x,y,-.273),(0,0,1),shades(IRON)),
              hoop(.153,.033,.03,GOLD,n=10).move(x,y,-.445),
              mat="metal",rough=.025,**drift(.194,.23*i))
        c.add(f"drive {i}",rod((x,y,-.399),(x,y,-.688),.127,[(0,TIDE),(1,0xB55FFF)],.19),
              mat="energy",glow=.55,**drift(.194,.23*i))
    c.add("antenna",rod((-.174,.713,-.02),(-.207,1.191,-.117),.018,BONE),
          ball((-.207,1.191,-.117),.073,FLARE,n=6),mat="metal")
