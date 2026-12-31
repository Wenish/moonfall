"""A translator draws seals on the water at the ambassador's direction."""
from people import *
from people.dynasties import *

TURN = 0.12
fig=Figure("m",muscle=.94,heavy=.96,turn=-18,hip=(6,18),sway=-6,hips=(-.022,-.014,0),lean=-2,
           look=(1,15,-4),hands=((.29,.865,.122),(-.173,.765,.187)),feet=((.117,.088),(-.081,-.012)))
PERSON=p=Person(fig,rim="vitrix",side=1)
h=Head(fig,skin=0x42958A,eyes=SUN,brows=NAVY,lip=0x374050,glow_eyes=.56,marks=speckles,cheek=1.22,
       chin=1.19,open=.65,bridge=.86,jaw=1.1,tilt=.023,old=.46)
p.add(h.part(tris=766),short(h,0x7C98BD,top=.152,front=.08,side=.035,wild=.22,flow="back",tris=350))
fins(p,h,.96,LILAC)
tunic(p,NAVY,BRASS,ICE)
p.add(jacket(fig,0x17647E,"silk",low=.737,open=.045,loose=.019,paint=piping(fig,PEARL,.045),tris=464),
      collar(fig,PEARL,high=.071,flare=.055,gap=54,trim=ICE),pauldron(fig,1,BRASS,1.16,layers=2,trim=ICE))
court(p,0x216579,ICE,.558,37,-.114)
a=lift(p,0,PEARL)
gesture(p,1,"card",(.71,.27,.41),color=PEARL)
drifter(p,a+v(0,.122,0),.087,.15)
for i in range(3):
    c=v(-.294-.044*i,1.284-.134*i,-.03)
    halo(p,c,.049,ICE,(90,19,0),.17*i,.009)
    p.add(afloat(glint(ball(c,.022),ICE,"signet",43),.17*i))

