"""Aeternum. Five continents levered apart by the star where the ocean floor should be."""
from kit.eternity import *

TABLE_ATLAS = 320

WATER = [(0,0x192856),(.54,0x118B99),(1,0x44E5DC)]


def build(c):
    c.slant = .32
    centre = (0,.68,0)
    c.add("ocean", ball(centre,.81,WATER,n=16), mat="jelly", glow=.13)
    c.add("engine", turned([(.235,.24),(.268,.337),(.251,.397),(.19,.444),(.163,.409)],
                           centre,(0,.124,1),shades(INKSTONE),sides=14),
          hoop(.24,.026,.042,GOLD).turn(x=-.124).move(0,.732,.412),
          mat="metal",rough=.024)
    c.add("heart", ball((0,.737,.461),(.334,.334,.218),
                         [(0,HEAT),(.48,FLARE),(.72,0xFFFCAA),(1,HEAT)],n=12),
          mat="glow",glow=.91)
    c.mark("heart", [(-.09,.79,.53), (-.042,.836,.548), (.015,.852,.552)], .022, 0xFFFFFF)
    # Sections curve across longitudes. A gold line marks the old low water level.
    for i in range(6):
        def island(m):
            return m.turn(z=i*TAU/6+.22).move(*centre)
        offset = (.034,.094,.02,.016,.078,.04)[i]
        field = drift(.41,i*.31)
        land = block([(0,.163,-.38,.109,.063),(-.026,.378,-.183,.172,.085),
                      (.00,.397+offset,0,.236,.054),(.02,.311+offset,.231,.148,.085),
                      (-.006,.24+offset*.55,.342,.107,.046)],
                     [(0,0x215C65),(.37,0x38806B),(.65,0x8A9760),(1,0x7E614F)],
                     sides=7,cap=(.17,.1))
        c.add(f"land {i}", island(land), mat="painted", finish=dict(crack=.65),
              fine=.018, **field)
        c.add(f"ruins {i}",
              [island(tower(x,.417+offset,z,h,.043,BONE if x>0 else GOLD))
               for x,z,h in ((.063,-.01,.139),(-.067,.04,.071),(.011,.068,.094))],
              island(rock((-.112,.439+offset,-.065),(.159,.155,.181),0x977B69,seed=i)),
              island(box((.01,.296+offset*.48,.342),(.161,.032,.079),GOLD)),
              mat="metal",rough=.03, **field)
        c.add(f"lights {i}", island(box((.027,.49+offset,.019),(.128,.019,.077),FLARE)),
              island(box((.01,.291+offset*.48,.387),(.099,.019,.019),TIDE)),
              mat="glow",glow=.83,**field)
    for i in range(2):
        c.add(f"air {i}",hoop(.616+.085*i,.018,.008,TIDE if i else FLARE,22)
              .turn(x=1.31,z=.43).move(*centre),mat="energy",glow=.43, **orbit(.086+.05*i))
    c.add("lost moon",rock((.486,.415,.341),.165,0x96828A,n=26),
          rock((-.55,.938,-.18),.139,BONE,seed=7),
          [rock((.56*np.sin(a),.966,.56*np.cos(a)),.062+.025*np.sin(a),IRON,seed=j)
           for j,a in enumerate([.21,.37,2,2.3,4.4,4.53])],mat="painted",**orbit(.25))
