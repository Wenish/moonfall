"""The Keeper has outlived four emperors. Whoever wants the crown has to be on one of his trees."""
from people import *
from people.dynasties import *

TURN = 0.14
SHOT = 0.52
fig=Figure("m",muscle=.84,heavy=1.02,turn=-16,hip=(3,12),hips=(-.012,-.02,0),lean=7,sway=-4,look=(2,15,-5),
           hands=((.262,.742,.196),(-.222,.86,.206)),elbows=((1,-.5,-.6),(-1,-.7,-.4)),feet=((.082,.03),(-.080,-.02)))
PERSON=p=Person(fig,rim="nocthra",side=1)
h=Head(fig,skin=0xB98E78,eyes=SUN,brows=0xB9B4C6,lip=0x8A5852,old=1,cheek=1.32,jaw=.94,chin=1.02,nose=1.3,bridge=1.32,
       open=.5,eye=.9,brow_shape=(.55,.35),glow_eyes=.35)
p.add(h.part(tris=790),short(h,0xA8A4BA,top=.05,front=.02,side=.03,back=.085,flow="back",wild=.16,nape=.02,tris=330),
      beard(h,0xB0ACC2,full=.8,long=.42,tris=190))
crown=ring(h.at(0,.76,-.02),.083,.0075,turn(-8,0,0)@fig.head)
p.add(Part(crown,"gold",BRASS,120,"circlet"),glint(ball(h.at(0,.79,.43),.011),SUN,"stone",24))
tunic(p,0x6B2338,BRASS,SUN)
p.add(jacket(fig,IVORY,"silk",low=.735,open=.044,loose=.022,sleeves=(.9,.9),collar=0,crease=.004,paint=piping(fig,BRASS,.044,glow=0),tris=430),
      collar(fig,WINE,"silk",high=.094,flare=.054,gap=50,trim=SUN))
court(p,IVORY,BRASS,.70,20,.01,.20)
mantle(p,WINE,SUN,.12,.92,.23,True)
# the stole with the seals of the nine houses
stole=[(0,.965),(.050,.978),(.058,.90),(.050,.744),(0,.744)]
def seals(t):
    x,y,z=fig.chest_of(t.p).T
    draw(t,step(.0115,.0085,np.hypot(np.abs(x)-.024,(y-.775)%.044-.022)),SUN,.85)
    draw(t,line(np.abs(x)-.043,.0032),SUN,.5)
p.add(plating(fig,stole,WINE,mat="silk",loose=.027,thick=.010,tris=150,paint=seals))
a=gesture(p,0,"fist",(.1,-.05,1),color=0x8C6A5C)
foot,top_=v(a[0]+.012,.012,a[2]+.012),v(a[0]-.006,1.12,a[2]-.004)
p.add(Part(fuse(rod(foot,top_,.0125),ball(foot,.02),ball(top_-v(0,.02,0),.026)),"gold",0x7A4E30,120,"staff"))
# in its head turn the sealed records of the first dynasty
c=top_+v(0,.098,0)
u=np.linspace(0,1,15)
helix=[strand([c+v(.021*np.cos(k*9.4+s),-.066+.132*k,.021*np.sin(k*9.4+s)) for k in u],.0062,steps=22) for s in (0,math.pi)]
p.add(glint(fuse(*helix),SUN,"records",150),
      Part(fuse(*[rod(c+v(.034*np.cos(k),-.08,.034*np.sin(k)),c+v(.034*np.cos(k),.08,.034*np.sin(k)),.0058) for k in np.arange(4)*TAU/4+.78],
                rod(c-v(0,.092,0),c-v(0,.074,0),.045),rod(c+v(0,.074,0),c+v(0,.094,0),.045,.026)),"gold",BRASS,170,"cage"))
s=lift(p,1,0x8C6A5C)


def tree(at, size, tint, seed, phase):
    """A family: who came from whom, down to the one who may rule."""
    rng=np.random.default_rng(seed); at=v(*at); links,heads=[],[]
    def grow_(q,y,wide,left):
        heads.append(ball(q,size*(.075 if left else .06)))
        if not left: return
        for k in (-1,1):
            if left<2 and rng.random()<.25: continue
            e=v(q[0]+k*wide,q[1]+size*.38,q[2]+rng.uniform(-.1,.1)*size)
            m=v(q[0],q[1]+size*.19,q[2])
            links.extend((rod(q,m,size*.022),rod(m,v(e[0],m[1],e[2]),size*.022),rod(v(e[0],m[1],e[2]),e,size*.022)))
            grow_(e,y+1,wide*.5,left-1)
    grow_(at,0,size*.36,2)
    p.add(afloat(glint(fuse(*links,*heads),tint,"tree",190),phase,.22))


tree(s+v(-.028,.05,.02),.165,SUN,3,.1)
tree(s+v(-.17,.09,-.05),.115,STAR,5,.5)
