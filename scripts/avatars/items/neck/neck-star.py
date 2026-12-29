"""A fat star on a smooth chain. The effect shines from the middle of the star."""
from kit.cloth import *

STAR_AT = (0.0, 0.432, 0.098)


def build():
    half_ = [(0.0, 0.556, -0.060), (0.045, 0.555, -0.036), (0.058, 0.550, 0.005), (0.052, 0.532, 0.050), (0.030, 0.505, 0.076), (0.0, 0.488, 0.090)]
    line = np.array(half_ + [(-x, y, z) for x, y, z in half_[-2:0:-1]], F)
    for _ in range(6):
        g = np.stack([trunk(line + d) - trunk(line - d) for d in np.eye(3, dtype=F) * F(0.004)], 1); g /= np.linalg.norm(g, axis=1, keepdims=True)
        line = line - g * (trunk(line) - F(0.002))[:, None]
    chain = strand(line, 0.0095, steps=60, closed=True)
    x, y, z = STAR_AT
    pendant = move(plate(outline(star(0.046, 0.025), 0.007), 0.026, 0.011), STAR_AT, turn(x=-8))
    pendant = fuse(pendant, ball((x, y, z + 0.008), (0.024, 0.024, 0.012)), k=0.008)
    link = rod(line[5], (x, y + 0.046, z - 0.006), 0.0085)
    return Item({"full": [
        Piece(fuse(chain, link, k=0.004), "secondary", "metal", 700, trunk_weights, voxel=0.0028, name="chain"),
        Piece(pendant, "primary", "metal", 420, all_on("chest"), voxel=0.0028, name="star"),
    ]}, around=[everything])
