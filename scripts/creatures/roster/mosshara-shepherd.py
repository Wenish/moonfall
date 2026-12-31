"""Two young crystalbacks gather by the tuning fork before they cross the singing flats."""
from people import *
from people.dynasties import *

SHOT = 0.02
TURN = 0.11
TABLE_TRIS = 3350
fig=Figure("m",muscle=1.17,hip=(-5,-12),hips=(.018,-.026,0),turn=17,sway=6,lean=3,look=(5,-22,4),
           hands=((.285,.824,.04),(-.307,.711,.123)),feet=((.126,-.07),(-.126,.125)))
PERSON=p=Person(fig,rim="mosshara")
h=Head(fig,skin=0x925739,eyes=GLASS,marks=fault,glow_eyes=.56,jaw=1.24,nose=1.29,eye=.98,tilt=.013,
       chin=1.3,cheek=.97,brow_shape=(.13,.74))
p.add(h.part(tris=633),short(h,0x261828,wild=.72,top=.181,flow="up",tris=389))
desert(p,h,0x8D583D,LEATHER,False)
gesture(p,1,"point",(-.36,-.7,.55))
s=gesture(p,0,"fist",(.22,0,1))
p.add(Part(rod(s+v(.121,-.864,-.083),s+v(-.038,.285,.027),.014,.021),"metal",BRASS,64,"staff"))
for k in (-1,1):
    p.add(geode(s+v(-.038,.26,.027),s+v(k*.079-.038,.514,.006),.033))
    crystal_back(p,(.281*k,.004,.146),.586+.078*k,angle=-25*k)

