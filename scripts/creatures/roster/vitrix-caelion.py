"""Caelion. One of these bodies is the first one. None of them remembers which."""
from people import *
from people.dynasties import *

WIDE = 1.16
SHOT = 0.38
TURN = -0.08
TABLE_TRIS = 3500
fig=Figure("m",muscle=1.0,hips=(.014,.008,0),hip=(-4,-10),turn=14,sway=4,lean=-2,look=(4,-10,3),
           hands=((.276,.842,.150),(-.246,.772,.192)),elbows=((1,-.8,-.4),(-1,-.6,-.5)),feet=((.09,-.02),(-.082,.07)),heel=.02)
PERSON=p=Person(fig,rim="vitrix",side=-1)
FOIL=0xB8C4E8
def foil(t,q):
    x,y,z=q.T; u=np.abs(x)
    draw(t,(line(x,.012)*(y>.58)+line(u-.155+.25*(y-.30),.010)*(y>.14)*(y<.40)+line(y-.13,.010)*(u<.03))*(z>.05),FOIL,.6)
h=Head(fig,skin=0xC39A92,eyes=0x9FD8FF,brows=0x6C7094,lip=0x82525E,glow_eyes=.8,jaw=1.16,chin=1.26,cheek=1.05,nose=1.06,bridge=1.1,open=.56,
       tilt=.012,brow_shape=(.2,.2),marks=foil)
p.add(h.part(tris=812),hair(h,loose(-1.25,11,100,wave=.05,turns=.9,wide=1.32,seed=5)+fringe("middle",.36,1.2),0x8E96BE,tips=0xDCE8FF,tris=540))
tunic(p,NAVY,SILVER,ICE)
p.add(jacket(fig,0x1E2C66,"silk",low=.735,open=.05,loose=.02,collar=0,crease=.004,paint=piping(fig,FOIL,.05,glow=.5),tris=430),
      collar(fig,0x33458E,"silk",high=.096,flare=.058,gap=50,trim=ICE),
      plating(fig,[(0,.965),(.05,.955),(.036,.872),(0,.80)],SILVER,mat="metal",ridge=.012,trim=ICE,loose=.016,tris=110))
court(p,0x24357A,FOIL,.72,20,.07,.165)
mantle(p,0x1A2358,ICE,-.13,.88,.24)
cloth=p.parts[-1]; hem=cloth.paint
def heaven(t):
    hem(t)
    a,b=cloth.field.uv(t.p).T
    n=(np.floor(a*17)*7.13+np.floor(b*11)*3.7)%1
    draw(t,step(.13,.07,np.hypot((a*17)%1-.5,(b*11)%1-.5))*(n>.55)*(a>.1),0xE8F2FF,1)
cloth.paint=heaven
for i in (0,1): p.add(pauldron(fig,i,SILVER,1.02,layers=2,trim=ICE,up=1.2,tris=100))
gesture(p,0,"open",(.5,.35,.78),(0,1,.1),0xC39A92)
gesture(p,1,"open",(-.35,.55,.75),(.1,.3,-1),0xC39A92)
# rings that broke when he became many
def broken(at,r,tilt,cuts,tint,phase,wide=.0135):
    m=turn(*tilt)
    pieces=fuse(*[arc(at,r,s,e,m,wide,.0075) for s,e in cuts])
    def score(t):
        q=(t.p-v(*at))@m
        draw(t,line(q[:,1],.0034),tint,1)
    p.add(afloat(Part(pieces,"metal",FOIL,250,"broken ring",.0045,paint=score),phase,.24,.5))
broken(fig.at_chest(v(0,.975,0)),.262,(14,0,-9),[(8,74),(96,158),(186,262),(284,340)],ICE,.1)
broken(fig.at_hip(v(0,.70,0)),.292,(-11,0,12),[(20,96),(118,170),(200,300)],STAR,.5)
# the others, each a moment ahead or behind
POSES=(dict(sex="m",turn=-24,hip=(6,14),lean=2,sway=-7,look=(-4,20,-6),hands=((.30,1.10,.10),(-.20,.62,.16)),elbows=((1,-.2,-.6),(-1,-.2,-.5)),feet=((.10,.06),(-.08,-.03))),
       dict(sex="m",turn=26,hip=(-6,-14),lean=6,sway=8,look=(16,-16,6),hands=((.10,.90,.24),(-.31,1.02,.04)),elbows=((1,-.8,-.2),(-1,-.1,-.7)),feet=((.09,-.04),(-.10,.07))),
       dict(sex="m",turn=0,hip=(0,0),lean=-8,sway=0,look=(-12,0,0),hands=((.28,1.14,.0),(-.28,1.14,.0)),elbows=((1,0,-.4),(-1,0,-.4)),feet=((.08,0),(-.08,0))))
for n,(pose,at,size,tint) in enumerate(zip(POSES,((.315,.02,-.20),(-.335,.02,-.16),(.02,.14,-.34)),(.86,.86,.88),(0x5F8CFF,0x9A78FF,0x4C6CD8))):
    other=Figure(**pose); face=Head(other)
    robe=lathe([(0,.02),(.150,.02),(.128,.30),(.098,.58),(.080,.78),(0,.80)],deep=.72)
    ghost=fuse(grow(other.body,.010),face.put(ball((0,.54,0),(.36,.50,.44))),both(robe,box((0,.4,0),(.5,.78,.5))),*[other.hand(i,(.2*(1-2*i),.7,.4),(0,0,1),"open",1.1)[0] for i in (0,1)],
               strand([face.at(0,.9,-.3),face.at(0,.2,-.55),face.at(.1,-1.1,-.65)],[.05,.065,.012],[.03,.035,.01]),k=.016)
    def veil(t,at=v(*at),size=size,face=face,tint=tint):
        q=(t.p-at)/size; f=face.inside(q); u=np.abs(f[:,0])
        draw(t,line(f[:,1]-.46,.030)*(u>.06)*(u<.24)*(f[:,2]>.1),0xFFFFFF,1)
        draw(t,line(((q[:,1]*13)%1)-.5,.055)*(q[:,1]<.72),0xCFE2FF,.8)
    p.add(afloat(Part(move(ghost,at,None,size),"holo",tint,250,f"other{n}",.0062,glow=.30,clear=.62,paint=veil,ink=0,line=.6),.21*n,.2))
for i,(x,y,z,r) in enumerate(((.43,1.24,.02,.030),(-.45,1.30,0,.026),(.47,.52,.1,.024),(-.46,.66,.12,.028),(.18,1.44,-.1,.022),(-.17,1.47,-.12,.026))):
    p.add(afloat(glint(hull([v(x,y,z)+r*v(*d) for d in ((0,1.5,0),(0,-1.5,0),(.8,0,.3),(-.8,0,-.3),(.3,0,-.8),(-.3,0,.8))]),ICE if i%2 else 0xE4ECFF,"fragment",24),.16*i,.3))
