from people import *
from people.vaults import *

PERSON = p = Diorama(rim="cindra")
# Both shadows touch at the point of succession.
TURN = 0.08
for side in [-1,1]:
    at = (side*.258, 1.05, -.24)
    p.add(disc(at, .245, INK, str(side), mat="suit", glow=0))
    p.halo(at, .253, .013, SUN)
    for i in range(4):
        x = side*(.37 + i*.112)
        h = .44 + i*.12
        p.piece(rod((x,0,.12),(x,h,.12),.013), GOLD, "gold")
        p.tile([(-.048,0),(.048,0),(.047,-.26),(0,-.36),(-.048,-.26)], (x,h,.126), RED, mat="silk")
        p.spark((x,h,.12),.022,SUN)
p.pilgrim((0,.04,.18),.55,INK,SUN,.76)
p.tile([(-.24,.14),(-.09,.056),(0,.19),(.09,.056),(.24,.14),(.17,-.05),(-.17,-.05)],(0,.76,.21),GOLD,mat="gold",glow=.38)
p.crystal((0,.79,.26),.074,RED)
p.halo((0,.03,.1),.48,.022,SUN,(0,0,0))
