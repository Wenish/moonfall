"""The Interstellar Caravan. Old spice barges, market stalls and lit balconies along a keel."""
from kit.eternity import *

TABLE_ATLAS = 320


def build(c):
    def dock(m):
        return m.turn(x=.549,y=-.623,z=.077).move(y=.636)
    c.add("keel", dock(block([(0,0,-.682,.128,.189),(0,0,-.534,.264,.202),
                              (0,0,.391,.214,.227),(0,.034,.674,.132,.159)],
                             shades(0x644459),sides=7)),
          dock(box((0,.156,.482),(.336,.231,.291),shades(BONE),taper=.766)),
          dock(box((0,.304,.478),(.307,.09,.307),shades(0x545571))),
          mat="ceramic",rough=.042,fine=.022)
    c.add("pilot",dock(box((0,.185,.616),(.234,.074,.043),FLARE)),
          dock(box((0,.079,.662),(.19,.039,.049),TIDE)),mat="glow",glow=.65)
    colors = [0x9E3B50,0x387378,0x41395D,0xA96632,0xA89888]
    for s in PAIR:
        for i,z in enumerate((-.439,-.229,-.019,.196,.405)):
            w = .25+.05*np.sin(i*2+s)
            c.add(f"warehouse {i} {s}",
                  dock(box((s*.246,-.046,z),(w,.235,.194),shades(colors[(i+s)%5]))),
                  dock(box((s*.192,.151,z),(.198,.179,.193),shades(colors[(i-2*s)%5]),taper=.848)),
                  dock(box((s*.241,.063,z),(.318,.034,.206),IRON)),mat="metal",
                  rough=.029,fine=.019)
            c.add(f"windows {i} {s}",
                  dock(box((s*.291,.149,z),(.021,.047,.135),TIDE if i%2 else FLARE)),
                  mat="glow",glow=.6)
        c.add(f"launch {s}",dock(block([(s*.376,.066,-.417,.05),(s*.422,.071,-.221,.079,.063),
                                       (s*.429,.102,.041,.009)],shades(BONE),sides=6)),
              dock(box((s*.412,.127,-.167),(.106,.045,.142),ROSE)),
              dock(rod((s*.142,-.031,-.461),(s*.144,-.044,-.739),.131,shades(IRON),.846,sides=7)),
              mat="ceramic",rough=.034)
        c.add(f"motor {s}",dock(rod((s*.143,-.043,-.706),(s*.142,-.043,-.847),.093,TIDE,.436)),
              mat="energy",glow=.549,follow=((0,.801,-.526),.269,.18))
    c.add("bazaar",[dock(tower(x,.16,z,h,w,colors[i%5]))
                     for i,(x,z,h,w) in enumerate(((0,.137,.204,.093),(.108,-.22,.278,.076),
                                                    (-.039,-.113,.341,.099),(.031,-.379,.221,.128),
                                                    (-.11,.09,.164,.092),(-.11,-.229,.423,.029)))],
          dock(box((0,.329,-.038),(.315,.06,.178),shades(ROSE),taper=.71)),
          dock(rod((0,.29,-.106),(0,.692,-.109),.026,GOLD,.461)),
          mat="metal",rough=.031)
