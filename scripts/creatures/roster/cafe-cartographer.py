"""The last of a people with four hands: two to walk by, one to draw, and one to hold the sky still."""
from people import *
from people.dynasties import *

WIDE = 1.12
SHOT = 0.36
TURN = 0.12
STATURE = 0.96
HIDE,PALE,MAP=0x4B8A86,0x9CD2B8,0xFFC65C
POSE=dict(sex="m",muscle=.70,heavy=.86,turn=-17,hip=(5,12),hips=(-.016,-.014,0),lean=4,sway=-5,look=(9,15,-7),shoulders=1.02,neck=1.18,
          feet=((.10,.07),(-.092,-.04)))
fig=Figure(hands=((.302,.905,.142),(-.236,.93,.204)),elbows=((1,-.7,-.4),(-1,-.8,-.3)),**POSE)
low=Figure(hands=((.285,.665,.135),(-.300,.700,.10)),elbows=((1,-.4,-.7),(-1,-.3,-.7)),**POSE)
PERSON=p=Person(fig,rim="cafe",side=1)
h=Head(fig,skin=HIDE,eyes=MAP,brows=HIDE)
# a long skull, a narrow chin, and eyes for near, far and very far
skull=h.put(fuse(ball((0,.52,.06),(.225,.40,.30)),ball((0,.92,-.14),(.285,.46,.36)),ball((0,1.24,-.33),(.215,.30,.27)),rod((0,.16,.18),(0,.36,.22),.085,.13),
                 *[rod((k*.12,.44,.24),(k*.20,.70,.18),.07,.06) for k in (1,-1)],k=.09))
EYES=[(k*.128,.575,.325,.062) for k in (1,-1)]+[(k*.158,.745,.262,.045) for k in (1,-1)]+[(k*.128,.885,.232,.033) for k in (1,-1)]+[(0,.985,.232,.040)]
def rings(t):
    q=h.inside(t.p); x,y,z=q.T
    draw(t,step(.55,.75,noise(q*7,2))*(z<.12),0x2F5F6C)
    draw(t,(line(np.hypot(x,(y-1.0)*.8)-.33,.014)+line(np.hypot(x,(y-1.0)*.8)-.27,.009))*(z<.24)*(z>-.42),MAP,.75)
    for ex,ey,ez,r in EYES: draw(t,step(r*1.75,r*1.35,np.linalg.norm(q-v(ex,ey,ez),axis=1)),0x16202E)
    draw(t,line(y-.235-.35*np.abs(x),.009)*(np.abs(x)<.07)*(z>.1),0x1B3038)
    draw(t,step(.2,.05,y)*(z>0),PALE)
p.add(Part(skull,"skin",HIDE,520,"skull",.0034,paint=rings,fine=2))
p.add(glint(fuse(*[ball(h.at(ex,ey,ez),r*fig.size*1.02) for ex,ey,ez,r in EYES]),MAP,"eyes",190))
def pupils(t):
    q=h.inside(t.p)
    for ex,ey,ez,r in EYES[:4]:
        k=np.hypot(q[:,0]-ex*1.03,q[:,1]-ey+.004)
        draw(t,step(r*.42,r*.30,k)*(q[:,2]>ez),0x1A1420)
        draw(t,step(r*.17,r*.12,np.hypot(q[:,0]-ex*1.03+r*.3,q[:,1]-ey-r*.32))*(q[:,2]>ez),0xFFFFFF,1)
p.parts[-1].paint,p.parts[-1].fine=pupils,2.4
for k in (1,-1):
    p.add(Part(strand([h.at(k*.20,.36,.02),h.at(k*.42,.42,-.16),h.at(k*.56,.62,-.40)],[.018,.014,.003],[.010,.008,.003],steps=10),"skin",PALE,44,"feeler",sway=lambda x,y,z: np.full_like(x,.2)))
tunic(p,0x4A3350,BRASS,MAP)
p.add(jacket(fig,0x8A4A34,"leather",low=.738,open=.046,loose=.022,sleeves=(.62,.62),collar=0,crease=.005,paint=piping(fig,BRASS,.046,glow=0),tris=430),
      cowl(fig,0x2F6F76,high=.050,wide=1.08,thick=.026,tris=230))
court(p,0x7A3E38,MAP,.56,40,.07,.15)
# the second pair of arms comes out under the ribs
down=v(*(fig.chest@v(0,-.098,.004)))
for i in (0,1):
    k=1 if i==0 else -1
    arm=grow(low.arm[i],.006)
    p.add(Part(move(arm,down),"cloth",0x4A3350,190,f"low arm{i}",paint=lambda t,i=i: draw(t,(lambda u: line(u-.62,.012)+line(u-.9,.012))(low.limb_of("arm",i,t.p-down)[0]),BRASS)))
    p.add(Part(move(low.hand(i,((k*.35,-.1,.95),(k*.5,.1,.86))[i],(0,1,0) if i==0 else (.8,.3,.1),"open" if i==0 else "fist",1.12)[0],down),"skin",HIDE,120,f"low hand{i}",.003))
