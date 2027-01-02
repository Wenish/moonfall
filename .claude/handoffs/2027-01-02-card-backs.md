# Three Moonfall card backs

Status: done
Created: 2027-01-02 · Updated: 2027-01-02
Next step: None. All three prints are playable with the back query parameter.

## Goal

Three finished designs to compare in play. Keep the crescent and dot, give each print a distinct character and leave space around the mark.

## Done when

- [x] All three work in play and look good close up and in a hand.
- [x] The verify skill is green.

## Constraints

- GAME.md Art direction, line 1175. Preserve the logo, no gameplay changes or per-card differences.

## Context pointers

- src/client/theme.ts drawMoon, src/client/cardArt.ts, Documentation/NOTES.md Rendering.

## Work packages

### WP-0 Map uses [x]
Agent: Explore
Depends on: none
Files: src/client, scripts/art/gallery (read only)
Do: Locate every rendering path for a card back and the best preview method.
Check: Report paths and lines.
Result: booster.ts:64 is the single painter for the decks, enemyHand, gambles, booster and walkout. cardArt.ts:512 snapshots the result, then destroys the container. The gallery can compare them using the same code.

### WP-1 Art and integration [x]
Agent: inline
Depends on: WP-0
Files: client painters, preview, GAME.md
Do: Design the three prints and make them easy to compare.
Check: Render a comparison, view in game, verify.
Result: Meridian, Tide and Vesper use the existing drawMoon over a cached print. Compared the three at full size, in enemyHand and in Gambles. Checked Meridian on both decks and the other two in boosters. Comparison pictures are in Documentation/ArtDirection/images. Typecheck passed, 787 tests passed, smoke passed with two players and 824 client entries. Reviewed .smoke/check/screenshot.png with the original print.

## Decisions

- 2027-01-02: Select one print per page with ?back= so that all cached textures agree. Keep today's default until a design is chosen.

## Open questions

- None.
