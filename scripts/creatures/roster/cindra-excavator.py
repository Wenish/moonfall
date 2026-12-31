"""Molten Excavator. Four braced legs and a hot pick wheel beneath a lava tank."""
from kit.eternity import *

TABLE_ATLAS = 236


def build(c):
    for sx in PAIR:
        for sz in PAIR:
            claw(c,f"arm {sx} {sz}",(sx*.157,.439,sz*.171),(sx*.413,.583,sz*.292),
                 (sx*.521,.221,sz*.387),(sx*.541,.055,sz*.427),.089)
    c.add("kiln",box((0,.467,-.056),(.529,.406,.614),shades(IRON),taper=.894),
          box((0,.559,-.07),(.551,.152,.549),INKSTONE),mat="ceramic",rough=.027,fine=.021)
    c.add("tank",turned([(.213,.607),(.172,.961)],(0,0,-.09),color=[(0,0xC2271D),(.76,HEAT),(1,FLARE)]),
          mat="energy",glow=.59)
    c.add("cage",turned([(.213,.891),(.223,.975),(.118,1.064)],(0,0,-.09),color=shades(IRON)),
          [rod((0,.611,.21),(0,.961,.179),.022,INKSTONE).turn(y=a).move(z=-.09)
           for a in np.arange(5)*TAU/5], mat="metal",rough=.022)
    c.add("cutter", turned([(.224,.189),(.232,.289),(.18,.413),(.03,.662)],
                           (0,.453,0),(0,0,1),shades(0x9B6551),sides=9),
          [plate([(0,.189,.289),(.116,.178,.408),(.082,.007,.663)],
                 .068,.058,shades(IRON),face=(0,1,0),outline="fin").turn(z=a).move(y=.453)
           for a in np.arange(6)*TAU/6],mat="metal",rough=.046)
    c.add("teeth", hoop(.244,.021,.026,HEAT).move(y=.453,z=.297),
          both(box((.169,.683,.209),(.122,.046,.043),HEAT)),mat="glow",glow=.692)
