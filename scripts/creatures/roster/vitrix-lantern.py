"""Lantern Drifter. A paper-thin violet nudibranch floats on a ball of light."""
from kit.eternity import *

TABLE_ATLAS = 236


def build(c):
    reef = [(0,0x1D3868),(.56,0x325DC5),(1,TIDE)]
    c.add("source", ball((0,.824,.043),.397,[(0,0x1296E4),(.53,TIDE),(1,0xA4FFE5)],n=12),
          mat="jelly",glow=.55)
    c.add("hood",stone([(.182,.821),(.259,.93),(.183,1.073),(.039,1.136)],(0,0,-.098),
                       color=reef,wide=(1,.847),seed=5),mat="jelly",rough=0)
    eyes(c,(.098,.969,.081),.094,out=.27,tall=1.12)
    for s in PAIR:
        for i in range(3):
            root = (s*.129,.964-.058*i,-.049)
            c.add(f"fin {i} {s}",plate([root, (s*(.247+i*.028),1.105-.16*i,-.018),
                                   (s*(.313+i*.143),1.346-.201*i,-.117*i)],.118,.023,
                                   [(0,0x2A3065),(.38,0x884AD9),(1,0x46DAFF)],outline="petal",twist=s*.32),
                  mat="jelly",follow=(root,.388,.32),phase=.5+.11*i+s*.046)
        c.add(f"tentacles {s}",
              [ribbon([(s*.129,.82,z),(s*.223,.548,z+.048),(s*.084,.272+i*.108,z-.067),
                       (s*(.179+i*.137),.032+.142*i,z-.087)],
                      .044,.012,reef,few=6,twist=s*1.54)
               for i,z in enumerate((-.147,.022,.138))],
              mat="energy",glow=.35, follow=((s*.142,.785,0),.637,.54),phase=.44+s*.117)
    c.mark("hood", [(-.11,1.034,.059),(-.026,1.077,.049),(.039,1.08,.051)],.018,0x6BACF4)
