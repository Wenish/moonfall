"""Frontier Transport. A short-wheelbase rover returns with rolled shelters and sealed glass."""
from kit.eternity import *

TABLE_ATLAS = 236

MOSS = 0x3F6B50


def build(c):
    c.add("tray",box((0,.306,.011),(.485,.173,1.162),shades(MOSS),taper=1.126),
          box((0,.437,-.242),(.522,.115,.721),IRON),mat="metal",rough=.021,fine=.022)
    c.add("cab",box((0,.522,.341),(.488,.357,.456),shades(MOSS),taper=.845),
          box((0,.712,.283),(.491,.077,.416),shades(GOLD)),
          box((0,.309,.572),(.576,.098,.138),INKSTONE),mat="ceramic",rough=.023,fine=.019)
    c.add("glass",box((0,.576,.528),(.38,.126,.063),0x314C6A,turn=(.21,0,0)),
          both(box((.227,.576,.334),(.032,.129,.282),0x314C6A,turn=(0,0,.124))),
          mat="crystal",glow=.122)
    c.add("lamps",both(box((.196,.415,.566),(.083,.07,.061),FLARE)),mat="glow",glow=.716)
    for s in PAIR:
        for i,z in enumerate((-.418,-.053,.391)):
            p = (s*.189,.166,z)
            c.add(f"rim {i} {s}",turned([(.162,0),(.167,.119),(.139,.163),(.101,.166),(.092,.137)],
                                        p,(s,0,0),INKSTONE),
                  turned([(.092,.134),(.061,.176)],p,(s,0,0),GOLD,sides=6),mat="metal",rough=.024,fine=.019)
        c.add(f"roll {s}",rod((s*.131,.559,-.578),(s*.131,.559,.04),.111,BONE,sides=8),
              [rod((s*.131,.559,z),(s*.131,.559,z+.073),.118,0x745041,sides=8)
               for z in (-.49,-.14)],mat="painted",rough=.045)
    c.add("glass casks",[box((0,.74,z),(.362,.153,.164),TIDE) for z in (-.344,-.116)],mat="jelly",glow=.32)
    c.add("braces",[box((x,.738,-.23),(.049,.217,.501),IRON) for x in PAIR for x in (.156*x,)],
          mat="metal",rough=.025)
    c.add("whip",rod((-.16,.706,.204),(-.175,1.042,.14),.018,IRON,.58),
          box((-.176,.982,.059),(.02,.101,.161),ROSE),mat="painted",follow=((-.16,.71,.204),.31,.294))
