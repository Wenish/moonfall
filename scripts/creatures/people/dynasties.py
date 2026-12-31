"""Wardrobes and cultural motifs of the six vault worlds. Coordinates are those of the People kit."""
from people import *

TABLE_ATLAS = 512
TABLE_KB = 63
TABLE_TRIS = 3100
TAU = math.tau

IVORY, BRASS, WINE, SUN = 0xBCB3A5, 0xBD8240, 0x812036, 0xFFBA31
NAVY, PEARL, SEA, ICE = 0x15273F, 0xA6B6C4, 0x16706F, 0x54FFDF
INK, SILVER, LILAC, STAR = 0x191831, 0x8789A7, 0x684887, 0xBD92FF
IRON, COAL, RUST, MAGMA = 0x504956, 0x261F2C, 0x863725, 0xFF581E
LEATHER, DUST, OCHRE, GLASS = 0x462D31, 0x926643, 0xC16427, 0x3FFCE7


def gesture(p, i, pose="relaxed", fingers=(0,-1,.2), palm=None, color=INK):
    hand_, grip = p.figure.hand(i, fingers, palm, pose, 1.08)
    p.add(Part(hand_, "leather", color, 130, f"hand{i}", .003, line=.5))
    return grip.at


def lift(p, i, color=INK):
    return gesture(p, i, "claw", (.28 if i == 0 else -.28,.18,1), (0,1,0), color) + v(0,.102,0)


def glint(field, tint, name, tris=70):
    return Part(field, "neon", tint, tris, name, .004, glow=1, line=.35)


def afloat(part, phase=0, height=.28, mode=1):
    part.mode, part.phase = mode, phase
    part.sway = lambda x,y,z: np.full_like(x,height)
    return part


def halo(p, at, radius, tint, angle=(90,0,0), phase=0, thickness=.011):
    hoop = ring(at, radius, thickness, turn(*angle))
    def engraving(t):
        x,y,z = (t.p-at).T
        draw(t, (np.cos(18*np.arctan2(x,y))>.6), tint, 1)
    p.add(afloat(Part(hoop,"gold",BRASS,210,"halo",paint=engraving), phase, .26, 1))


def neck(p, color=None):
    """What's between the collar and the chin. A suit ends at the collar and a head at the chin, so without this the head floats."""
    p.add(Part(fuse(p.figure.throat, k=0), "skin", color if color is not None else getattr(p.figure, "skin", INK), 80, "neck"))


def tunic(p, base, metal, accent, sleeves=True, heavy=False, throat=None):
    """The clothes under everything else, with the neck. `throat` is its color, for heads that aren't made with `Head`, or False if `bare` has made it."""
    f = p.figure
    if throat is not False: neck(p, throat)
    p.add(suit(f,base,low=.76, arms=(1,1) if sleeves else (0,0), tris=810, loose=.008, crease=.002,
               paint=bands(f,accent,at=(.73,.78,.96),wide=.012) if sleeves else None))
    p.add(belt(f,metal,y=.721,wide=.019,over=.018,tris=96))
    for i in (0,1):
        if heavy:
            p.add(combat(f,i,INK,t=.65,chunky=1.22,tris=220,plate=metal))
        else:
            p.add(boot(f,i,base,t=.60,tris=140,paint=bands(f,metal,"leg",(.65,.68),.012,0)))


def cuirass(p, tint, light, mat="metal", scale=1):
    f=p.figure
    def sigil(t):
        x,y,z=f.chest_of(t.p).T
        a,b = abs(x), y-.913
        draw(t,line(b+.034-.52*a,.006),INK)
        draw(t,line(np.hypot(x,b)-.019,.005)+line(a+.5*abs(b),.007),light,1)
    breast = [(0,.972),(.071,.980),(.101,.945),(.092,.886),(.061,.847),(0,.791)]
    p.add(plating(f,[(x*scale,y) for x,y in breast],tint,mat=mat,ridge=.014,thick=.013,tris=180,paint=sigil))


def court(p, tint, accent, length=.6, gap=28, wind=.08, spread=.125):
    f=p.figure
    panel=skirts(f,tint,"silk",length=length,gap=gap,wind=(wind,.024,-.04),start=.019,spread=spread,
                 on=fuse(f.trunk,*f.leg),thick=.009,tris=410)
    def brocade(t):
        a,b=panel.field.uv(t.p).T
        draw(t,line(a-.89,.017)+line(abs(b-.5)-.459,.012),accent)
        draw(t,line(a-.945,.008)+line(abs(b-.5)-.485,.006),accent,.72)
    panel.paint=brocade
    p.add(panel)


