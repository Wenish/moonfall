"""A court musician, lifting the keys of a levitating instrument to send messages across the gulf."""
from people import *
from people.dynasties import *

TURN = 0.16
fig=Figure("f",hip=(7,18),hips=(-.019,0,0),turn=-23,sway=-7,lean=-3,look=(6,19,-7),
           hands=((.217,.748,.214),(-.063,.911,.249)),elbows=((1,-1,-.5),(-1,-.45,-.4)),
           feet=((.092,.09),(-.08,-.058)),heel=.017)
PERSON=p=Person(fig,rim="vitrix",side=1)
h=Head(fig,skin=0xDFAD99,eyes=0x478D91,lip=WINE,smile=.68,tilt=.027,nose=.87,cheek=1.26,
       chin=.86,open=.8,freckles=.43)
p.add(h.part(tris=767),pulled(h,0x4C2332,locks=fringe("right",.44,1.4),tris=326),
      Part(ball(h.at(0,.94,-.406),.061),"hair",0x492536,105,"bun"),
      Part(ring(h.at(0,.918,-.406),.061,.011,turn(-23,0,0)),"gold",BRASS,105,"band"))
tunic(p,0x683B38,IVORY,ICE)
court(p,BRASS,SUN,.718,18,-.057)
p.add(jacket(fig,BRASS,"silk",low=.733,open=.039,paint=piping(fig,SUN,.039),tris=470),
      collar(fig,IVORY,"silk",high=.077,gap=58,flare=.042,trim=SUN))
s=lift(p,0,IVORY)
gesture(p,1,"point",(.88,-.23,.6),color=IVORY)
p.add(afloat(Part(fuse(*[rod(s+v(-.098+i*.047,-.054,0),s+v(-.09+i*.055,.115+i*.022,0),.014,.021)
                       for i in range(5)]),"gold",BRASS,170,"pipes"),.17))
for i in range(3):
    q=fig.shoulder[1]+v(-.138-.038*i,.063-.087*i,.026)
    p.add(afloat(disc(q,.033,ICE,"transponder",tilt=(18,-28,0),tris=44),.28*i))

