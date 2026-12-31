"""Vaelor has the indigo skin and the long fluted gills of the trench nobility."""
from people import *
from people.dynasties import *

WIDE = 1.02
TURN = -0.14
fig=Figure("m",muscle=1.07,turn=24,sway=6,hip=(-5,-12),hips=(.02,-.014,0),look=(3,-12,6),
           hands=((.27,.609,-.03),(-.305,.916,.203)),feet=((.125,-.06),(-.123,.08)))
PERSON=p=Person(fig,rim="vitrix",side=-1)
h=Head(fig,skin=0x4166AB,eyes=0xFFD15C,lip=0x3C2156,brows=NAVY,cheek=1.23,chin=1.17,open=.77,
       bridge=.78,tilt=.021,jaw=1.07,smile=.18,marks=speckles,glow_eyes=.89)
p.add(h.part(tris=808),short(h,0x143A5F,top=.18,wild=.6,flow="back",many=8,tris=452))
fins(p,h,1.14,0x238ABA)
tunic(p,NAVY,BRASS,ICE)
cuirass(p,SEA,ICE,scale=1.27)
p.add(collar(fig,SEA,"silk",high=.087,flare=.058,gap=48,trim=ICE),
      jacket(fig,0x225782,"silk",low=.737,open=.076,collar=0,paint=piping(fig,BRASS,.076,glow=.12),tris=455))
for i in (0,1):
    p.add(pauldron(fig,i,PEARL,1.05,layers=2,trim=ICE),
          guard(fig,"arm",i,.6,.96,PEARL,face=28,span=95,loose=.027,trim=ICE))
mantle(p,0x1590A8,ICE,.271,.84,.245)
p.parts[-1].clear=.53
gesture(p,0,"relaxed",(.14,-1,.38),color=PEARL)
a=gesture(p,1,"fist",(-.1,.1,1),(1,0,0),PEARL)
coral(p,a,ICE,BRASS,(-.23,1,.024))

