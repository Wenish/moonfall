from people import *
from people.vaults import *

PERSON = p = Diorama(rim="mosshara")
TURN = 0.12
p.piece(ball((0,.23,0),(.62,.32,.62)),OCEAN,"suit")
for n in range(3):
    x = (n-1)*.47
    y = 1.26-.24*abs(n-1)
    p.fleet((x,y,0),.52 if n!=1 else .82,(9,0,-21*(n-1)),JADE)
    p.piece(rod((x*.84,.41,0),(x,y-.055,0),.068,.015),JADE,"holo",.67)
    p.halo((x,y-.17,0),.13,.014,SUN,(9,0,0))
    p.add(bits([(x+.116*math.sin(i),.45+i*.043,.12*math.cos(i)) for i in range(11)],.024,"gold",SUN,str(n),glow=.65))
p.halo((0,.25,0),.68,.023,JADE,(7,0,0))
