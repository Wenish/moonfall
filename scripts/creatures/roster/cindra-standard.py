"""The standard is a strip of folded sunlight, its edges pierced like the terraces of Aureth."""
from people import *
from people.dynasties import *

WIDE = 1.04
TURN = -0.22
fig=Figure("m",hip=(-4,-8),hips=(.023,-.018,0),turn=22,sway=6,lean=3,look=(-6,-25,2),
           hands=((.24,.64,.08),(-.235,.824,.183)),feet=((.13,-.062),(-.146,.14)))
PERSON=p=Person(fig,rim="cindra")
h=Head(fig,skin=0x895045,eyes=SUN,lip=0x592838,jaw=1.35,nose=1.28,open=.68,chin=1.18,cheek=1.04)
p.add(h.part(tris=680),helmet(h,BRASS,trim=SUN,tris=295,fin=False))
tunic(p,WINE,IVORY,SUN)
p.add(collar(fig,BRASS,trim=SUN),pauldron(fig,0,IVORY,1.13,layers=2),pauldron(fig,1,BRASS))
court(p,0x531A31,BRASS,.372,51)
gesture(p,0,"fist")
a=gesture(p,1,"fist",(-.28,-.09,1),(1,0,.1))
c=a+v(-.035,.417,0)
p.add(Part(fuse(rod(a+v(.064,-.742,0),c,.013),
                rod(c+v(.03,0,0),c+v(-.338,-.03,-.11),.011)),"gold",BRASS,112,"pole"))
cloth=sheet(np.array([[c+v(-.04-u*.29+.035*np.sin(7*t+u),-.42*t-.032*u,-.105*u+.044*np.sin(9*u+5*t))
                       for u in np.linspace(0,1,9)] for t in np.linspace(0,1,7)]),.011)
def eclipse(t):
    a,b=cloth.uv(t.p).T
    r=np.hypot(a-.41,(b-.5)*.70)
    draw(t,line(r-.198,.02)+line(abs(b-.5)-.44,.026)+line(a-.925,.02),BRASS)
    draw(t,(r<.113)+line(r-.166,.009)+line(b-.5,.021)*(a>.61),SUN,1)
p.add(Part(cloth,"silk",WINE,380,"standard",paint=eclipse,sway=lambda x,y,z: .38*(1.39-y)))
p.add(afloat(glint(ball(c+v(-.14,.098,-.05),.079),SUN,"miniature")))

