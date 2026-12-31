"""Maeryn catches broken pieces of her glass lance before they reach her companion."""
from people import *
from people.dynasties import *

SHOT = 0.16
WIDE = 1.10
TURN = -0.07
fig=Figure("f",muscle=1.18,hip=(-8,-13),hips=(.03,-.028,0),turn=24,sway=7,lean=6,look=(4,-18,5),
           hands=((.317,.706,-.008),(-.259,.886,.242)),feet=((.109,-.061),(-.164,.105)))
PERSON=p=Person(fig,rim="mosshara")
h=Head(fig,skin=0xB87959,eyes=GLASS,lip=0x7D363E,brows=LEATHER,smile=.17,marks=fault,glow_eyes=.71,
       jaw=1.06,cheek=1.25,nose=1.13,chin=1.06,open=.69,brow_shape=(.1,.88))
p.add(h.part(tris=821),hair(h,loose(-.82,11,109,.135,spread=1.69,wide=1.39,seed=4)+fringe("right",.54,1.33),
                            0xB64921,tips=OCHRE,tris=534))
desert(p,h,LEATHER,0x306E65)
court(p,0x20565C,SUN,.443,59,.122)
for i in range(-2,3):
    p.add(geode(h.at(i*.175,.72,.411-.055*i*i),h.at(i*.332,1.54-.177*abs(i),.044),.022))
gesture(p,0,"claw",(.42,-.9,.21))
a=gesture(p,1,"fist",(-.18,.05,.94))
for i in range(-3,4):
    q=a+v(-.117*np.sin(.71*i),.173*i,.008*i)
    p.add(afloat(geode(q-v(-.016,.078,0),q+v(-.023,.074,0),.026),i/7+.5,.31))
crystal_back(p,(.272,.006,.151),.98,antlers=True)

