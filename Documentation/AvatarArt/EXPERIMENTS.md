# Experiments

What was tried, what stayed, and what didn't work. Read it before trying it again. Newest last.

| Question | Tried | Result |
|---|---|---|
| How to model without hands? | Distance fields, meshed with the `openvdb` that Blender brings | Stayed. Soft blends, exact normals with few triangles, and shade in folds come for free. Nothing to install but Blender |
| Textures or colors in points? | A color channel for each point | Stayed. Any color without a second mesh or a texture, and all models together take 1.6 MB |
| One node for each item? | All of a look melted into one mesh, with the face apart | Stayed. Two draws and one skeleton for each guest, whatever they wear |
| Baked light and neon edges, as on the reference sheet? | Only shade in folds, turned plum. The café's lights do the rest | Stayed. Guests look right at a pink lamp, a cyan one and in the dark |
| Blush on the cheeks? | On every face at first | Gone. The owner doesn't want it, on any face |
| Clothes close to the body? | The first golden characters had shirts as a slightly thicker body | Gone: "looks pressed onto the body". Tops are trapezoids now, sleeves and legs shapes of their own |
| Fuse sleeve and trunk? | One soft shape, weights blended at the shoulder | Gone. When an arm went up, skin and cloth stretched like gum. Pieces that move differently are never fused. Pushed into each other they make a seam by themselves |
| Thighs come up through the hem when sitting | Moving some of the hem along with the thighs | Worse: jagged, and it bent when walking. A bone of its own, `hem`, which lifts and widens, solved it for all tops at once |
| Hats on thick hair | Cut off everything above the band | Left a flat ledge under it. `pressed()` flattens the locks first, then cuts |
| Clips on 16 hairstyles | Pushed straight out from one place | Sank into locks or floated. `kit/fit.py` now looks up the head for the first place with hair all around |
| Earrings, headphones | One number for both | Earrings floated beside short hair. They have a number of their own (`lobe`), and headphones an arch that follows the head (`band`) |
| A bow tie over hoods | Moved out all around, like a scarf | Its corners were pulled apart. Flat things only move forward (`flat`) |
| Wristbands | Moved out by the widest part of the top | Became a disc, because the trunk was measured too. Only pieces with `arm_weights` count |
| Teeth on a zip, ribs smaller than 0.012 | Modeled | Looked torn in the café. A smooth, thick band reads as a zip |
| Pictures for the wardrobe | Files, or taken in the game | Taken in the game: always right and nothing to load |

## Known weak spots

- Raised hands go through braids and long hair.
- Long straight and long wavy hair hides most of a backpack.
- Seen from above, as in the café, the bucket hat's brim covers part of the eyes.
- The ribs on the bomber jacket and the cardigan look gathered from close by.
- The knee pads of the space pants stretch when sitting.
- With both arms up, a thin light line can show under the chin.
