from people import *
from people.vaults import *

PERSON = p = Diorama(rim="nocthra")
# The rotating seal carries whole city blocks up with it.
TURN = 0.18
for j in range(3):
    p.halo((0,.19+j*.12,0),.49-j*.066,.046,IVORY,(10,0,0),0)
    p.halo((0,.13+j*.12,0),.52-j*.066,.015,SUN,(10,0,0))
for side in [-1,1]:
    for n in range(3):
        x,y,z = side*(.26+.19*n),.68-.09*n,.1*n
        p.piece(move(box((0,0,0),(.19,.15,.38)),(x,y,z),turn(8,20,-side*18)),IRON)
        p.towers([(x-.045*side,y+.04,z,.41-.06*n),(x+.052*side,y+.04,z,.25-.043*n)],SILVER,LILAC)
p.piece(rod((0,.24,0),(0,1.38,0),.092,.019), SUN, "neon", 1)
p.halo((0,1.06,0),.27,.013,SUN,(8,0,0))
p.add(burst((0,.47,.08),.36,SUN))
