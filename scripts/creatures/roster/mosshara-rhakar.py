"""A rider and a walking city. Six feet anchor the crystalback's great saddle terraces."""
from people import *
from people.dynasties import *

SHOT = 0.01
WIDE = 1.31
TURN = 0.20
STATURE = 0.93
TABLE_TRIS = 3580
fig=Figure("m",muscle=1.32,turn=-23,lean=12,hip=(4,12),look=(6,22,-4),hips=(0,-.18,0),
           hands=((.304,.732,.11),(-.247,.576,.246)),feet=((.285,.064),(-.274,.044)),
           lift=(.065,.065),knees=((.81,0,1),(-.8,0,1)))
rider=Person(fig)
h=Head(fig,skin=0xA96448,eyes=GLASS,glow_eyes=.75,marks=fault,old=.53,stubble=.43,
       brow_shape=(.15,1),cheek=1.13,jaw=1.28,bridge=1.27,chin=1.25,nose=1.27)
locks=sum([braid([(k*.27,.671,-.281),(k*.45,.33,-.3),(k*.62,-.15,.19),
                  (k*.71,-.88,.38)],wide=.123) for k in (-1,1)],[])
rider.add(h.part(tris=814),pulled(h,0x311D26,locks=locks,tris=534),beard(h,0x33202B,full=.56,tris=127))
desert(rider,h,LEATHER,OCHRE,False)
rider.add(pauldron(fig,1,0x257978,1.32,layers=3,trim=GLASS),plating(fig,[(0,.957),(.133,.954),(.1,.85),(0,.79)],
                                                                    0x286468,trim=GLASS))
gesture(rider,1,"fist")
gesture(rider,0,"point",(.74,.38,.42))
PERSON=p=Person(rim="mosshara",side=1)
p.add(shifted(rider.parts,(-.047,.397,.037),size=.916))
crystal_back(p,(0,.005,0),2.65,True,True,-23)
for i in (-1,1):
    for j in range(3):
        q=v(.122+.106*i+j*.074,.819,-.36-.099*j+.043*i)
        p.add(Part(box(q,(.122,.144+.061*j,.098)),"bone",DUST,42,"city",
                   paint=lambda t: draw(t,line(t.p[:,1]%.046-.02,.008),SUN,1)))

