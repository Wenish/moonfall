"""Big round beads in two colors, one after the other around the wrist."""
from kit.cloth import *


def build():
    fore = all_on("foreL")
    middle = on_arm(0.146)
    side = np.cross(ARM, (0, 0, 1)); side = side / np.linalg.norm(side)
    other = np.cross(ARM, side)
    count, r = 10, 0.052
    beads = []
    for t in np.linspace(0, 2 * np.pi, count, endpoint=False):
        way = side * np.cos(t) + other * np.sin(t)
        # a little longer along the arm, so they still touch over a cuff
        beads.append(move(ball((0, 0, 0), (0.020, 0.023, 0.020)), middle + way * r, frame(ARM, way)))
    cord = ring(middle, r - 0.004, 0.008, frame(ARM, other))
    return Item({"full": [
        Piece(fuse(*beads[0::2], cord, k=0.003), "primary", "vinyl", 380, fore, voxel=0.003, name="beads"),
        Piece(fuse(*beads[1::2]), "secondary", "vinyl", 300, fore, voxel=0.003, name="other beads"),
    ]}, around=[arm, hand])
