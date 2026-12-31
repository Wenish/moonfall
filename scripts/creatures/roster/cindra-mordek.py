"""The Iron Heir wears a scar across his right eye and a twin-bore gun in place of his hand."""
from people import *
from people.dynasties import *

WIDE = 1.08
TURN = -0.26
fig=Figure("m",muscle=1.46,heavy=1.19,shoulders=1.15,hip=(-4,-14),hips=(.02,-.028,0),turn=24,sway=5,
           lean=2,look=(5,-13,4),hands=((.309,.608,.04),(-.316,.777,.251)),
           elbows=((1,.12,-.84),(-.25,-.93,-.18)),feet=((.132,-.063),(-.173,.111)))
PERSON=p=Person(fig,rim="cindra")
def scar(t,q):
    x,y,z=q.T
    draw(t,line(x+.19-.29*(y-.49),.014)*(z>.064)*(abs(y-.48)>.036),0xF59676)
    draw(t,line(x+.113-.26*(y-.49),.008)*(z>.064)*(y<.42),0xA93A2E)
h=Head(fig,skin=0xC98D6D,eyes=MAGMA,brows=INK,lip=0x854540,stubble=.74,marks=scar,glow_eyes=.42,
       nose=1.21,jaw=1.29,cheek=1.01,brow_shape=(.18,1.16),chin=1.29,open=.67,old=.51)
p.add(h.part(tris=836),short(h,0x382738,top=.165,front=.068,nape=.27,wild=.54,tris=434))
tunic(p,COAL,IRON,MAGMA,heavy=True)
foundry(p,1.47)
p.add(pauldron(fig,0,IRON,1.45,layers=3,trim=MAGMA,up=1.46),pauldron(fig,1,RUST,1.2,layers=2,trim=MAGMA),
      guard(fig,"arm",0,.56,.95,IRON,span=127,trim=MAGMA),pack(fig,COAL,(.22,.23,.12),tubes=4,trim=MAGMA))
court(p,RUST,MAGMA,.452,58,.138)
gesture(p,0,"fist")
auger(p,1)

