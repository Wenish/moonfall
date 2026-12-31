from people import *
from people.vaults import *

PERSON = p = Diorama(rim="cindra")
# Etched blade sections rotate around a spine of light.
TURN = -0.19
def point(x,y,z):
    return (x+.54*(y-.71),y,z)
p.piece(rod(point(0,.05,0),point(0,.46,0),.043),INK)
p.piece(rod(point(0,.38,0),point(0,1.53,0),.018,.008),SUN,"neon",1)
for j in range(6):
    p.piece(rod(point(-.05,.09+.038*j,0),point(.047,.09+.038*j,0),.014),GOLD,"gold")
p.tile([(-.32,.08),(-.05,-.05),(.25,.11),(.19,-.05),(0,-.15),(-.29,-.014)],point(0,.43,.01),GOLD,(0,0,-26),"gold")
p.spark(point(0,.427,.055),.062,SUN)
for j in range(5):
    for side in [-1,1]:
        h = .188 if j==4 else .105
        pts = [(side*x,y) for x,y in [(.018,-.092),(.113,-.022),(.038 if j==4 else .102,h),(.018,.045)]]
        p.tile(pts,point(0,.54+j*.19,0),IVORY if side==-1 else COPPER,(0,18*(j-2),-28),"metal")
for i in [-1,1]:
    p.piece(rod(point(i*.19,.48,-.09),point(i*.153,1.38,-.09),.014,.005),0xFF543B,"neon",.85)
