"""Solar Lance Interceptor. A long triple fork and two split turbine hoops on a bank."""
from kit.eternity import *

TABLE_ATLAS = 320


def build(c):
    def bank(m):
        return m.turn(x=-.53, z=.36).move(y=.593)

    c.add("spine", bank(block([(0,0,-.676,.045), (0,0,-.42,.117,.139),
                               (0,0,.065,.105,.094), (0,0,.58,.014)],
                              [(0,ROSE),(.4,GOLD),(1,FLARE)], sides=7)), mat="metal", rough=.032)
    c.add("glass", bank(block([(0,.105,-.34,.052), (0,.138,-.178,.084,.067),
                               (0,.078,.078,.039,.013)], 0x343B62, sides=6)), mat="crystal")
    for s in PAIR:
        c.add(f"sail {s}", bank(plate([(s*.055,0,-.07), (s*.21,.10,-.215), (s*.55,.31,-.54)],
                                      .156,.038,shades(ROSE),face=(0,1,0),outline="blade")),
              bank(plate([(s*.12,.046,-.155), (s*.245,.237,-.222), (s*.303,.436,-.322)],
                         .106,.029,BONE,face=(s,0,0),outline="fin")), mat="ceramic", rough=.025)
        c.add(f"collector {s}", bank(block([(s*.276,.15,-.36,.058,.078), (s*.189,.07,.048,.045,.063),
                                            (s*.124,0,.64,.005,.016)], shades(GOLD), sides=5)),
              bank(rod((s*.085,.012,-.06), (s*.55,.324,-.53), .039, GOLD,.3)), mat="metal", rough=.026)
        c.add(f"ray {s}", bank(rod((s*.185,.126,.024),(s*.124,.017,.65),.016,FLARE,.43)),
              bank(rod((s*.08,.066,-.04),(s*.444,.339,-.493),.016,FLARE,.5)), mat="glow", glow=.56)
        for j in range(2):
            arc = hoop(.209+j*.075, .026, .021, GOLD if j else BONE, 9, .17, np.pi-.17)
            c.add(f"arc {s} {j}", bank(arc.scale(s,1,1).turn(y=s*.25).move(z=-.53+j*.135)),
                  mat="metal", rough=.023, **drift(.28, .24*j+.13*s))
    c.add("star", bank(rod((0,0,.363),(0,0,.742),.042,FLARE,.12)),
          bank(rod((0,0,-.50),(0,0,-.78),.097,HEAT,.06)), mat="energy", glow=.68)
