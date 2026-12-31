"""Vault Sentinel. Three floating legs guard a rotating bloom with a molten centre."""
from kit.eternity import *

TABLE_ATLAS = 230


def build(c):
    for i in range(3):
        a = i*TAU/3+1.04
        def leg(m):
            return m.turn(y=a)
        field = drift(.42,.13+i*.36)
        c.add(f"tibia {i}",
              leg(block([(0,.618,.136,.069),(0,.522,.362,.091),(0,.239,.407,.06),
                         (0,.044,.51,.019)],shades(IRON),sides=5,cap=(0,0))),
              leg(plate([(0,.566,.417),(0,.396,.483),(0,.173,.446)],
                        .137,.058,shades(BONE),outline="blade")),
              leg(box((0,.31,.421),(.171,.061,.152),GOLD)),mat="ceramic",rough=.033,**field)
        c.add(f"joint {i}",leg(crystal((0,.47,.369),(0,.68,.491),.073,0xAC66FA,sides=5)),
              mat="crystal",glow=.26,**field)
    c.add("dais",turned([(.027,.427),(.205,.635),(.278,.651),(.263,.712),(.184,.709)],
                        color=shades(GOLD),sides=6), mat="metal",rough=.029)
    c.add("light", ball((0,.914,0),.371,[(0,HEAT),(.56,FLARE),(1,0xFFF0C4)],n=12),
          mat="eye",glow=.65,**drift(.54))
    for i in range(3):
        a = i*TAU/3+.7
        c.add(f"leaf {i}",
              plate([(0,.597,.132),(0,.932,.312),(0,1.274,.459)],
                    .179,.068,shades(BONE),outline="blade",cup=-.39).turn(y=a),
              plate([(0,.703,.298),(0,.887,.385),(0,1.087,.419)],
                    .089,.029,shades(INKSTONE),outline="scale").turn(y=a),
              rod((0,.705,.325),(0,1.083,.444),.016,FLARE).turn(y=a),
              mat="metal",rough=.025,**orbit(.264))
