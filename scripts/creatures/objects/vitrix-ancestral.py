from people import *
from people.vaults import *

PERSON = p = Diorama(rim="vitrix")
TURN = -0.22
for n in range(3):
    p.halo((0,.48+n*.12,0),.47+n*.04,.032,SILVER,(10+n*8,0,12-n*11),0)
    p.halo((0,.53+n*.12,0),.46+n*.04,.012,ICE,(10+n*8,0,12-n*11))
for i in range(7):
    a = i*TAU/7
    p.crystal((.56*math.sin(a),.88-.14*math.cos(a),.53*math.cos(a)),.168,LILAC,(0,0,math.sin(a)*-17))
p.crystal((0,.63,.63),.34,ICE)
for side in [-1,1]:
    p.tile([(-.12,.11),(.11,.14),(.1,-.08),(.03,-.18),(-.09,-.11)],(.32*side,.54,.50),IVORY,(0,side*26,side*-17),"bone")
    p.piece(rod((side*.25,.56,.55),(side*.38,.61,.545),.021),INK)
    p.spark((side*.31,.58,.57),.02,LILAC)
