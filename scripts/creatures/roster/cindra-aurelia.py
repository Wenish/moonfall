"""Aurelia. A double crown on gimbals, two orbits stitched into her train and a captive sun."""
from people import *
from people.dynasties import *

WIDE = 1.02
SHOT = 0.52
TURN = -0.09
fig = Figure("f",hips=(.016,-.008,0),hip=(-5,-16),turn=18,sway=5,lean=-2,look=(1,-10,3),
             hands=((.288,.866,.165),(-.262,.633,.077)),feet=((.072,-.04),(-.100,.09)),heel=.02)
PERSON = p = Person(fig,rim="cindra",side=1)
h = Head(fig,skin=0xC78556,eyes=0xFFC447,brows=0x231327,lip=0x90203E,glow_eyes=.48,open=.73,
         jaw=.97,cheek=1.24,bridge=1.03,tilt=.021,lips=1.04,brow_shape=(.5,.7),
         marks=lambda t,q: draw(t,line(q[:,0],.012)*(q[:,1]>.59)*(q[:,2]>.15),SUN,.78))
p.add(h.part(tris=800),hair(h,loose(-1.15,12,106,wave=.091,wide=1.30,seed=7)+fringe("middle",.43,1.24),
                            0x261931,tips=0x721F41,tris=550))
tunic(p,IVORY,BRASS,SUN)
court(p,IVORY,BRASS,.748,13,.038,.163)
mantle(p,WINE,SUN,-.15,.961,.29,True)
cuirass(p,BRASS,SUN,"gold")
trim_arms(p,BRASS,SUN,2)
for k in (-1,1):
    p.add(Part(rod(h.at(k*.37,.41,.02),h.at(k*.41,-.08,.1),.008,.014),"gold",BRASS,32,"drop"))
c = h.at(0,.44,-.92)
halo(p,c,.274,SUN,(90,0,0),.25,.016)
halo(p,c,.232,SUN,(78,33,0),.75)
s=lift(p,0,BRASS)
gesture(p,1,color=BRASS)
halo(p,s,.081,SUN,(70,-13,0),.2,.009)
p.add(afloat(glint(ball(s,.055),SUN,"sun"),.2),
      afloat(Part(rod(s-v(0,.085,0),s-v(0,.24,0),.016,.008),"gold",BRASS,40,"scepter"),.2))

