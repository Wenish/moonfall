"""An apprentice of the Order on his first watch. The archive gives him three small memories to keep in the air."""
from people import *
from people.dynasties import *

TURN = 0.15
fig=Figure("m",muscle=.88,heavy=.94,turn=-19,hip=(5,14),hips=(-.018,-.012,0),sway=-6,lean=3,look=(9,17,-5),
           hands=((.235,.842,.196),(-.206,.716,.182)),elbows=((1,-.8,-.4),(-1,-.6,-.5)),feet=((.106,.072),(-.09,-.034)))
PERSON=p=Person(fig,rim="nocthra",side=1)
h=Head(fig,skin=0x7E4F48,eyes=LILAC,brows=INK,lip=0x64343F,jaw=.98,chin=1.04,cheek=1.08,nose=1.02,bridge=.93,
       open=.82,eye=1.02,smile=.32,glow_eyes=.4,marks=lambda t,q: draw(t,step(.034,.024,np.hypot(q[:,0],q[:,1]-.72))*(q[:,2]>.1),STAR,1))
p.add(h.part(tris=752),short(h,0x2B2342,top=.115,front=.09,side=.022,wild=.75,flow="left",tris=356))
tunic(p,INK,SILVER,STAR,False)
p.add(sleeve(fig,0,0x4C4478,"cloth",t1=.86,loose=.022,crease=.006,tris=205),sleeve(fig,1,0x4C4478,"cloth",t1=.86,loose=.022,crease=.006,tris=205))
p.add(jacket(fig,0x584F88,"cloth",low=.735,open=.032,sleeves=(.3,.3),collar=0,loose=.024,crease=.006,tris=420,paint=piping(fig,SILVER,.032,glow=0)),
      cowl(fig,LILAC,high=.046,thick=.024,tris=215),belt(fig,SILVER,y=.728,wide=.015,over=.036,tris=92))
court(p,0x3A356A,SILVER,.545,16,.03,.185)
s=lift(p,0,0x7E4F48)
gesture(p,1,"open",(-.42,.14,.86),(0,1,0),0x7E4F48)
vessel(p,s+v(.004,.068,.03),.088,STAR,.1)
vessel(p,v(.352,1.205,-.02),.064,ICE,.45)
vessel(p,fig.wrist[1]+v(-.05,.145,.05),.072,LILAC,.7)
