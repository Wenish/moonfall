# Avatar art

How guests of the café look and what they wear, from the reference sheet to the wardrobe. This folder is the truth about them. For
everything else see [Documentation/ArtDirection](../ArtDirection/README.md).

![The reference: two characters and the kinds of things they wear](images/reference-kit.webp)

| To do this | Read |
|---|---|
| Understand the look | [Art direction](ART_DIRECTION.md) |
| Make a new thing to wear, by hand or as an AI agent | [Making an item](MAKING_AN_ITEM.md) |
| Know how models get into the game, and how looks are saved and sent | [How it works](HOW_IT_WORKS.md) |
| Know what was tried, and why it's done this way | [Experiments](EXPERIMENTS.md) |

## Everything there is

2 bodies, 12 skins, 22 hair colors, 16 hairstyles, 10 hats, 10 faces, 16 tops, 10 pants, 10 pairs of shoes and 18 accessories.

![Both golden characters, the measure for everything else](images/golden.webp)
![112 looks put together by chance, always the same for the same seed](images/random.webp)

All of one kind, from three sides and as in the café: [hair](images/sheet-hair.webp), [headwear](images/sheet-headwear.webp), [faces](images/sheet-face.webp),
[tops](images/sheet-top.webp), [pants](images/sheet-pants.webp), [shoes](images/sheet-shoes.webp), [accessories](images/sheet-extras.webp).
In the game: [the café](images/game-cafe.webp), [the wardrobe](images/game-wardrobe.webp).

## In short

```sh
npm run avatars                       # makes what changed, in Blender without a window (nothing else to install)
npm run avatars top-moon-hoodie       # only this one. A slot's folder works too: `npm run avatars shoes`
npm run avatars:check                 # everything there, within its budget, painted as the catalog says
npm run avatars:look -- .smoke/av/shoes.png slot shoes shoes-skate,shoes-retro   # pictures: from three sides, and as in the café
npm run avatars:look -- .smoke/av/golden.png golden -- .smoke/av/poses.png poses # two sheets at once
```
