"""The Hollow Pilgrim. Six peoples have dressed it, and nobody knows whose moon it carries."""
from people import *
from people.dynasties import *

WIDE = 1.02
SHOT = 0.40
TURN = -0.07
fig=Figure("m",muscle=.98,heavy=1.24,turn=9,hip=(-4,-8),hips=(.012,-.022,0),sway=4,lean=2,look=(7,-9,5),shoulders=1.12,
           hands=((.318,.62,.09),(-.285,.80,.188)),elbows=((1,-.1,-.6),(-1,-.5,-.5)),feet=((.118,-.04),(-.11,.08)))
PERSON=p=Person(fig,rim="nocthra",side=-1)
BONE,MOON=0xB4A9A0,0xB9A2FF
Y,R=.868,.086
C=lambda x,y,z: fig.at_chest(v(x,y,z))
bore=rod(C(0,Y,-.4),C(0,Y,.4),R)
h=Head(fig,skin=INK,eyes=INK,brows=INK)
# the mask: a smooth egg of ceramic. Its apertures open and close on their own
def holes(t):
    q=h.inside(t.p); x,y,z=q.T
    front=z>.05
    u,w=x/.088,(y-.10)/.088
    row=np.floor(w); shift=(row%2)*.5
    d=np.hypot(((u+shift)%1)-.5,(w%1)-.5)
    size=.20+.13*np.sin(row*2.3+np.floor(u+shift)*1.7)
    on=front*(np.abs(x)<.285)*(y>.15)*(y<.94)
    draw(t,step(.07,0,d-size)*on,0x120E1E)
    lit=(np.sin(row*5.1+np.floor(u+shift)*3.3)>.62)
    draw(t,step(.05,0,d-size*.62)*on*lit,MOON,1)
    draw(t,line(z-.02,.012),BRASS)
face_=h.put(ball((0,.50,.02),(.375,.565,.455)))
p.add(Part(face_,"bone",BONE,430,"mask",.0032,paint=holes,fine=1.8),
      Part(fuse(fig.throat),"leather",INK,70,"neck"))
hooded=cut(h.put(fuse(ball((0,.55,-.09),(.475,.66,.56)),rod((0,.98,-.30),(0,1.12,-.62),.22,.05),rod((0,.12,-.14),(0,-.30,-.16),.42,.56),k=.10)),
           h.put(ball((0,.47,.42),(.385,.60,.50))),h.put(box((0,-.62,0),(3,.6,3))),k=.02)
def weave(t):
    x,y,z=h.inside(t.p).T
    d=np.sqrt((x/.385)**2+((y-.47)/.60)**2+((z-.42)/.50)**2)
    draw(t,line(d-1.10,.028),BRASS,.35)
p.add(Part(hooded,"cloth",0x5B3A6A,380,"hood",.0046,paint=weave))
p.add(suit(fig,0x3B3358,"cloth",low=.70,arms=(1,1),tris=900,loose=.014,crease=.005,cutter=[bore],
           paint=bands(fig,BRASS,at=(.62,.66,.93),wide=.011,glow=0)))
# rims of the opening, in front and behind, and what floats in it
for k,z in ((1,.093),(-1,-.088)):
    p.add(Part(ring(C(0,Y,z),R+.004,.0135,fig.chest@turn(90,0,0)),"gold",BRASS,190,f"rim{k}",
               paint=lambda t: draw(t,step(.004,.0,np.abs(np.linalg.norm((t.p-C(0,Y,0))@fig.chest*v(1,1,0),axis=1)-R+.007)),MOON,1)))
c=C(0,Y,.022)
def craters(t):
    q=(t.p-c)/.046
    n=noise(q*2.1+7,4)
    draw(t,step(.56,.62,n),0x7F62D8,.8)
    draw(t,step(.44,.30,n),0xFFFFFF,1)
p.add(afloat(Part(ball(c,.046),"neon",MOON,120,"moon",.0036,glow=.9,paint=craters,fine=1.6),0,.12))
# what every people gave it: gold of Aureth, pearl of Nerys, crystal of Kharuun, ceramics of Vorkath, silk of Elyndra
p.add(pauldron(fig,0,BRASS,1.12,layers=3,trim=None,up=1.22,mat="gold",tris=150),pauldron(fig,1,0x2B8C92,1.05,layers=2,trim=GLASS,up=1.15,tris=120),
      cowl(fig,OCHRE,high=.036,wide=1.12,thick=.026,tris=210),
      guard(fig,"arm",0,.58,.90,IRON,face=20,span=110,trim=MAGMA),guard(fig,"arm",1,.58,.92,PEARL,face=20,span=110),
      belt(fig,LEATHER,y=.728,wide=.021,over=.022,tris=110),belt(fig,WINE,y=.692,wide=.015,tilt=(.022,.01),over=.03,name="sash",tris=110),
      pouch(fig,48,.690,LEATHER,(.052,.058,.032),on=grow(fig.body,.026)),pouch(fig,-58,.688,DUST,(.046,.05,.03),on=grow(fig.body,.026)))
for tint,length,gap,spread,start,trim_,k in ((0x4B3A78,.66,34,.13,.014,STAR,3),(WINE,.50,96,.16,.026,SUN,7)):
    cloth=skirts(fig,tint,"cloth",length=length,gap=gap,wind=(.05,.02,-.05),spread=spread,start=start,on=fuse(fig.trunk,*fig.leg),thick=.010,tris=380,ragged=.4,seed=k)
    def hem(t,cloth=cloth,trim_=trim_):
        a,b=cloth.field.uv(t.p).T
        draw(t,line(a-.80,.014)+line(a-.87,.008),trim_,.7)
        draw(t,step(.30,.22,np.abs(((b*14)%1)-.5)+np.abs(a-.835)*14),trim_,.5)
    cloth.paint=hem
    p.add(cloth)
for i in (0,1): p.add(combat(fig,i,LEATHER,t=.62,tris=190))
# a staff with a lamp from somewhere nobody can point to
a=gesture(p,1,"fist",(-.1,0,1),color=INK)
gesture(p,0,"relaxed",(.12,-1,.3),color=INK)
foot,top_=v(a[0]-.012,.012,a[2]+.02),v(a[0]+.01,1.31,a[2]-.01)
hook=strand([top_-v(0,.05,0),top_+v(0,.03,0),top_+v(-.05,.065,.02),top_+v(-.096,.03,.03)],[.013,.012,.010,.006],steps=14)
p.add(Part(fuse(strand([foot,(foot+top_)/2+v(.012,0,.006),top_],[.012,.0145,.0125],steps=12),hook),"leather",0x6B4436,170,"staff"))
e=top_+v(-.096,-.052,.03)
p.add(afloat(glint(ball(e,(.024,.034,.024)),MOON,"lamp",60),.3,.2,0),
      Part(fuse(ring(e+v(0,.032,0),.019,.006),ring(e-v(0,.030,0),.019,.006),rod(e+v(0,.034,0),e+v(0,.08,0),.0045)),"gold",BRASS,110,"lantern"))
