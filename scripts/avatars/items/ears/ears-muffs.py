"""Two big fluffy puffs on a slim band. Under a hat only the puffs and their buttons stay."""
from _shared import *


def build():
    middle = EAR + v(0.022, 0, 0)
    puff = ball(middle, (0.054, 0.088, 0.088))
    a = np.linspace(0, 2 * np.pi, 7, endpoint=False)
    tufts = [ball(middle + v(0.010, 0.058 * np.cos(t), 0.058 * np.sin(t)), (0.042, 0.040, 0.040)) for t in a]
    fluff = pair(fuse(puff, *tufts, k=0.022))
    soft = Piece(fluff, "primary", "cloth", 1000, head_only, voxel=0.0038, name="fluff")
    button = pair(ball(EAR + v(0.074, 0, 0), (0.012, 0.026, 0.026)))
    yoke = strand([EAR + v(0.040, 0.040, 0), EAR + v(0.040, 0.090, 0), on_head(90, 26, 0.034)], [0.022, 0.022, 0.026], [0.014, 0.016, 0.022], out=[(1, 0, 0)] * 3, steps=12)
    band_ = fuse(pair(yoke), headband(0.027, 0.022, start=26), k=0.008)
    return Item({"full": [soft, Piece(band_, "secondary", "vinyl", 380, head_only, voxel=0.0036, name="band"), Piece(button, "secondary", "vinyl", 100, head_only, voxel=0.003, name="buttons")],
                 "hat": [soft, Piece(button, "secondary", "vinyl", 100, head_only, voxel=0.003, name="buttons")]}, around=[], about={"band": True})
