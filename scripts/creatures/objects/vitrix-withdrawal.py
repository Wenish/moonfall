from people import *
from people.vaults import *

PERSON = p = Diorama(rim="vitrix")
TURN = -0.25
for x,y,z,r in [(.08,.98,.1,1.16),(-.6,.68,-.14,.62),(.56,.55,-.17,.54)]:
    p.fleet((x,y,z),r,(14,5,-14),ICE)
p.piece(move(box((0,0,0),(.92,.12,.49)),(-.28,.14,0),turn(0,0,-12)),IRON)
p.towers([(.48,.02,0,.17),(.63,.02,0,.26)])
for i in range(3):
    p.pilgrim((-.34+i*.16,.21-i*.035,.05),.19,INK,SUN)
p.piece(rod((.04,.19,0),(.08,.81,0),.088,.037),ICE,"holo",.55)
p.add(burst((.36,.19,.13),.32,SUN))
