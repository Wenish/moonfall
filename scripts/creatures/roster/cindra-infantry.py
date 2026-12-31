"""Ceramic armor keeps the vents cool. A heavy thermal sidearm can fire through the hot exhaust."""
from people import *
from people.dynasties import *

TURN = -0.13
fig=Figure("m",muscle=1.27,heavy=1.21,shoulders=1.09,hip=(-3,-14),hips=(.013,-.026,0),turn=20,
           lean=9,sway=5,look=(8,-20,3),hands=((.212,.635,.156),(-.254,.878,.268)),
           feet=((.138,-.092),(-.184,.104)),elbows=((1,-.1,-.6),(-1,-.4,-.54)))
PERSON=p=Person(fig,rim="cindra")
h=Head(fig)
p.add(helmet(h,COAL,kind="closed",slit=MAGMA,trim=MAGMA,fin=False),pack(fig,RUST,tubes=3,trim=MAGMA))
tunic(p,0x312635,IRON,MAGMA,heavy=True,throat=COAL)
foundry(p,1.32)
trim_arms(p,IRON,MAGMA,2,1.19)
p.add(hold(fig,1,gun("heavy",metal=IRON,body=RUST,core=MAGMA,size=1.64),(-.27,.54,.91))[0])
gesture(p,0,"fist")

