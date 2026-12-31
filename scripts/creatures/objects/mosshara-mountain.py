from people import *
from people.vaults import *

PERSON = p = Diorama(rim="mosshara")
# An exposed geode wrapped in a root cage.
p.crystal((0,.7,0),.59,JADE,(0,-6,-9))
p.crystal((-.18,.79,.07),.36,ICE,(0,-15,27))
p.crystal((.245,.825,.058),.34,JADE,(0,20,-26))
for side in [-1,1]:
    for j in range(3):
        points = [(0,.16+.16*j,.14),(.32*side,.46+.14*j,.18),(.45*side,.74+.09*j,0),(.35*side,.94+.092*j,-.1)]
        p.piece(strand(points,[.03,.06,.051,.012]),COPPER,"gold")
        p.piece(strand([(x,y,z+.046) for x,y,z in points],.014),SUN,"neon",.85)
p.spark((0,.7,.22),.118,SUN)
p.halo((0,.7,.24),.15,.024,GOLD,glow=0)
