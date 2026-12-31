"""A young ship officer folds the blue route around an uncharted world."""
from people import *
from people.dynasties import *

TURN = -0.19
fig=Figure("f",muscle=1.08,turn=26,hip=(-6,-15),sway=7,hips=(.017,-.012,0),lean=5,look=(10,-17,6),
           hands=((.06,.936,.201),(-.246,.762,.192)),elbows=((1,-.4,-.22),(-.74,-.86,-.54)),
           feet=((.118,-.071),(-.12,.106)))
PERSON=p=Person(fig,rim="vitrix")
h=Head(fig,skin=0x6090AE,eyes=ICE,brows=NAVY,lip=0x592F64,glow_eyes=.44,marks=speckles,cheek=1.3,
       tilt=.028,eye=1.05,open=.81,bridge=.76,chin=.95,smile=.09)
p.add(h.part(tris=812),short(h,SEA,flow="left",top=.121,front=.11,wild=.54,nape=.39,tris=364))
fins(p,h,.67,0x319798)
tunic(p,0x1C3956,PEARL,ICE)
p.add(collar(fig,SEA,trim=ICE),plating(fig,[(0,.962),(.069,.976),(.094,.932),(.076,.895),(0,.822)],
                                     0x338F88,trim=ICE),
      pauldron(fig,0,PEARL,layers=2),guard(fig,"arm",0,.61,.88,SEA,trim=ICE))
gesture(p,0,"point",(-.92,-.32,.39),color=PEARL)
s=lift(p,1,PEARL)
routes(p,s+v(.015,.04,.041),.158,ICE)

