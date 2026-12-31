"""An apprentice learning to pick up a plasma bead with a new three-fingered hand."""
from people import *
from people.dynasties import *

TURN = 0.16
fig=Figure("f",muscle=1.13,hip=(8,12),hips=(-.023,-.023,0),turn=-21,sway=-9,lean=6,look=(11,18,-6),
           hands=((.236,.889,.239),(-.199,.712,.126)),elbows=((.42,-1,-.26),(-1,-.32,-.61)),
           feet=((.16,.12),(-.132,-.078)))
PERSON=p=Person(fig,rim="nocthra",side=1)
h=Head(fig,skin=0xAE6E57,eyes=SUN,brows=INK,lip=0x7D3943,nose=1.11,bridge=.88,cheek=1.14,smile=.48,
       brow_shape=(.74,.24),open=.89,chin=1.03,freckles=.8)
p.add(h.part(tris=737),short(h,0x7F3343,wild=.8,side=.028,top=.17,front=.152,flow="right",tris=395),
      goggles(h,IRON,lens=MAGMA))
tunic(p,COAL,IRON,MAGMA)
p.add(jacket(fig,RUST,low=.768,sleeves=(.42,.87),open=.03,loose=.021,thick=.013,tris=505,
             paint=piping(fig,SUN,.03,glow=.35)),pouch(fig,-65,.674,IRON,(.084,.09,.047)),
      guard(fig,"leg",0,.178,.53,RUST,trim=SUN))
auger(p,0,"claw")
gesture(p,1,"relaxed",(.7,-.72,.35),color=IRON)

