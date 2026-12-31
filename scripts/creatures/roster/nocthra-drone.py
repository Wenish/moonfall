"""Architect Drone. The four comers of a broken stone lens case hover apart."""
from kit.eternity import *

TABLE_ATLAS = 236


def build(c):
    c.add("lens",ball((0,.673,.053),(.456,.456,.379),
                      [(0,0xBC3F43),(.6,FLARE),(1,0xFFF4B4)],n=12),mat="eye",glow=.68)
    c.add("shutter", hoop(.283,.073,.124,INKSTONE,n=10).move(y=.673),
          hoop(.234,.024,.129,GOLD,n=14).move(y=.673),mat="metal",rough=.036)
    for i in range(4):
        def jaw(m):
            return m.turn(z=i*TAU/4+.21).move(y=.673)
        field = drift(.58,i*.31)
        c.add(f"hinge {i}",jaw(box((0,.388,0),(.378,.172,.344),shades(BONE), taper=.57)),
              jaw(box((0,.424,-.149),(.184,.219,.135),shades(IRON), taper=.872)),
              jaw(box((0,.345,.176),(.207,.041,.048),GOLD)),
              mat="painted",rough=.029,finish=dict(crack=.92),**field)
        c.add(f"seal {i}",jaw(plate([(0,.36,.183),(0,.432,.184),(0,.471,.172)],
                                  .039,.018,FLARE,outline="blade")),
              jaw(crystal((0,.5,0),(0,.634,-.136),.062,0xA067E7,sides=4)),
              mat="glow",glow=.5,**field)
    c.add("teeth",[box((0,.304,.166),(.07,.093,.079),BONE).turn(z=a).move(y=.673)
                   for a in np.arange(4)*TAU/4-.58],mat="metal",rough=.03)
