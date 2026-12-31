"""The empty space along her recurved bow carries a single charged splinter."""
from people import *
from people.dynasties import *

TURN = -0.17
WIDE = 1.11
fig=Figure("f",muscle=1.18,hip=(6,14),hips=(-.018,-.036,0),turn=-31,sway=-8,lean=8,look=(2,26,-6),
           hands=((.377,.875,.231),(-.102,.927,.17)),elbows=((1,-1,.2),(-1,-.06,-.45)),
           feet=((.196,.132),(-.193,-.112)))
PERSON=p=Person(fig,rim="cindra",side=1)
h=Head(fig,skin=0xD59461,eyes=GLASS,brows=INK,lip=0x8D3546,marks=fault,glow_eyes=.71,tilt=.026,
       chin=.93,cheek=1.3,brow_shape=(.16,.86),open=.69,nose=.96)
p.add(h.part(tris=791),pulled(h,0x321B27,locks=braid([(0,.78,-.42),(-.33,.71,-.64),(-.89,.55,-.87),
      (-1.28,.1,-.71),(-1.57,-.53,-.6)],wide=.152)+fringe("left",.45,1.13),tris=581))
desert(p,h,LEATHER,0x336066,False)
p.add(pauldron(fig,1,0x229A92,1.33,layers=2,trim=GLASS,clear=.6))
a=gesture(p,0,"fist",(.61,-.21,.86))
b=gesture(p,1,"card",(.94,-.22,.61))
for k in (-1,1):
    end=a+v(.093,k*.43,-.036)
    bow=strand([a,a+v(.097,.136*k,.048),a+v(.062,.297*k,.015),end],[.016,.036,.025,.006])
    p.add(Part(bow,"metal",0x297A7C,138,"bow"),
          glint(rod(b,end,.0048),GLASS,"string",41))
p.add(geode(b,a+v(.279,-.033,.076),.019,SUN))

