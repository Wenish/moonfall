from people import *
from people.vaults import *

PERSON = p = Diorama(rim="cindra")
TURN = 0.03
p.towers([(i*.1,.04,-.1,.12+.245*abs(i)/7+.06*math.sin(i*7)) for i in range(-7,8)])
for i in [-1,1]:
    p.tile([(-.09,.02),(.09,.02),(.09,-.65),(0,-.53),(-.09,-.65)],(i*.55,.92,.04),RED,(0,22*i,8*i),"silk")
p.halo((0,.83,0),.42,.024,SUN)
p.halo((0,.83,0),.36,.012,SUN)
for i in range(10):
    a = TAU*i/10
    p.tile([(0,.34),(.056,.19),(0,.124),(-.056,.19)],(0,.83,.02),GOLD,(0,0,i*36),"gold",.38)
p.spark((0,.83,.05),.121,SUN)
p.piece(fuse(*[ball((i*.071,.058+.028*math.cos(i),.36),.038) for i in range(-9,10)]),INK)
