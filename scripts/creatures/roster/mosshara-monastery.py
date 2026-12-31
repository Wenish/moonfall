"""Vorkath Siege Monastery. A walking furnace with eight digging legs and twin siege guns."""
from kit.eternity import *

TABLE_ATLAS = 320


def build(c):
    for s in PAIR:
        for i,z in enumerate((-.333,-.138,.081,.297)):
            x=s*(.414+.046*np.sin(i))
            claw(c,f"brace {s} {i}",(s*.193,.507,z),(x,.544,z),
                 (x*1.197,.193,z*1.306),(x*1.293,.051,z*1.444),.08)
        c.add(f"stack {s}",turned([(.083,.591),(.111,.942),(.082,1.254),(.102,1.289),(.065,1.293)],
                                  (s*.199,0,-.249),color=shades(IRON),sides=6),
              rod((s*.212,.796,.106),(s*.218,.941,.536),.061,shades(INKSTONE),sides=6),
              rod((s*.217,.912,.473),(s*.218,.966,.591),.078,IRON,sides=6),
              mat="metal",rough=.034,fine=.019)
        c.add(f"heat {s}",rod((s*.199,1.149,-.249),(s*.199,1.191,-.249),.092,HEAT,sides=6),
              crystal((s*.199,1.222,-.249),(s*.214,1.419,-.293),.065,
                      [(0,FLARE),(1,HEAT)],sides=5),mat="energy",glow=.53,
              follow=((s*.199,1.223,-.249),.186,.267),phase=s*.239)
    c.add("foundry",box((0,.563,0),(.656,.304,.821),shades(IRON),taper=.94),
          box((0,.733,0),(.696,.092,.859),INKSTONE),
          box((0,.834,-.016),(.41,.311,.508),shades(0x4B6357),taper=.795),
          box((0,.984,-.021),(.366,.082,.446),IRON),
          hoop(.147,.039,.048,INKSTONE,n=9).move(0,.564,.429),
          mat="ceramic",rough=.032,fine=.022)
    c.add("mouth",ball((0,.565,.449),(.218,.219,.038),[(0,HEAT),(.69,FLARE),(1,HEAT)]),
          box((0,.901,.221),(.271,.039,.046),FLARE),
          both(box((.241,.529,.411),(.066,.322,.042),HEAT)),mat="energy",glow=.69)
