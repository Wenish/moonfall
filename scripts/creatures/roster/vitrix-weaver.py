"""She hasn't touched the ground since her vows. What she ties a thread to forgets how heavy it was."""
from people import *
from people.dynasties import *

TURN = -0.13
STATURE = 0.90
fig=Figure("f",muscle=.98,hips=(.01,.045,0),hip=(-6,-12),turn=18,sway=6,lean=-4,look=(5,-14,6),
           hands=((.292,.905,.158),(-.272,.70,.182)),elbows=((1,-.9,-.3),(-1,-.35,-.5)),
           feet=((.05,-.07),(-.052,.03)),lift=(.105,.05),toes=(10,-8),heel=.05)
PERSON=p=Person(fig,rim="vitrix",side=-1)
h=Head(fig,skin=0xB88FA0,eyes=ICE,brows=0x6A6890,lip=0x7A3C6E,glow_eyes=.75,cheek=1.2,tilt=.03,eye=1.05,open=.7,nose=.9,bridge=.88,
       chin=.92,marks=lambda t,q: draw(t,(line(q[:,0],.010)*(q[:,1]>.6)+line(np.abs(q[:,0])-.15,.008)*(q[:,1]<.36)*(q[:,1]>.24))*(q[:,2]>.08),ICE,.9))
# her hair rises in one plume, as if she were sinking
locks=[]
for i in range(8):
    a=TAU*i/8
    x,z=np.cos(a),np.sin(a)
    k=1 if i%2 else .84
    locks.append(([(.05*x,.90,-.30+.05*z),(.15*x,1.10,-.34+.12*z),(.27*x+.03,1.36*k+.05,-.42+.20*z),(.25*x+.12,1.62*k,-.50+.19*z),(.17*x+.02,1.86*k,-.56+.13*z),(.24*x+.20,2.10*k,-.52+.10*z)],
                  [.06,.125,.150,.125,.085,.008],[.05,.10,.11,.095,.06,.008]))
p.add(h.part(tris=800),pulled(h,0x9298BC,locks=locks+fringe("left",.5,1.0),tips=0xD8E4FF,tris=600),
      Part(ring(h.at(0,1.0,-.33),.034,.010,turn(-14,0,0)),"metal",SILVER,90,"clasp"))
tunic(p,0x23305E,SILVER,ICE)
p.add(collar(fig,SILVER,"silk",high=.070,flare=.045,gap=46,trim=ICE),
      plating(fig,[(0,.965),(.072,.972),(.09,.918),(.05,.842),(0,.815)],LILAC,mat="silk",trim=ICE,loose=.016,tris=130))
court(p,0x33457E,ICE,.66,24,.10,.17)
p.add(guard(fig,"arm",0,.60,.93,SILVER,face=20,span=100,trim=ICE),guard(fig,"arm",1,.60,.93,SILVER,face=20,span=100,trim=ICE))
a=gesture(p,0,"open",(.42,.55,.72),(0,1,.2),0xB88FA0)
b=gesture(p,1,"claw",(-.55,-.1,.82),(0,1,0),0xB88FA0)


def burden(at, size, tint, seed, mat="metal", tris=54):
    rng=np.random.default_rng(seed)
    stone=hull([v(*at)+size*unit(rng.normal(size=3))*rng.uniform(.8,1) for _ in range(15)])
    p.add(afloat(Part(stone,mat,tint,tris,"burden",.005),seed*.17,.22))


loads=[(a,(.40,1.20,.06),.062,0x5A5E8C),(a,(.44,.86,.22),.044,BRASS),(a,(.17,1.26,.26),.036,0x5A5E8C),
       (b,(-.42,.98,.08),.066,0x4C5488),(b,(-.40,.60,.24),.048,RUST),(b,(-.26,.40,.30),.036,0x5A5E8C)]
threads={0:[],1:[]}
for n,(hand_,at,size,tint) in enumerate(loads):
    burden(at,size,tint,n+2)
    e=v(*at); m=(hand_+e)/2+v(.02*(-1)**n,-.035,.03)
    threads[0 if n<3 else 1]+= [strand([hand_,m,e],[.0052,.0042,.0052],steps=11),ring(at,size*.98,.0048,turn(20*n,0,35*(-1)**n))]
for k in (0,1): p.add(afloat(glint(fuse(*threads[k]),ICE,f"threads{k}",330),.2,.1))
# a gear wheel out of somebody's ship
at=v(-.27,1.17,.10)
p.add(afloat(Part(fuse(ring(at,.040,.011),*[box(at+v(.052*np.cos(k),.052*np.sin(k),0),(.017,.017,.018),.003) for k in np.arange(8)*TAU/8]),"metal",BRASS,150,"cog",.0038),.6,.25))
