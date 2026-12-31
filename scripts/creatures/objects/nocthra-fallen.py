from people import *
from people.vaults import *

PERSON = p = Diorama(rim="nocthra")
# A luminous silhouette rising from the helmet.
p.pilgrim((0,.28,-.11),.97,0x7344AF,LILAC,.53)
p.piece(ball((0,.21,.12),(.24,.218,.196)),IRON)
p.piece(box((0,.23,.29),(.38,.061,.073)),INK)
p.piece(box((0,.24,.328),(.29,.023,.016)),LILAC,"neon",1)
for i in range(12):
    a = i*2.4
    p.tile([(-.066,.081),(.061,.1),(.098,-.027),(-.04,-.107)],(.47*math.sin(a),.1+.092*i,.13*math.cos(a)),SILVER,(25,17,i*63))
for i in [-1,1]:
    p.piece(strand([(0,.32,.03),(i*.29,.56,.02),(i*.22,.88,.1),(i*.35,1.18,.05)],[.012,.031,.021,.004]),LILAC,"neon",.81)
