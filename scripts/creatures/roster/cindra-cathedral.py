"""The Cathedral of Falling Stars. A vertical city of red pylons and gold lens arrays."""
from kit.eternity import *

TABLE_ATLAS = 320


def build(c):
    c.add("needle", turned([(.004,0),(.12,.29),(.146,.403),(.113,1.014),(.152,1.091),
                            (.078,1.207),(.014,1.418)], color=shades(GOLD)), mat="metal", rough=.026)
    c.add("column", turned([(.116,.342),(.149,.463),(.149,.94),(.092,1.12)],
                            color=[(0,HEAT),(.43,FLARE),(1,HEAT)], sides=10), mat="energy", glow=.64)
    for i in range(5):
        a = i*TAU/5+.525
        def ward(m):
            return m.turn(y=a)
        c.add(f"district {i}", ward(box((0,.74,.20),(.125,.702,.125),shades(ROSE),taper=.7)),
              ward(plate([(0,1.08,.248), (0,.554,.329), (0,.233,.226)], .084, .072,
                         [(0,BONE),(.7,GOLD),(1,ROSE)], outline="blade")),
              ward(box((0,.721,.32),(.211,.048,.242),INKSTONE, taper=1.17)),
              ward(tower(.07,.746,.342,.238+.089*(i%2),.054,BONE)),
              ward(tower(0,.746,.39,.166,.05,GOLD)),
              ward(tower(0,1.069,.20,.175+.07*(i%2),.089,BONE)), mat="ceramic", rough=.025, fine=.018)
        for y in (.82,.852,.947):
            c.mark(f"district {i}", vec([[.082,y,.382],[.054,y,.382]]) @ euler(y=a).T,
                   .007, 0x633C49, .98)
        c.add(f"windows {i}", [ward(box((0,.529+j*.053,.398),(.083,.018,.023), FLARE)) for j in range(4)],
              ward(box((0,.714,.441),(.179,.018,.022), FLARE)), mat="glow", glow=.8)
    for i, (r,y,tilt) in enumerate(((.353,.32,.12),(.54,.648,-.234),(.466,1.037,.215))):
        c.add(f"lens {i}", hoop(r,.036,.019,GOLD,18).turn(x=1.571+tilt).move(y=y),
              [box((0,0,r), (.096,.056,.084), BONE).turn(y=a).turn(x=tilt).move(y=y)
               for a in np.arange(5)*TAU/5], mat="metal", rough=.024, **orbit(.18+i*.056))
    c.add("escorts", [block([(x,y,z-.081,.028), (x,y,z-.032,.055,.021), (x,y,z+.148,.003)],
                            [(0,ROSE),(.42,GOLD),(1,BONE)], sides=4, cap=(0,0))
                      for x,y,z in ((.403,.91,.262),(.444,.85,.334),(-.427,.399,.182))],
          mat="metal", **orbit(.39))
