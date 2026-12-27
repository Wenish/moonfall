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

## In short

```sh
npm run avatars                       # makes what changed, in Blender without a window (nothing else to install)
npm run avatars top-moon-hoodie       # only this one. A slot's folder works too: `npm run avatars shoes`
npm run avatars:check                 # everything there, within its budget, painted as the catalog says
npm run avatars:look -- .smoke/av/shoes.png slot shoes shoes-skate,shoes-retro   # pictures: from three sides, and as in the café
npm run avatars:look -- .smoke/av/golden.png golden -- .smoke/av/poses.png poses # two sheets at once
```
