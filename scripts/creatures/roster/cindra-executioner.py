"""A bellows chest and an edge that burns all the way to the heel."""
from people import *
from people.dynasties import *

TURN = 0.14
WIDE = 1.09
fig=Figure("m",muscle=1.67,heavy=1.29,shoulders=1.19,hip=(-5,-13),hips=(.01,-.043,0),turn=19,sway=4,
           lean=10,look=(7,-17,6),hands=((.341,.67,.09),(-.304,.70,.275)),
           feet=((.182,-.09),(-.18,.147)))
PERSON=p=Person(fig,rim="cindra")
h=Head(fig,skin=0x91634D,eyes=MAGMA,glow_eyes=.94,jaw=1.38,eye=.93,chin=1.31,open=.76,wide=1.09,brow_shape=(0,1))
p.add(h.part(tris=486),mask(h,IRON,trim=MAGMA),pack(fig,IRON,tubes=4,trim=MAGMA))
tunic(p,COAL,IRON,MAGMA,heavy=True)
foundry(p,1.52,RUST)
trim_arms(p,IRON,MAGMA,3,1.37)
for k in (1,-1):
    p.add(Part(strand([h.at(k*.27,.09,.431),h.at(k*.74,-.14,.606),fig.shoulder[0 if k>0 else 1]+v(k*.022,.073,0)],
                      [.019,.027,.022]),"metal",COAL,136,"hose"))
gesture(p,0,"fist")
a=gesture(p,1,"fist",(-.28,0,1),(1,0,0))
q=Spot(a,(-.28,.97,-.18))
edge=[(-.078,.071),(.073,.068),(.088,.517),(.009,.813),(-.098,.712)]
p.add(Part(q(fuse(rod((0,-.14,0),(0,.15,0),.019),plate(outline(edge),.068))),"metal",IRON,178,"cutter"),
      glint(q(plate(outline([(-.074,.145),(-.04,.117),(-.051,.656),(.009,.813),(-.112,.729)]),.074)),MAGMA,"edge",68))

