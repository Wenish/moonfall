"""A crown of branching coral, an attendant brood and a blade that grew from a reef."""
from people import *
from people.dynasties import *

SHOT = 0.44
WIDE = 1.18
TURN = 0.13
TABLE_TRIS = 3460
fig=Figure("f",muscle=1.07,hip=(7,17),hips=(-.026,-.016,0),turn=-24,sway=-8,lean=-2,look=(3,12,-5),
           hands=((.312,.721,.152),(-.251,.916,.206)),feet=((.119,.138),(-.073,-.057)),heel=.025)
PERSON=p=Person(fig,rim="vitrix",side=1)
h=Head(fig,skin=0x40C6B3,eyes=SUN,brows=NAVY,lip=0x573267,marks=speckles,glow_eyes=.85,cheek=1.29,
       bridge=.78,nose=.86,tilt=.03,eye=1.06,apart=.15,brow_shape=(.35,.57),lips=1.09,smile=.25)
locks=[]
for i in range(11):
    a=-1.8+.36*i
    x,z=np.sin(a),-np.cos(a)
    locks.append(([(0,1.03,0),(.32*x,.95,.39*z),(.52*x,.66,.57*z),(.68*x,.17,.63*z-.22),
                  (1.1*x,-.38,.78*z-.32),(.99*x,-1.29,.7*z-.43),(1.4*x,-1.72,.83*z-.61)],
                 [.076,.131,.106,.09,.081,.062,.008],[.071,.08,.055,.054,.046,.023,.006]))
p.add(h.part(tris=829),hair(h,locks+fringe("middle",.52,1.16),0x14315C,tips=ICE,glow_tips=.87,tris=561))
fins(p,h,1.12,0x4476B1)
for i in range(-2,3):
    a=h.at(i*.161,.76,.418-.056*i*i)
    b=h.at(i*.279,1.46-.126*abs(i),.19)
    p.add(Part(rod(a,b,.017,.007),"bone",PEARL,34,"rib"),glint(ball(b,.012),ICE,"pearl",22))
tunic(p,SEA,PEARL,ICE)
court(p,0x1E447A,ICE,.739,25,-.124,.186)
for i in range(3):
    y=.983-.068*i
    p.add(plating(fig,[(0,y-.048),(.086-i*.01,y),(.088-i*.01,y-.08),(0,y-.118)],PEARL,
                  mat="bone",trim=ICE,loose=.028-.006*i,tris=108))
for i in range(2):
    p.add(guard(fig,"arm",i,.58,.967,PEARL,face=18,span=108,trim=ICE))
a=gesture(p,0,"fist",(.26,.04,.85),color=PEARL)
gesture(p,1,"open",(-.36,.21,.84),(0,1,0),PEARL)
blade=sheet_of([(-.016,-.147),(.021,-.126),(.017,.081),(.126,.241),(.117,.403),(.022,.59),
                (.047,.388),(.028,.269),(-.025,.159)],a,(-8,-11,0),0xBE4C62,"coral",.036,"bone",
               paint=lambda t,x,y,d: draw(t,line(d+.018,.008),0xFFB674,.94),tris=189)
p.add(blade)
for i in range(3):
    drifter(p,v(.426*(-1)**i,1.248-.27*i,-.12+i*.119),.047+i*.004,i*.3,.5)