def mantle(p, tint, accent, wind=.1, reach=.80, spread=.20, suns=False):
    f=p.figure
    cloth=cape(f,tint,length=reach,spread=spread,wide=.126 if f.sex=="f" else .158,
               wind=(wind,.06,-.14),thick=.009,tris=400)
    def border(t):
        a,b=cloth.field.uv(t.p).T
        draw(t,line(a-.93,.020)+line(abs(b-.5)-.455,.012),accent)
        draw(t,line(a-.98,.009)+line(abs(b-.5)-.49,.008),accent,.9)
        if suns:
            d=np.hypot(abs(b-.5)-.114,(a-.44)*1.43)
            draw(t,(d<.074)+line(d-.223,.009)+line(d-.275,.005),accent,.8)
    cloth.paint=border
    p.add(cloth)


def trim_arms(p, tint, light, layers=1, scale=1):
    f=p.figure
    for i in (0,1):
        p.add(pauldron(f,i,tint,scale*(1 if i==0 else .87),layers=layers,trim=light,up=1.21,tris=95),
              guard(f,"arm",i,.59,.91,tint,face=28,span=103,trim=light,tris=80))


def fins(p, h, size, tint, light=ICE):
    """A Thalassian's acoustic gills. The shape of their edge marks a House."""
    def ribs(t,x,y,d):
        draw(t,step(-.014,-.004,d),light,.63)
        draw(t,line(np.cos(np.arctan2(y,x)*9),.16),PEARL)
    for k in (-1,1):
        shape=[(0,-.024),(.074,-.049),(.063,-.012),(.117,.018),(.086,.030),(.132,.109),(.043,.055),(0,.024)]
        p.add(sheet_of([(k*x,y) for x,y in shape],h.at(.33*k,.4,0),
                       (0,29*k+8,0),tint,f"gill{k}",paint=ribs,thick=.012,
                       size=size,glow=.12,tris=114,clear=.66))


def speckles(t,q):
    x,y,z=q.T
    u=abs(x)
    draw(t,line((y-.32)-.34*(u-.2),.008)*(u>.14)*(z>.06),ICE,.74)
    d=np.hypot((u-.12)%.052-.026,y-.275-.37*(u-.2))
    draw(t,(d<.011)*(u>.12)*(z>.03),ICE,.97)


def coral(p, at, light, branch, up=(0,1,0)):
    s=Spot(at,up)
    base,tip=s.on(0,-.631,0),s.on(0,.389,0)
    p.add(Part(fuse(rod(base,tip,.009,.021),*[strand([s.on(0,.153,0),s.on(k*.082,.234,0),
               s.on(k*.059,.354,0)], [.016,.021,.007]) for k in (-1,1)]),"metal",branch,245,"spline"),
          glint(fuse(*[rod(s.on(k*.059,.34,0),s.on(k*.048,.444-.026*abs(k),0),.017,.002)
                       for k in (-1,0,1)]),light,"teeth",94))


def foundry(p, scale=1, plate=IRON):
    """Stacked vented ceramic tiles over a replaceable rib cage."""
    f=p.figure
    def vent(t):
        x,y,z=f.chest_of(t.p).T
        x=abs(x)/scale
        draw(t, line((y+.37*x)%.035-.016,.005)*(x<.081)*(x>.038),MAGMA,.94)
        draw(t, line(x-.019,.005),RUST)
    for i in range(2):
        y=.984-.109*i
        shape=[(0,y),(.095*scale,y-.006),(.101*scale,y-.064),(.074*scale,y-.114),(0,y-.15)]
        p.add(plating(f,shape,plate,loose=.022-.009*i,thick=.015,ridge=.016,paint=vent,tris=146))
    p.add(collar(f,COAL,"metal",trim=MAGMA,gap=41,flare=.036))


def furnace(t, x,y):
    r=np.hypot(x,y)
    draw(t,line(r-.78,.082),COAL)
    draw(t,(r<.46)+line(r-.86,.029),MAGMA,1)
    draw(t,(r<.28),0xFFDB84,1)


