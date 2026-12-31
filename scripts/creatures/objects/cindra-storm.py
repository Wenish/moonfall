from people import *
from people.vaults import *

PERSON = p = Diorama(rim="cindra")
TURN = 0.09
p.pilgrim((.07,.012,.22),.38,IRON,SUN)
p.pilgrim((.34,.02,.15),.32,RED,ICE)
for i in range(9):
    a = i*.36
    p.piece(move(box((0,0,0),(.26,.36,.34),.048),(.14+.58*math.cos(a),.08+.67*math.sin(a),0),turn(0,0,np.degrees(a))),COPPER,"bone")
for i in range(15):
    x,y = -.8+(i%6)*.254,.61+(i//6)*.25+.138*math.cos(i)
    p.crystal((x,y,.35-.06*math.sin(i)),.108+.05*(i%3),[ICE,SUN,0xFF7356][i%3],(10,10,45))
    p.piece(rod((x-.24,y+.24,.34),(x,y,.34),.004,.018),SUN,"neon",.8,.008)
