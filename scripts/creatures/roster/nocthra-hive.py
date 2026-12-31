"""Hive of Singing Stones. A diamond formation with a deep violet queen at its centre."""
from kit.eternity import *

TABLE_ATLAS = 236


def build(c):
    for i,(x,y,z,k) in enumerate(((0,.685,.209,1),(-.452,.637,0,.6),(.452,.647,0,.6),
                                  (.003,1.149,-.105,.704),(.087,.207,-.12,.618))):
        field = drift(.68,i*.22)
        def bee(mesh):
            return mesh.scale(k).turn(y=.28*i-.5,z=.23*np.sin(i)).move(x,y,z)
        c.add(f"facet {i}", bee(crystal((0,.19,0),(0,-.246,0),.154,
                                         [(0,0x371575),(.61,0x9C50FF),(1,0xF773DC)],seed=i)),
              mat="crystal",glow=.224, **field)
        c.add(f"song {i}",bee(ball((0,-.03,.124),(.118,.092,.066),FLARE,n=6)),
              mat="glow",glow=.79,**field)
        for s in PAIR:
            c.add(f"wings {i} {s}",
                  [bee(plate([(s*.041,.065,0),(s*.191,.155-.152*j,-.04),
                              (s*(.343-.064*j),.206-.286*j,-.124)],.079,.013,
                             [(0,0x575EB4),(1,TIDE)],outline="petal",twist=s*.346))
                   for j in range(2)],mat="jelly",glow=.125,**field)
