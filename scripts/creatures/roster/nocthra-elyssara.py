"""Elyssara. Every flask around her is an hour somebody else has forgotten."""
from people import *
from people.dynasties import *

WIDE = 1.10
SHOT = 0.36
TURN = 0.12
TABLE_TRIS = 3400
fig=Figure("f",hip=(7,16),hips=(-.024,-.006,0),turn=-22,sway=-7,lean=-3,look=(8,13,-6),
           hands=((.222,.858,.212),(-.300,.742,.126)),elbows=((1,-.9,-.35),(-1,-.3,-.6)),feet=((.094,.10),(-.072,-.04)),heel=.02)
PERSON=p=Person(fig,rim="nocthra",side=1)
h=Head(fig,skin=0xDDB1A6,eyes=0xB48BFF,brows=0x352A55,lip=0x9A3F74,shadow=0x5B3C93,glow_eyes=.55,cheek=1.28,tilt=.026,eye=1.08,open=.78,
       nose=.84,bridge=.86,chin=.88,jaw=.95,lips=1.03,smile=.22,
       marks=lambda t,q: draw(t,step(.021,.013,np.hypot(q[:,0],q[:,1]-.70))*(q[:,2]>.1)+step(.013,.008,np.hypot(np.abs(q[:,0])-.055,q[:,1]-.735))*(q[:,2]>.1),STAR,1))
# it falls to her shoulders, and then forgets to fall
locks=[]
for i in range(11):
    a=-1.95+.39*i
    x,z=np.sin(a),-np.cos(a)
    up=(.10,.52,.26)[i%3]
    locks.append(([(.05*x,1.03,.06*z),(.36*x,.92,.42*z),(.47*x,.56,.54*z-.04),(.66*x,.16,.70*z-.14),(1.00*x,.02+.3*up,.92*z-.24),(1.34*x,.12+up,1.02*z-.30),(1.58*x,.40+1.35*up,.98*z-.24)],
                  [.07,.135,.150,.135,.110,.075,.008],[.06,.075,.075,.07,.055,.04,.008]))
p.add(h.part(tris=822),hair(h,locks+fringe("middle",.5,1.1),0x3C2C6E,tips=0xB794FF,glow_tips=.55,tris=590))
tunic(p,0x2A2355,SILVER,STAR)
p.add(collar(fig,SILVER,"silk",high=.066,flare=.05,gap=58,trim=STAR),
      plating(fig,[(0,.955),(.058,.972),(.088,.93),(.066,.862),(0,.80)],SILVER,mat="metal",trim=STAR,loose=.014,ridge=.012,tris=150))
# two robes: a dark one, and one of sky over it
court(p,0x2E275E,SILVER,.74,14,.05,.15)
sky_=skirts(fig,LILAC,"holo",length=.60,gap=44,wind=(-.07,.03,-.05),spread=.215,start=.034,on=fuse(fig.trunk,*fig.leg),thick=.009,tris=380,sway=.5)
PLACES=[(-.215,.31),(-.165,.42),(-.185,.53),(-.12,.60),(-.095,.71)],[(.11,.70),(.165,.60),(.135,.47),(.215,.38),(.19,.25)]
def chart(t):
    a,b=sky_.field.uv(t.p).T
    for places in PLACES: stars(t,places)
    draw(t,line(a-.965,.014)+line(np.abs(b-.5)-.487,.008),STAR,1)
sky_.paint,sky_.clear=chart,.5
p.add(sky_)
for i in (0,1):
    p.add(sleeve(fig,i,LILAC,"silk",t0=.05,t1=.70,loose=.026,cuff=.02,crease=.005,tris=150,paint=bands(fig,STAR,at=(.66,),wide=.012)))
s=lift(p,0,0xDDB1A6)
gesture(p,1,"open",(-.6,-.12,.76),(0,1,0),0xDDB1A6)
vessel(p,s+v(.058,.080,.034),.100,STAR,.05,tris=84)
for i in range(8):
    a=math.radians(26+44*i)
    if 60<math.degrees(a)%360<112: continue
    tint=(STAR,ICE,0xFF9AD8)[i%3]
    vessel(p,(.40*np.sin(a),.80+.075*(i%3)+.05*np.cos(a),.33*np.cos(a)-.02),.058+.012*(i%2),tint,.13*i,mode=.5,tris=54)
