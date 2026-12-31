from people import *
from people.vaults import *

PERSON = p = Diorama(rim="mosshara")
TURN = 0.23
p.tile([(-.4,.46),(-.26,.47),(0,.26),(.26,.47),(.4,.46),(.35,-.19),(0,-.52),(-.35,-.19)],(0,.61,0),INK,thick=.19)
for side in [-1,1]:
    for i in range(4):
        f = 1-.121*i
        p.tile([(x*side*f,y*f) for x,y in [(0,-.06),(.18,-.19),(.44,.09),(.41,.258),(.17,.12),(.012,.08)]],(0,.83-.166*i,.136+.031*i),[0x39B487,0x39816F,OCEAN,IRON][i],(0,side*15,0),"metal",thick=.084)
        p.piece(rod((.04*side,.73-.161*i,.206+.027*i),(.28*side*f,.8-.161*i,.156+.023*i),.016),JADE,"neon",1)
    p.crystal((.415*side,.961,.036),.24,JADE,(0,0,-43*side))
p.crystal((0,.674,.275),.19,SUN)
