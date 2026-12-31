"""Glasshorn Grazer. A slate antelope carries a garden of wind-cut glass."""
from kit.eternity import *

TABLE_ATLAS = 320

SLATE, CLOVER, SNOW = 0x485263, 0x528263, 0x9BFAB1
RIVER = [(0,0x215F72),(.55,0x32D69E),(1,0xD6FFB7)]


def build(c):
    c.slant = .1
    c.add("ribs", stone([(.116,-.432),(.195,-.296),(.185,-.085),(.223,.116),(.16,.248)],
                        (0,.513,0), (0,.128,1), shades(SLATE), wide=(.86,1.12)),
          block([(0,.549,.048,.2), (0,.698,.154,.171), (0,.817,.213,.123)],
                shades(CLOVER), up=(0,0,1)), mat="hide")
    for s in PAIR:
        for z in (-.265,.141):
            step = s*.067
            c.add(f"shank {s} {z}",
                  block([(s*.113,.553,z,.105), (s*.125,.336,z+step,.071),
                         (s*.139,.228,z+step-.062,.052), (s*.157,.071,z+step,.035)],
                        shades(SLATE), sides=5, up=(0,0,1)),
                  box((s*.16,.048,z+step+.025),(.115,.095,.179),0x35293D,taper=.53),
                  mat="ceramic",rough=.05)
        c.add(f"shoulder {s}",
              [plate([(s*.13,.639,z), (s*.214,.567,z-.034), (s*.186,.422,z-.072)],
                     .096,.032,shades(CLOVER),face=(s,0,0),outline="scale")
               for z in (.134,.026,-.11,-.26)], mat="painted",finish=dict(crack=1))
    c.add("mane",[crystal((0,.711-.035*j,.112-.116*j),(.016,.947-.064*j,.041-.122*j),
                         .064,RIVER,sides=5,seed=j) for j in range(5)],mat="crystal",glow=.18)
    c.add("face",block([(0,.854,.138,.107,.119), (0,.849,.296,.168,.147),
                        (0,.766,.44,.108,.099), (0,.706,.491,.073,.075)],
                       [(0,SLATE),(.46,0x95A89D),(.91,0x60515B),(1,INKSTONE)],
                       sides=7), mat="ceramic",rough=.039)
    eyes(c,(.122,.859,.386),.073,out=.74,iris=FLARE,glow=.78)
    c.add("ears",[both(m) for m in ear((.11,.863,.213),(.344,.956,.048),.062,SLATE,inside=GOLD)],mat="hide",
          follow=((0,.865,.217),.38,.25))
    c.add("antlers", both(block([(.092,.908,.25,.067),(.245,1.004,.246,.053),
                                  (.331,1.19,.188,.042),(.304,1.377,.099,.003)],
                                 RIVER, sides=5, cap=(0,0))),
          both(crystal((.266,1.045,.23),(.521,1.219,.129),.047,RIVER)),
          both(crystal((.317,1.167,.19),(.196,1.318,.261),.04,RIVER)),mat="crystal",glow=.21)
    c.add("tail",plate([(0,.605,-.361),(.105,.43,-.508),(.197,.406,-.595)],
                       .062,.032,RIVER),mat="painted",follow=((0,.609,-.367),.302,.3))
