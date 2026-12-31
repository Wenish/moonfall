"""The forge's mother emerges from a ceramic flower with six jointed tools."""
from people import *
from people.dynasties import *

WIDE = 1.23
SHOT = 0.38
TURN = 0.06
fig=Figure("f",muscle=1.05,hip=(2,15),turn=-17,sway=-4,lean=-2,look=(4,9,-3),
           hands=((.19,.775,.225),(-.242,.82,.155)),feet=((.08,0),(-.08,0)))
PERSON=p=Person(fig,rim="nocthra",side=1)
h=Head(fig,skin=0xD9A082,eyes=SUN,brows=COAL,lip=WINE,glow_eyes=.82,cheek=1.27,nose=1.03,chin=.92,
       jaw=.99,tilt=.021,brow_shape=(.43,.92),open=.69)
p.add(h.part(tris=786),short(h,0x322033,top=.241,wild=.6,nape=.35,tris=385))
for k in (-1,1):
    p.add(Part(rod(h.at(.27*k,.62,.25),h.at(.51*k,1.34,-.36),.018,.006),"gold",BRASS,47,"ornament"))
tunic(p,COAL,IRON,MAGMA)
foundry(p,.91)
gesture(p,0,"claw",(.22,.25,.74),color=RUST)
gesture(p,1,"claw",(-.42,.65,.7),color=RUST)
p.add(disc(fig.at_chest(v(0,.905,.130)),.061,BRASS,"reactor",(-3,-17,0),.026,"gold",0,furnace,tris=93))
for i in range(9):
    a=turn(0,i*40,0)
    petal=beam((0,.79,.068),(0,.29+.093*(i%2),.217),(.054,.022),(.116,.028))
    p.add(Part(move(petal,by=a),"metal",IRON if i%2 else RUST,59,"petal",
               paint=lambda t: draw(t,line(t.p[:,1]-.58,.011),MAGMA,1)))
for i in range(6):
    k=1 if i<3 else -1
    y=(.459,.971,1.394)[i%3]
    a=v(0,.847,-.104)
    b=v(k*(.328,.415,.261)[i%3],y,-.189)
    c=v(k*(.479,.545,.413)[i%3],y+.128*(1-i%3),.116)
    p.add(Part(fuse(rod(a,b,.062,.039),ball(b,.064),rod(b,c,.042,.032)),"metal",IRON,149,f"arm{i}",
               paint=lambda t: draw(t,line(t.p[:,2]+.089,.024),MAGMA,1)))
    p.add(afloat(glint(fuse(*[rod(c+v(.021*m,0,0),c+v(.04*m,.072,.086),.016,.004)
                             for m in (-1,1)]),MAGMA,"tongs",61),.16*i,.21))

