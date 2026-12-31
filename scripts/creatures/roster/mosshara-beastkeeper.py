"""The bell and the panniers of a young pack animal."""
from people import *
from people.dynasties import *

SHOT = 0.05
TURN = 0.08
fig=Figure("f",muscle=1.15,heavy=1.06,hip=(4,10),hips=(-.066,-.029,0),turn=-13,sway=-2,lean=8,
           look=(12,23,-7),hands=((.235,.641,.124),(-.27,.787,.206)),feet=((.068,.07),(-.175,-.072)))
PERSON=p=Person(fig,rim="mosshara",side=1)
h=Head(fig,skin=0xB77554,lip=0x79323C,eyes=SUN,old=.6,marks=fault,smile=.42,jaw=1.08,open=.66,chin=1.03,
       cheek=1.1,bridge=1.06)
p.add(h.part(tris=702),hair(h,loose(-.164,9,96,wide=1.37,seed=2)+fringe("left",.42,1.18),0x89695B,tris=448))
desert(p,h,0x215354,OCHRE)
court(p,DUST,GLASS,.384,62,-.093)
gesture(p,0,"open",(.23,-1,.43))
a=gesture(p,1,"fist",(-.29,-.32,1))
p.add(Part(rod(a,a-v(0,.121,0),.015,.046),"gold",BRASS,65,"bell"),glint(ball(a-v(0,.161,0),.021),GLASS,"clapper"))
crystal_back(p,(.314,.006,.064),1.14,freight=True,angle=-22)

