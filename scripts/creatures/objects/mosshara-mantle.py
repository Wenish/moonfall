from people import *
from people.vaults import *

PERSON = p = Diorama(rim="mosshara")
TURN = 0.17
for i in range(-4,5):
    for j in range(6):
        x = .081*i*(1+j*.144)+.06*math.sin(j*1.5)
        y = 1.08-j*.158-.043*abs(i)+.046*math.cos(i+j)
        z = -.216+.022*i*i-.055*j
        p.tile([(-.068,.076),(.067,.079),(.079,-.056),(.012,-.158),(-.08,-.051)],(x,y,z),[OCEAN,IRON,0x348578,GOLD][(i+j)%4] if abs(i)<4 else GOLD,(-18,i*-12,5*i),"silk",thick=.025)
p.halo((0,1.03,0),.327,.054,GOLD,(6,0,0),0)
p.halo((0,1.09,0),.327,.016,JADE,(6,0,0))
p.crystal((0,1,.374),.142,JADE)
for j in range(3):
    p.halo((0,.36+j*.22,0),.76-j*.072,.011,JADE,(6,-10,19-j*13))
