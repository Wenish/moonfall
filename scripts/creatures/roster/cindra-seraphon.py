"""Three parts of an orbit. The duelist's golden half-mask controls both crescent blades."""
from people import *
from people.dynasties import *

WIDE = 1.04
TURN = 0.11
fig=Figure("m",muscle=1.24,hip=(5,11),hips=(-.013,-.041,0),turn=-29,lean=11,sway=-7,look=(3,21,-9),
           hands=((.346,.955,.235),(-.293,.611,-.133)),feet=((.21,.16),(-.21,-.16)))
PERSON=p=Person(fig,rim="cindra",side=1)
h=Head(fig,skin=0xCB8856,brows=INK,eyes=SUN,glow_eyes=.65,jaw=1.18,eye=.91,cheek=1.19,
       chin=1.21,nose=1.03,brow_shape=(.15,.93),smile=.24)
p.add(h.part(tris=780),short(h,0x201927,top=.16,front=.11,side=.036,flow="left",wild=.5,tris=492))
mask_=both(grow(h.local,.029),half((-.012,0,0),(1,0,0)))
mask_=both(mask_,box((-.18,.441,.36),(.37,.42,.55)))
p.add(Part(h.put(cut(mask_,ball((-.155,.474,.364),(.121,.046,.19)))),"gold",BRASS,172,"half-mask",.0032))
tunic(p,INK,BRASS,SUN,False,throat=False)
p.add(bare(fig,h,tris=422),top(fig,IVORY,"silk",low=.713,high=1,loose=.014,tris=276),
      collar(fig,IVORY,high=.08,flare=.035,trim=BRASS),pauldron(fig,1,BRASS,1.04,layers=2,trim=SUN))
court(p,IVORY,BRASS,.557,57,-.21,.16)
for i,k in enumerate((1,-1)):
    c=gesture(p,i,"claw",(.83*k,.28*k,1),color=WINE)+v(.052*k,.064*k,0)
    p.add(guard(fig,"arm",i,.62,.91,BRASS,trim=SUN))
    edge=[(.182*np.cos(a),.225*np.sin(a)) for a in np.linspace(-1.56,1.56,11)]
    edge+=[(.096*np.cos(a),.225*np.sin(a)) for a in np.linspace(1.56,-1.56,11)[1:-1]]
    p.add(afloat(sheet_of([(x*k,y) for x,y in edge],c,(0,-18*k,31*k),BRASS,"arc",.024,"gold",
                         paint=lambda t,x,y,d: draw(t,d>-.012,SUN,1),tris=206),i*.45,.27,.5))

