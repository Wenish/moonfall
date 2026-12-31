"""The scanner's vane points down into the fault, toward the river below."""
from people import *
from people.dynasties import *

TURN = 0.27
fig=Figure("m",muscle=.92,heavy=.95,hip=(5,18),hips=(-.02,-.05,0),turn=-24,sway=-7,lean=15,
           look=(13,22,-6),hands=((.249,.756,.267),(-.298,.649,-.074)),feet=((.15,.153),(-.167,-.182)))
PERSON=p=Person(fig,rim="mosshara",side=1)
h=Head(fig,skin=0xA57459,eyes=SUN,jaw=1.11,chin=1.23,nose=1.29,open=.71,cheek=1.12,marks=fault,stubble=.6)
p.add(h.part(tris=627),short(h,0x382937,top=.186,wild=.9,tris=418),goggles(h,LEATHER,lens=GLASS,y=.48,up=0))
desert(p,h,LEATHER,0x20645D)
p.add(pack(fig,DUST,tubes=2,trim=SUN),pouch(fig,57,.672,OCHRE))
gesture(p,1,"fist")
a=gesture(p,0,"fist",(.26,-.21,.9))
p.add(Part(move(box((0,.036,0),(.111,.167,.075)),a,turn(33,21,-13)),"metal",DUST,95,"detector"),
      glint(box(a+v(.014,.061,.089),(.083,.057,.029)),GLASS,"scanner"),
      geode(a+v(0,-.036,.04),a+v(-.038,-.168,.146)))

