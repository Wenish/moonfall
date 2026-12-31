"""Kharuun's Living Horizon. A glacier walks on twelve piers, flowering around one eye."""
from kit.eternity import *

TABLE_ATLAS = 320

BASALT, JADE = 0x474558, 0x3C8671
WELL = [(0,0x186079),(.45,0x22DAB1),(1,0xCCFFA1)]


def build(c):
    c.slant = .1
    c.add("shelf",stone([(.241,.36),(.344,.498),(.347,.64),(.24,.726)],
                        (0,0,-.059),color=shades(BASALT),wide=(1.09,1.43)),mat="painted",
          finish=dict(crack=.83),fine=.018)
    for s in PAIR:
        for i in range(6):
            z = .266-.141*i
            x = s*(.284-.016*abs(i-2.5))
            step = .041*s*np.cos(i)
            c.add(f"pier {s} {i}",
                  block([(x,.521,z,.094), (x*1.45,.331,z+step,.089),
                         (x*1.56,.149,z+step-.025,.063), (x*1.63,.018,z+step,.078)],
                        [(0,JADE),(.45,BASALT),(1,0x766B65)],sides=5,up=(0,0,1),cap=(0,0)),
                  mat="painted",finish=dict(crack=1),fine=.019)
        c.add(f"cliffs {s}", [crystal((s*.201,.576,z),(s*.26,.86+.14*(i%2),z-.05),
                                    .139,shades(JADE),sides=5,seed=i)
                              for i,z in enumerate((.18,-.035,-.259))],mat="painted",finish=dict(crack=.95))
        for i,z in enumerate((.028,-.259)):
            c.add(f"falls {s} {i}",
                  ribbon([(s*.25,.745,z),(s*.387,.514,z-.021),(s*.459,.28,z),
                          (s*.47,.079,z-.067)],.048,.014,WELL,face=(s,.05,.41),few=5),
                  mat="energy",follow=((s*.25,.745,z),.69,.2),phase=i*.42)
        c.add(f"crystal outcrop {s}",
              crystal((s*.412,.677,-.163),(s*.538,.907,-.185),.063,WELL,sides=5),
              mat="crystal",glow=.31,**drift(.67,s*.21))
    c.add("range", [crystal((x,.608,z),(x-.117,y,z-.07),w,
                             [(0,BASALT),(.5,JADE),(.82,0x7CC383),(1,0xEDD9AA)],seed=i)
                    for i,(x,z,w,y) in enumerate(((.021,-.059,.194,1.346),(-.083,-.257,.152,1.072),
                                                 (.127,.118,.148,1.026),(.161,-.264,.129,1.115)))],
          mat="painted",finish=dict(crack=.82),fine=.019)
    c.add("village",[tower(x,.847,z,h,.048,BONE) for x,z,h in
                     ((.146,.157,.209),(.193,.188,.134),(.267,.14,.171),(.225,.106,.241))],
          mat="ceramic")
    c.add("neck",block([(0,.498,.181,.22),(0,.538,.358,.196),(0,.631,.442,.145)],
                       shades(JADE)),mat="hide",rough=.078)
    for i in range(9):
        a = i*TAU/9
        c.add(f"corolla {i}",plate([(0,.087,0),(.021,.212,.097),(-.044,.366,.041)],
                                  .103,.043,WELL,outline="petal",cup=.19)
              .turn(z=a).move(0,.615,.432),mat="crystal",glow=.137,
              follow=((0,.615,.432),.364,.14),phase=i/9)
    c.add("socket",ball((0,.614,.532),(.338,.332,.21),INKSTONE,n=10),mat="ceramic")
    c.add("sun",ball((0,.614,.589),(.267,.258,.183),[(0,HEAT),(.54,FLARE),(1,0xFFFBD0)]),
          mat="eye",glow=.75)
    c.add("pupil",ball((0,.616,.665),(.061,.188,.057),INKSTONE,n=8),mat="ceramic")
