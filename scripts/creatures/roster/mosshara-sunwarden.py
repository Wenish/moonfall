"""The sunwarden's shield turns the sun's disc into a whirling edge."""
from people import *
from people.dynasties import *

TURN = 0.08
WIDE = 1.02
fig=Figure("f",muscle=1.23,shoulders=1.09,hip=(3,10),hips=(-.01,-.024,0),turn=-28,sway=-4,lean=7,
           look=(5,11,-4),hands=((.184,.803,.276),(-.304,.694,.047)),feet=((.185,.092),(-.116,-.138)))
PERSON=p=Person(fig,rim="mosshara",side=1)
h=Head(fig,skin=0xA96B47,eyes=SUN,lip=0x772D35,glow_eyes=.55,brow_shape=(.1,.92),jaw=1.11,
       chin=1.05,nose=1.16,eye=.92,cheek=1.3,open=.67)
p.add(h.part(tris=740),helmet(h,IVORY,trim=SUN,fin=False,tris=314))
tunic(p,WINE,IVORY,SUN,heavy=True)
mantle(p,WINE,BRASS,-.217,.86)
cuirass(p,IVORY,SUN,"bone")
trim_arms(p,BRASS,SUN,2,1.21)
p.add(Part(h.put(fuse(*[rod((0,.60,-.16),(.94*math.sin(a),.64+.94*math.cos(a),-.18),.15,.018)
                          for a in np.linspace(-1.32,1.32,9)])),"gold",BRASS,245,"crest"))
gesture(p,1,"fist")
s=gesture(p,0,"fist",(.33,-.48,.78))+v(.019,0,.057)
def wheel(t,x,y):
    a,r=np.arctan2(x,y),np.hypot(x,y)
    draw(t,(r<.83),WINE)
    draw(t,(r<.22)+line(r-.82,.036)+line(r-.39,.026),SUN,1)
    draw(t,(r>.42)*(r<.78)*step(.18,.29,np.cos(9*a+8*r)),IVORY)
p.add(disc(s,.198,BRASS,"shield",(10,19,0),.046,"gold",0,wheel),
      Part(ring(s,.222,.011,turn(100,19,0)),"gold",BRASS,180,"rim"))
for i in range(6):
    blade=plate(outline([(-.012,.19),(.078,.191),(.14,.213),(.009,.235)]),.017)
    p.add(afloat(glint(move(blade,s,turn(10,19,0)@turn(0,0,i*60)),SUN,"blade",36),i/6,.17))

