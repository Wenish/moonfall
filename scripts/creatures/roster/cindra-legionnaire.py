"""The legion's split sun-tip infantry spear and the red cloth of an officer in training."""
from people import *
from people.dynasties import *

TURN = 0.17
WIDE = 0.94
fig=Figure("m",muscle=1.14,turn=-16,sway=-4,hip=(4,10),hips=(-.013,-.009,0),look=(2,10,-4),
           hands=((.285,.88,.18),(-.25,.574,.035)),feet=((.125,.078),(-.126,-.045)))
PERSON=p=Person(fig,rim="cindra",side=1)
h=Head(fig)
p.add(helmet(h,IVORY,kind="closed",trim=BRASS,slit=SUN,tris=410),
      neckcloth(fig,WINE,drop=.106,high=1.045,tris=174))
tunic(p,0x392C3C,BRASS,SUN,heavy=True,throat=INK)
mantle(p,WINE,BRASS,-.138,.57,.074)
cuirass(p,IVORY,SUN,"bone",1.2)
trim_arms(p,IVORY,SUN,2,1.11)
for i in (0,1):
    p.add(guard(fig,"leg",i,.10,.45,IVORY,face=55,span=68,trim=BRASS))
gesture(p,1,"fist")
a=gesture(p,0,"fist",(.08,.12,1),(-1,0,0))
tip=a+v(.062,.416,-.034)
p.add(Part(rod(a+v(-.121,-.817,.068),tip,.014,.019),"gold",BRASS,92,"shaft"),
      Part(fuse(*[rod(tip+v(0,-.10,0),tip+v(k*.049,.128,0),.022,.004) for k in (-1,1)]),"gold",BRASS,94,"fork"),
      glint(rod(tip,tip+v(.036,.244,-.02),.022,.002),SUN,"lance"))

