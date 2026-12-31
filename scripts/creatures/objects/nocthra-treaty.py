from people import *
from people.vaults import *

PERSON = p = Diorama(rim="nocthra")
TURN = 0.06
for i in [-1,1]:
    p.pilgrim((i*.5,.05,-.04),.99,RED if i==-1 else OCEAN,ICE if i==1 else SUN,.55,-i)
    p.pilgrim((i*.79,.18,-.33),.61,INK,SUN)
    p.piece(box((i*.54,.64,-.42),(.14,1.28,.21)),IRON)
    p.tile([(x*i,y) for x,y in [(0,.25),(.182,.25),(.182,-.25),(0,-.25),(.071,-.03),(-.024,.07)]],(i*.045,.72,.27),GOLD,(0,i*23,i*-17),"gold",.52)
p.halo((0,.61,-.58),.66,.031,LILAC)
p.add(burst((0,.73,.33),.26,SUN))
p.halo((0,.08,.1),.52,.026,SILVER,(0,0,0),0)
