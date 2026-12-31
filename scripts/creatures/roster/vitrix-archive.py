"""Celestial Archive Vessel. A travelling library suspended inside three tilted orreries."""
from kit.eternity import *

TABLE_ATLAS = 230

SKY, CLOUD, LILAC = 0x26265B, 0xAEA6D7, 0x8B57FA


def build(c):
    c.add("library",turned([(.156,.384),(.177,.842),(.126,.986)],color=shades(SKY),sides=9),
          [box((0,.67,.185),(.03,.406,.049),CLOUD).turn(y=a)
           for a in np.arange(9)*TAU/9],mat="ceramic",rough=.026)
    c.add("stacks",[turned([(.181,y),(.184,y+.047)],color=TIDE,sides=9)
                    for y in (.515,.609,.704,.793)],mat="energy",glow=.46)
    c.add("dome",turned([(.262,.804),(.238,.938),(.141,1.033),(.016,1.069)],color=shades(LILAC)),
          turned([(.032,.242),(.187,.373),(.251,.503)],color=shades(SKY)),mat="crystal",glow=.088)
    for i in range(3):
        def arch(m):
            return m.turn(x=1.089-.505*i,z=.811*i).move(y=.67)
        r = .466+i*.086
        c.add(f"astrolabe {i}",arch(hoop(r,.041,.023,CLOUD if i else GOLD,18)),
              [arch(box((0,r,0),(.081,.065,.068),GOLD).turn(z=a)) for a in np.arange(4)*TAU/4],
              mat="metal",rough=.02,**orbit(.241+i*.136))
        c.add(f"memory {i}", [arch(crystal((0,r-.113,0),(0,r-.031,0),.046,
                                           TIDE if j%2 else 0xB782FF,sides=4).turn(z=a))
                              for j,a in enumerate(np.arange(6)*TAU/6+.319)],
              mat="energy",glow=.49,**orbit(.241+i*.136))