gesture(p,0,"open",(.45,.5,.75),(0,1,0),HIDE)
q=gesture(p,1,"point",(-.2,.45,.85),color=HIDE)
# what the others left: a sun disc, a pearl, a Kharuun crystal, an iron seal, a silver ring
p.add(belt(fig,LEATHER,y=.726,wide=.022,over=.030,tris=110),strap(fig,[fig.at_chest(v(*s)) for s in ((.10,.985,.16),(.03,.90,.16),(-.05,.81,.16),(-.092,.745,.14))],.017,.006,LEATHER,over=.030,on=fuse(fig.trunk),tris=80))
for n,(x,y,r,tint,mat) in enumerate(((.063,.945,.021,BRASS,"gold"),(.018,.885,.015,PEARL,"bone"),(-.032,.832,.018,GLASS,"neon"),(-.072,.774,.015,MAGMA,"neon"))):
    p.add(Part(buckle(fig,plate(outline([(r*np.sin(a),r*np.cos(a)) for a in np.arange(8 if n!=2 else 4)*TAU/(8 if n!=2 else 4)]),.012,.003),y,x,out=.046,chest=True),mat,tint,34,"relic",.0034,glow=.9 if mat=="neon" else 0))
p.add(pouch(fig,55,.688,LEATHER,(.058,.064,.036),on=grow(fig.body,.026)),pouch(fig,-60,.690,0x3A5E66,(.05,.056,.034),on=grow(fig.body,.026)))
back=fig.at_chest(v(0,.90,-.135))
p.add(Part(fuse(*[rod(back+v(-.10+.05*n,-.07+.02*n,-.012*n),back+v(-.02+.055*n,.20+.02*n,-.012*n),.021) for n in range(3)]),"leather",DUST,130,"rolled charts",
           paint=lambda t: draw(t,step(back[1]+.165,back[1]+.175,t.p[:,1]),MAP,.6)))
# in his lower left hand the instrument, in the right a pen of light
s=low.wrist[0]+down+v(.028,.062,.062)
p.add(afloat(Part(fuse(ring(s,.052,.008,turn(70,20,0)),ring(s,.040,.007,turn(10,60,20))),"gold",BRASS,170,"armillary"),.2,.14),afloat(glint(ball(s,.017),MAP,"core",30),.2,.14))
# and in the last hand the chart it is still working on
g=low.hand(1,(k*.5,.1,.86),(.8,.3,.1),"fist",1.12)[1].at+down
p.add(Part(fuse(rod(g-v(-.03,.085,0),g+v(-.03,.085,0),.017),rod(g+v(-.03,.085,0),g+v(-.034,.098,0),.021),rod(g-v(-.03,.085,0),g-v(-.034,.098,0),.021)),"bone",DUST,90,"chart",paint=lambda t: draw(t,line(((t.p[:,1]-g[1])/.04)%1-.5,.07),MAP,.7)))
# the map
c=v(.0,.93,.0)
nodes=[]
rng=np.random.default_rng(12)
for r,tilt,name,n,phase in ((.44,(16,0,-13),"reach",7,.1),(.355,(-21,0,17),"lane",5,.55)):
    m=turn(*tilt)
    dots_=[c+m@v(r*np.cos(a),0,r*.78*np.sin(a)) for a in np.linspace(0,TAU,n,endpoint=False)+.4]
    path=fuse(*[strand([c+m@v(r*np.cos(a),0,r*.78*np.sin(a)) for a in np.linspace(0,TAU,17)],.0052,steps=40)],*[ball(d,rng.uniform(.013,.022)) for d in dots_])
    p.add(afloat(glint(path,MAP if name=="reach" else ICE,name,330),phase,.12,.5))
    nodes+=dots_
high=[v(-.36,1.30,-.10),v(-.22,1.40,-.16),v(-.05,1.36,-.22),v(.14,1.47,-.2),v(.30,1.36,-.12),v(.42,1.22,-.04)]
p.add(afloat(glint(fuse(*[rod(a,b,.0042) for a,b in zip(high,high[1:])],*[ball(a,.012+.007*(n%3)) for n,a in enumerate(high)]),MAP,"stars",250),.3,.12))
pen=q+v(-.012,.045,.075)
p.add(glint(strand([pen,(pen+high[0])/2+v(-.05,0,.06),high[0]],[.007,.004,.004],steps=12),0xFFF0B8,"stroke",60))
for i in (0,1):
    k=1 if i==0 else -1
    g=fig.shoulder[i]+v(k*.075,.115,-.03)
    p.add(afloat(Part(fuse(box(g,(.036,.030,.036),.004),box(g+v(k*.045,0,0),(.040,.006,.030),.002),box(g-v(k*.045,0,0),(.040,.006,.030),.002),rod(g,g+v(0,.036,0),.004)),"metal",SILVER,90,"satellite",.0036,
                      paint=lambda t,g=g: draw(t,step(.0125,.0095,np.hypot(t.p[:,0]-g[0],t.p[:,1]-g[1]))*(t.p[:,2]>g[2]+.01),ICE,1)),.4*i,.3,.5))