def auger(p,i,head="gun"):
    f=p.figure
    d=unit(f.wrist[i]-f.elbow[i])
    s=Spot(f.elbow[i],d,(0,1,0))
    p.add(Part(s(rod((0,.036,0),(0,.247,0),.071,.054)),"metal",COAL,118,"barrel"))
    for y in (.076,.185,.246):
        p.add(glint(s(ring((0,y,0),.063,.009)),MAGMA,"vents",76))
    if head=="gun":
        p.add(Part(s(fuse(*[rod((k*.031,.18,0),(k*.031,.406,0),.029,.031) for k in (-1,1)])),"metal",IRON,149,"tubes"),
              glint(s(fuse(*[rod((k*.031,.406,0),(k*.031,.431,0),.017) for k in (-1,1)])),MAGMA,"muzzles"))
    else:
        for i in range(3):
            arm=plate(outline([(0,.20),(.09,.278),(.035,.39),(.044,.293),(0,.251)]),.034)
            p.add(Part(s(move(arm,by=turn(0,i*120,0))),"metal",OCHRE,66,"pincer"))
        p.add(glint(s(rod((0,.247,0),(0,.322,0),.027,.009)),MAGMA,"laser"))


def fault(t,q):
    """The split green vein that a Vaelari adult earns on the first migration."""
    x,y,z=q.T
    stem=np.abs(x)-.182+.45*(y-.33)
    draw(t,(line(stem,.009)+line(stem+.037,.006))*(y>.146)*(y<.38)*(z>.05),GLASS,.86)


def desert(p,h,wrap,color,coat=True):
    f=p.figure
    tunic(p,wrap,LEATHER,GLASS,False)
    p.add(bare(f,h,tris=417,paint=bands(f,GLASS,at=(.24,.288,.79),wide=.012)),
          cowl(f,color,thick=.024,tris=242),pauldron(f,0,DUST,layers=2,trim=GLASS),
          guard(f,"arm",1,.58,.95,LEATHER,face=8,span=120,trim=GLASS))
    if coat:
        p.add(jacket(f,color,"cloth",low=.750,open=.073,sleeves=(.31,.57),collar=0,
                     crease=.004,paint=piping(f,GLASS,.073),tris=423))
    p.add(pouch(f,-82,.694,LEATHER,(.055,.066,.032)),guard(f,"leg",0,.16,.48,DUST,trim=SUN))


def geode(a,b,r=.026,light=GLASS):
    m=unit(b-a)
    c=a+(b-a)*.69
    body=fuse(beam(a,c,(r*.61,r*.57),(r,r)),beam(c,b,(r,r),(.003,.003)))
    return Part(body,"metal",0x238279,63,"geode",paint=lambda t: draw(t,step(-.04,.012,(t.p-c)@m),light,.92))


def crystal_back(p, at, scale=1, antlers=False, freight=False, angle=-26):
    """An armored six-legged caravan animal. Walking cities are a full-grown member of this family."""
    here=Spot(at,out=turn(0,angle,0)@v(0,0,1))
    P=lambda x,y,z: here.on(x*scale,y*scale,z*scale)
    def leg(k,i):
        a=P(.063*k,.156,.14*i)
        b=P(.142*k,.126,.154*i+.026*k)
        c=P(.173*k,.024,.189*i+.031*k)
        return fuse(rod(a,b,.051*scale,.046*scale),rod(b,c,.048*scale,.026*scale))
    hide=fuse(ball(P(0,.177,0),np.array([.124,.099,.221])*scale),
              *[leg(k,i) for k in (1,-1) for i in range(-1,2)],
              rod(P(0,.172,.117),P(0,.234,.268),.079*scale,.064*scale),
              rod(P(0,.232,.26),P(0,.193,.365),.071*scale,.046*scale),k=.014*scale)
    p.add(Part(hide,"bone",0x65463C,540,"beast",.0064*scale))
    for i in range(3):
        p.add(Part(here(move(pillow((0,.229,.128*(i-1)),(.141,.066,.095)),size=scale)),
                   "metal",0x23656A if i!=1 else DUST,76,"carapace",.006*scale))
    for k in (-1,1):
        p.add(glint(ball(P(.061*k,.232,.29),.014*scale),SUN,"eye",28))
        if antlers:
            stem=rod(P(k*.048,.244,.245),P(k*.21,.429,.236),.038*scale,.008*scale)
            branch=rod(P(k*.12,.32,.25),P(k*.112,.422,.307),.027*scale,.004*scale)
            p.add(Part(fuse(stem,branch),"metal",0x2B999F,95,"antler",
                       paint=lambda t: draw(t,step(.31*scale,.406*scale,t.p[:,1]),GLASS,1)))
        if freight:
            p.add(Part(here(move(box((.157*k,.237,-.073),(.069,.101,.172)),size=scale)),
                       "leather",OCHRE,60,"saddlebag"))
    if not antlers:
        for i in (-1,0,1):
            p.add(geode(P(0,.274,.13*i),P(0,.374-.033*i,.13*i-.038),.035*scale))


