from people import *
from people.vaults import *

PERSON = p = Diorama(rim="vitrix")
# Her arms and the cantilevered lintel follow the same line.
TURN = -0.03
p.pilgrim((0,.26,0),.77,INK,ICE,.77)
p.halo((0,.915,-.19),.32,.016,LILAC)
for side in [-1,1]:
    for j in range(2):
        x = side*(.54+.16*j)
        p.piece(box((x,.61,-.24),(.093,1.22,.24)),IRON)
        p.piece(rod((x,.08,-.11),(x,1.2,-.11),.011),ICE,"neon",.72)
p.piece(box((0,1.28,-.24),(1.62,.125,.34)),SILVER)
p.halo((0,.09,0),.39,.021,ICE,(0,0,0))
p.add(bits([(.39*math.sin(a),.66+.49*math.cos(a),.13) for a in np.arange(0,TAU,.29)],.025,"holo",LILAC,"suspended",glow=.5))
