from people import *
from people.vaults import *

PERSON = p = Diorama(rim="vitrix")
TURN = -0.26
C = (0,.7,0)
at = lambda x,y,z=0: (C[0]+x, C[1]+y, C[2]+z)
# the face is a map of the ground below: plates of rock, and the fault lines between them
p.tile([(.45*math.cos(a),.45*math.sin(a)) for a in np.arange(36)*TAU/36],C,OCEAN,mat="metal",thick=.08)
PLATES = [([(-.05,.02),(-.03,.27),(-.21,.32),(-.33,.14),(-.24,.03)],0x2E8FA6),([(0,.02),(.02,.29),(.17,.30),(.31,.17),(.19,.02)],0x3F6FC4),
          ([(.02,-.04),(.20,-.03),(.36,-.02),(.30,-.22),(.10,-.16)],0x2E8FA6),([(-.02,-.06),(.07,-.20),(.16,-.33),(-.04,-.36),(-.13,-.17)],0x5B62B8),
          ([(-.07,-.02),(-.25,-.02),(-.36,.01),(-.31,-.21),(-.17,-.19)],0x3F6FC4)]
for n,(points,tint) in enumerate(PLATES):
    p.tile(points,at(0,0,.066+.012*(n%2)),tint,mat="metal",thick=.05)
fault = lambda *points: p.piece(strand([at(x,y,.098) for x,y in points],[.007]*len(points)),ICE,"neon",.85,.006)
fault((-.36,.03),(-.2,.0),(-.03,-.01),(.18,0),(.37,.03)); fault((-.01,.33),(.0,.15),(-.02,-.01),(-.06,-.18),(-.17,-.31)); fault((-.02,-.01),(.09,-.15),(.21,-.30))
# the ring, and a rim of light in it
p.halo(at(0,0,.03),.49,.048,GOLD,glow=0)
p.halo(at(0,0,.085),.425,.012,ICE)
for n in range(24):
    p.piece(move(box((0,.49,0),(.016,.062 if n%6==0 else .034,.03),.004),at(0,0,.075),turn(0,0,n*15)),IVORY if n%6==0 else INK,"gold")
# three needles: down, home, and where it hums
for j,(a,tint) in enumerate([(32,ICE),(151,SUN),(262,0xFF5678)]):
    p.tile([(-.042,-.03),(0,-.13),(.042,-.03),(.026,.18),(0,.40),(-.026,.18)],at(0,0,.135+j*.034),tint,(0,0,a),"holo",.7,.03)
p.piece(ball(at(0,0,.25),.055),GOLD,"gold")
p.spark(at(0,0,.295),.03,IVORY)
# it hangs on a loop, and the crystal it hears with is in it
p.halo(at(0,.62,0),.085,.022,GOLD,glow=0)
p.crystal(at(0,.62,.02),.10,LILAC)
for side in (-1,1): p.crystal(at(side*.60,.10,0),.085,ICE,(0,0,side*-12))