def drifter(p,c,size,phase,mode=1):
    bell=ball(c,(size,size*.63,size*.87))
    def lace(t):
        a,b,d=(t.p-c).T
        draw(t,line(b,.009),ICE,1)
        draw(t,line(np.hypot(a,b)-size*.42,.005)*(d>0),PEARL)
    p.add(afloat(Part(bell,"silk",0x4759A3,92,"drifter",paint=lace),phase,.48,mode))
    legs=fuse(*[strand([c+v(k*.41,-.24,0)*size,c+v(k*.46,-1.1,.34)*size,
                        c+v(.12+k*.67,-1.85,.03)*size],[.009,.006,.002]) for k in (-1,0,1)])
    p.add(afloat(glint(legs,ICE,"fronds",97),phase,.48,mode))


def routes(p,c,r,light,seed=3,tilt=21):
    """An astrolabe made of light, with two inclined trade routes."""
    rng=np.random.default_rng(seed)
    for i,k in enumerate((1,-1)):
        m=turn(25+27*i,17,k*tilt)
        path=ring(c,r*(.74+i*.26),.006,m)
        p.add(afloat(glint(path,light,"orbit",169),.17,.23))
        for j in range(3):
            a=rng.uniform(0,6.28)
            q=c+(m@v(np.cos(a),0,np.sin(a)))*r*(.74+i*.26)
            p.add(afloat(glint(ball(q,rng.uniform(.012,.024)),SUN if j==2 else ICE,"port",39),.17,.23))
    p.add(afloat(Part(ball(c,r*.31),"metal",SEA,93,"world",paint=lambda t: draw(t,line(t.p[:,1]-c[1],.004),light,1)),.17,.23))



def vessel(p, at, r, tint=STAR, phase=0, scene=True, tris=62, mode=1):
    """A memory in a crystal: a six-sided flask in two silver caps. Its little horizon is painted on each face."""
    at=v(*at)
    body=hull([at+r*v(.52*np.cos(a),y,.52*np.sin(a)) for a in np.arange(6)*TAU/6 for y in (-.55,.55)]+[at+v(0,k*r,0) for k in (-1,1)])
    def inside(t):
        x,y,z=((t.p-at)/r).T
        a=np.arctan2(z,x)
        if scene:
            hill=-.16+.16*np.sin(a*3+phase*9)+.07*np.sin(a*7)
            draw(t,step(.03,-.03,y-hill),INK)
            draw(t,line(y-hill,.045),0xFFFFFF,1)
            draw(t,step(.17,.13,np.hypot(np.cos(a*1.5-1.2)*.6,y-.24)),SUN,1)
        draw(t,step(.52,.56,np.abs(y)),SILVER)
    p.add(afloat(Part(body,"holo",tint,tris,"vessel",.0045,glow=.55,paint=inside),phase,.24,mode))


def arc(at, r, start, end, m, wide, thick, steps=9):
    """A piece of a broken ring around `at`, from one angle to another."""
    a=np.radians(np.linspace(start,end,steps))
    points=[v(*at)+m@v(r*np.cos(k),0,r*np.sin(k)) for k in a]
    return strand(points,wide,thick,out=[unit(q-v(*at)) for q in points],steps=steps*2,tip=.35)


def stars(t, places, tint=STAR, links=True):
    """A constellation on cloth: `places` are points of the figure, seen from the front."""
    x,y=t.p[:,0],t.p[:,1]
    if links:
        for (a,b),(c,d) in zip(places,places[1:]):
            k=np.clip(((x-a)*(c-a)+(y-b)*(d-b))/max((c-a)**2+(d-b)**2,1e-6),0,1)
            draw(t,line(np.hypot(x-a-k*(c-a),y-b-k*(d-b)),.0024),tint,.75)
    for a,b in places:
        draw(t,step(.0095,.0065,np.hypot(x-a,y-b)),0xFFFFFF,1)
