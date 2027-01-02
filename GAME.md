# Moonfall

What the game is: rules, cards and design. "Later" lists what isn't built yet.

## The game

**Goal:** Reach 8 points by capturing and holding two moons in the middle of a café table.

**Players:** 1v1. You start in the walkable café (below). One click on Play finds a match from anywhere in it. After 10 seconds alone, a café regular sits down, unless you'd rather wait for a player (below). A player who disconnects has 30 seconds to return (a page reload counts) before a bot takes over. Leaving on purpose hands the seat to a bot at once.

**The café floor**: the lobby is a room you walk through, up to 24 guests in each, and you see everyone else in it.
- Walk with WASD, the arrow keys, or by clicking, tapping or holding on the floor. Guests walk around tables and through each other.
- **Tables:** 8, for two. Click one, or walk up and press the main button, to sit down. Whoever sits opposite is your opponent, and a bot comes if nobody does. Everyone sees who sits where, who waits and the live score.
- **Waiting for a player**: alone at a table, "Wait for a player" keeps the bot away for as long as you like. The table tells everyone "Waiting for a player", and Play brings the next guest to you. "Play a bot now", in the same place, asks one over at once.
- **Café regulars**: eight bots with a face, a deck of two planets, a way of playing and things to say. Pip and Odette are easy (starter decks, now and then a weaker move), Bruno, Kiko and Vesper fair, Ignatius, Juniper and Sable hard (they look a move ahead). New players meet an easy one, those with more than 2 rares in their deck a fair one and, once they beat one, the hard ones too. One they haven't beaten comes first. "Play a regular" at the table shows all eight, ticked when beaten, and starts with any of them; the countdown waits while you choose. Rematch keeps the same one, "Next regular" brings another. They pay what bots always paid. Beating 2, 5 and 8 of them are milestones, the last with the title "House Champion". A bot that takes over for a leaver is Barista Bot and doesn't count. The roster is `src/shared/regulars.ts`.
- **Champions**: four more bots, behind a tab of their own in the same chooser: Magnus, Octavia, Corvin and Zenobia. Each plays the best deck the simulation found for one of the four strongest sets of colors (`Documentation/DeckLab.md`), looks a move ahead and makes no mistakes on purpose. **They only come when you pick one:** never after the countdown, with "Play a bot now" or "Next regular". A rematch stays with them. They pay like any bot and get a tick when beaten, but don't count for the milestones of the regulars. After a change of cards that moves the strongest decks, run the simulation again and give them the new ones.
- **Choosing a deck**: at a table you pick one of your finished decks, and the one you played or changed last is picked already. As soon as a second player sits down, "Choose your deck" counts down from 5, and both can still switch. Then the match starts. If someone leaves meanwhile, the other goes back to waiting. A bot starts at once, because you could choose while you waited. Nobody sees which deck you pick, and a rematch keeps it.
- **Play** takes you straight to a table where someone waits, else to a free one. With all tables taken, the match is played off the floor ("in a match").
- **Watching**: walk up to a table where a match is on and a round eye floats over it. Click or tap it to watch, against a bot too. Spectators see everything the players both see, live, but never a hand, only how many cards are in it. Players aren't told and nothing changes for them. "Stop watching" or Escape goes back to the floor, and so does everyone when the last player leaves.
- **From across the room** a table shows its match in miniature, redrawn every 2 seconds: cards for each hand, a pawn per monster in its planet's color, and a ring around held moons in the color of the holder's mug. Whoever's move it is leans in, with a hop as it starts. A café regular sits there for a bot, or a robot when one took over for a leaver.
- **Watching a booster**: whoever opens a booster stands still and holds it up, and everyone on the floor sees it tremble, rip apart, and each card come up over their head as they turn it over, in the condition it was pulled in. For a super rare they jump around in a pillar of light, with rings and gems circling, and hold the card up large for 9 more seconds. Point at one of these cards, or tap it, to read it large with what its keywords mean, as in a match. A tapped one stays until the next tap, even once the booster is put away, and nobody walks off for either tap. What's in the pack stays a secret until a card is turned over: the server only shows those (`GuestState.pulled`).
- **Trading**: walk up to a guest and press F or "Trade" over their head, or click them (see Trading).
- **Player cards**: click any guest on a floor — or yourself — to open a compact player card at the top-left (under the top bar on upright phones). It shows their avatar portrait, café title (automatic or one they earned) with how many milestones they claimed, collection progress across all cards in a five-color planet bar (with Super Rare and Grade 10 badges), The Long Night progression (lantern, highest level cleared, runs won, and co-op runs), positive community counts (matches played, trades completed, coffees brewed, boosters opened), their auto-featured signature card (hover or tap to read it large), and a quick "Visit" button if they have an open room. Never shows losses, win-rates, coins, decks, or closed rooms. Your own has "Milestones", "Invite a friend" and "Change name", anyone else's "Play together", "Add friend", "Mute" and "Block".
- **Play together:** asks that guest for a match. They have 20 seconds to answer with a note at the top, and after a no you wait 30 seconds before asking them again. On yes both sit at one free table; with all café tables taken the match is off the floor. A room needs a free game table, and the furniture store has none.
- **Invite a friend:** a 6-character code on your own player card, good for 10 minutes while you stay in that café. Whoever types it in there comes to the same café, next to you, with your player card open. Codes aren't saved and bring no reward.
- **Friends**: "Add friend" on a player card or after a match against a player sends a request. The other gets a note, or finds it later in their list. The friends list (the two people beside the wardrobe, or G) shows up to 50 friends and whether they're offline, in the café, in a room, in the furniture store or in a match. "Go to" brings you to them, into rooms by the lift's usual rules and never into closed ones. "Play together" asks them for a match, and travels there first if need be. Friends can be removed, and a short note says when one comes online. After a no, asking again waits 5 minutes.
- **Mute and block**: Mute hides a guest's chat, typing and emotes until you reload. Block is saved, ends a friendship and stops chat, trade, match and friend requests both ways. Unblock from the friends list.
- **Card grading**: the counter on the left, with an owl who has a loupe (see Grading).
- **First steps**: a list at the bottom right shows new guests what there is to do, in this order: learn to play, get the starter deck, play a match, open a booster, build a deck, choose their look, go into The Long Night, have a card graded, get a room of their own, buy some furniture, get a coffee and take the advanced lessons. It starts with the cards and their first rewards, goes on to making the guest your own and The Long Night, and ends with what is just for fun or for later. Clicking one walks there: buying furniture goes on over the lift to the store's catalog, and only a purchase there counts. What's done gets a tick, whichever way it was done, and the next one is lit. Nothing waits for it: the X puts it away for good, a "?" in its place brings it back, and it goes by itself once everything is done. Phones only show the next step. Until you walk or take the lesson, the line over Play says what the game is about: capture moons, first to 8 points. It's saved with the profile, and stays away for guests who had a starter deck before there was a list.
- **Tutorial table**, in the back on the right under a neon question mark: a round against Barista Bot, who explains it (see Tutorial). Everyone gets a round of their own, so it's never taken.
- **Advanced table**, left of it under a neon exclamation mark: Barista Bot in a scholar's cap teaches five strategic moves (see Advanced lessons). Everyone gets a round of their own here too.
- **Cashier:** gives you your free starter deck, sells boosters, and buys and sells single cards (see Collecting). "Close" in the corner, Escape or a walking key goes back to the café.
- **The shelf** behind the counter shows what the cashier has: boosters of each planet and of energy cards on top, and every single card in stock below, in the condition it's in, the most expensive first, with a glowing stand for rares. The three best stand on the counter. Cards graded 8 or more come before all others, on a stand with a halo: teal, and gold with circling sparks for a 10. Up to 3 copies show as a small stack, and pointing at a card tells its name, grade, how many are left and the price. There's room for 25 different cards; the shop screen lists all.
- **The airlock**, on the right: the way into The Long Night (see there).
- **Coffee machine**, left of the cashier: walk up to it for a free coffee, an espresso or a cappuccino. It takes 3 seconds to run into a glass cup, and you can't leave until the cup is in your hand. Then you walk freely. Everyone on the floor sees it, and hears it if they're close. Two guests can make one at once, a third waits. It's only for fun: it changes nothing in a match. (Numbers are `COFFEE_TIMES` and `SIPS` in `src/shared/lobby.ts`.)
  - **Espresso** (Space at the machine): drinks itself, in two sips of 2 seconds each, from the 4th second, with a very soft swallow.
  - **Cappuccino** (E at the machine): a larger cup with 20 sips, one for each press of E. The button "Sip" does the same and counts them.
  - **The cup stays in your hand**, empty or not, also at a table. Throw it in the trash can between the coffee machine and the grading counter with the main button, or drop it anywhere with Q or "Drop". You need free hands for another coffee. A cup that wasn't empty leaves a puddle.
  - **The cleaning robot** waits on its mat right of the counter. When a cup has been on the floor for 10 seconds it sets out and eats every cup on the floor — including new ones dropped before it's back on its mat — before going home. With more than 30 cups it doesn't wait, and at 50 only the trash can takes more.
- The main button says what it does where you stand: Play, Sit here, Play (name), Get my starter deck, Shop, Grade my cards, Espresso (with Cappuccino next to it) or Throw my cup away. At the tutorial table it's Learn to play.
- **Chat**: press Enter or T, or click the line at the bottom left, write up to 80 characters and press Enter again. Everyone on the floor sees it in a speech bubble over your head and in the log.
  - **The log** is always at the bottom left, in the café and in matches: the last 200 lines since you opened the page, with a name in the color of its bubbles. It scrolls, and stays where you scrolled to when new lines come. Only screens that cover everything hide it, like the deck browser, and a card shown large over it.
  - **Enter always opens the chat**, in a match and over other screens too. It never plays, sits down, buys or asks for a rematch; Space and the buttons do.
  - Bubbles pop up, follow whoever spoke and have their top's color (yours is teal). A guest's last 3 stack (2 on phones), and bubbles make room for each other instead of overlapping. They go after 5 to 10 seconds, longer for longer texts.
  - Three dots show who is writing. One to three emoji alone are drawn large. You can walk by clicking while you write.
  - Nothing said is kept on the server, so the log starts empty after a reload. A guest can say 4 things at once, then one every 1.5 seconds.
- Guests get a random dessert or coffee name, remembered in the browser. Whoever signed in with Discord goes by their name there, up to 20 letters, with a number after it if it's taken. Anyone can pick a name of their own instead, 3 to 16 letters or digits, from their player card or the friends list, and go back to the usual one. Names of the bots, regulars and desserts are reserved. A new name shows once you stand up from a match.
- **Your look**: every guest is a small toy character with a body, skin, hair, face, clothes and accessories of their own, and everyone sees it. New guests, and those from before there were looks, start with one of eight outfits, always the same for the same guest.
  - **The wardrobe** (the T-shirt button or C, in the café and in rooms) shows you large, to turn and zoom, beside everything there is: 2 bodies, 12 skins, 22 hairstyles, 13 hats, 10 faces, 22 tops, 14 pants, 14 pairs of shoes and 28 accessories. One of each kind of accessory can be worn at the same time. Four accessories for 300 coins have small moving lights: the comet hair clip, the star pendant, the orbiting planet and the jetpack. Most things have parts whose color can be changed.
  - Anything can be tried on. Both bodies, all skins, faces and colors and a starter set of 22 things are free. The rest costs 40, 80, 150 or 300 coins, once, and is paid when you save: "Buy and save" says how much. What's bought can't be sold or traded.
  - Others see it once it's saved. Leaving with changes asks first. "Surprise me" puts together a look from what's yours, "Undo all" takes everything back.
  - The catalog with all prices is `src/shared/wardrobe.ts`.
- **Emotes**: wave, cheer, laugh, dance, clap and nod, with the smiley button or the keys 1 to 6. Everyone on the floor sees it. The dance goes on until you walk. Not at a table.

**The lift**, on a landing left of the café's floor and at the entrance of every other room, connects all of it: the café, the furniture store and the rooms of all players.
- Walk up to it and press the main button, or click it. "Where to?" lists the café, the furniture store, your own rooms with "New room" under them, and everyone else's rooms, those with the most guests first, then those whose owner was there last. The search finds a room by its name or its owner's.
- Its doors close over the screen and open again where you go. After a reload you start in the café, and so you do when a room is given up or the connection to it is lost.

**Rooms of your own**: everyone can have up to 5 and furnish them. The rules both sides share are in `src/shared/home.ts`.
- **Making one:** a name and one of six floor plans, two for each size. S is 8 by 6 tiles for 10 guests and 40 pieces of furniture, M 11 by 8 for 16 and 70, L 14 by 11 for 24 and 120. One plan of each size has a corner or a hole. The first room in S is free. After that S costs 200 coins, M 400 and L 800.
- **Who may come in** is up to the owner: *Open* for everyone. *Bell*: a guest rings, and the owner, who has to be in the room, has 30 seconds for "Let them in" or "Not now", also at a table or in a match. *Closed*: only the owner, and nobody else sees the room in the lift.
- **Sending someone out:** in their own room, the owner clicks a guest and presses "Send out" twice. The guest is back in the café and can't come in again for 10 minutes, whatever the room's access is. Someone still waiting at a table loses the chair, and a match that's already on goes on to its end.
- **Floor, walls and colors:** "Floor and walls" in "Room settings" has 6 floors and 6 back walls. Every room starts with stone tiles and a panorama window, for free. The others are paid for once in each room, and more in a larger one: 30 to 120 coins in S, 50 to 200 in M, 80 to 320 in L. From then on the owner can change back and forth between everything built in that room for free.
  - **Floors:** wooden planks, herringbone, honeycomb stone, stardust terrazzo, and moon phases in brass. **Walls** are designs of their own with other windows: wood and lattice, a ship's cabin with portholes, brick arches, moon gates, and an observatory with pointed windows. Stars and ships are seen through all of them.
  - A tap shows a floor or wall in the real room at once, only to the owner and without paying. "Build it for 60 coins" makes it real for everyone. Leaving without building puts back what was there.
  - 8 colors for the floor and 8 for the wall work with all of them, as often as they like and for free. They're dark and muted, so the light and the furniture stand out. All of it is in `src/shared/home.ts`: `FLOOR_KINDS`, `WALL_KINDS`, `buildPrice()`, `FLOORS` and `WALLS`.
- **In a room** it's like in the café: walk, chat, trade, watch, and look at your collection. Buying cards, coffee and grading are only in the café. "Play" from the café never seats anyone at a table in a room.
- **Furnishing:** only the owner, with "Furnish". The camera looks from above, the floor shows its grid, and the inventory is along the lower edge. Click a piece or drag it into the room: it's green where it fits and red where it doesn't. R turns it by a quarter. Click a piece that stands there to turn it, pack it up (X) or drag it somewhere else. With fingers it's the same, with buttons.
- **A piece is in the inventory or in one room, never both.** To use it elsewhere, pack it up first. The tile in front of the lift stays free, furniture can't be stacked, and rugs lie under it. Whoever a new piece would wall in stands at the lift again.
- **Furniture inventory:** the sofa beside "My Collection", or I, shows the furniture you have that stands nowhere, anywhere but in a match. It's a small screen of its own, so "My Collection" stays about cards and decks: a page of pieces with how many you have, and the one you pick large, with its size and what it's for. In a room of your own "Put it in the room" puts it in your hand. More kinds of furniture make more pages, not a larger screen.
- **Using it:** anyone can sit on chairs, sofas and beds. The owner switches the lamps and opens and closes the gates. A **game table** is a real one: a match with a friend or a bot, with the same rewards, and others can watch. A room can have 4, and they stay where they are while a match is on.
- **Giving a room up** brings all its furniture back to the inventory, and everyone in it to the café. What the room, its floors and its walls cost isn't paid back.

**The furniture store** is a large hall with one of each piece on show: 181 of them, in `src/shared/furniture.ts` and `src/shared/furnitureSets.ts`. Walk up to one, or ask at the counter beside the lift for the catalog, which shows one set at a time. Furniture is only sold here and can't be sold back, but you can trade it with other guests.
- **The way through** is a loop past eight showrooms, marked by arrows on the floor: from the lift down the left wing and back up the right one to the counter, which is right by the lift. A low wall divides the wings, with one shortcut halfway. The layout is in `src/shared/store.ts`, what the hall looks like in `src/client/storeHall.ts`.
- **Sets:** the 24 pieces of the Café, 15 Legends for 250 to 800 coins, and six themed sets for 30 to 260 coins: Retro Pop, Steel Loft, Mosshara Cabin, Vitrix Frost, Cindra Manor and Nocthra Castle. Each themed set has the same 18 kinds of piece (`ROLES`), enough to furnish a bedroom, a living room and a kitchen on its own. Their models are in `src/client/furniture/`.
- **Dividers and gates:** every set also has a room divider and a matching gate, one tile each. Side by side they join into a wall. A new gate stands open and guests walk through it. Closed, it blocks the way, and whoever is behind it stays there. The laser gate of the Legends works the same way: it's closed while its lasers shine.
- **Barriers:** the store's own low walls are for sale too, one in each set's colors and the plain Store barrier with the Café's pieces. They join up like dividers and look just as they do in the store. Each has a matching barrier gate, whose top flips up while the panel under it swings aside.
- **What you buy comes in a parcel** that you cut open with a swipe, a tap or Space, and out it jumps. The parcel is as large as the piece: tall for a floor lamp, long and slim for a rug, which rolls out. It's in your inventory from the moment you pay, so nothing is lost if you leave before opening it, and only you see it.
- **The dearer, the fancier** (`wrapOf()` in `src/shared/furniture.ts`): cardboard with tape up to 50 coins, a box with a ribbon up to 110, dark lacquer with brass and a moon seal up to 180, and above that a vault whose lock turns while neon runs up its edges.
- Then "Buy another" gets you one more of the same, and "Done" leads back to the catalog. Space never buys there, only closes. With reduced motion the piece neither jumps nor whirls, and nothing shakes.

**Sound**: cozy and soft, always in the background. The speaker button at the top, in the café and in matches, opens the volumes: everything, music, café, sounds and buttons, and a mute. The browser remembers them. Every sound with its files and volume is in `src/client/soundConfig.ts`.
- **Music**: three lo-fi tracks take turns in the café and furniture store, and two calmer ambient tracks play in personal rooms, crossfading smoothly when you take the lift. Each track fades out before the next fades in. In a match the music and the café get quieter, the café more, and they fade over when you sit down or get up. The music steps back a little for rare cards, blows and the end of a match. Nothing plays while the page is in the background.
- **The café is quiet**: occasional soft behind-the-counter sounds (a ceramic cup or saucer set down every 14 to 30 seconds, never continuous clinking) and distant, unintelligible human conversation are separate real recordings. Counter sounds come spatially from the bar — louder and clearer near the counter, softer and panned toward it as you walk away, and silent outside the café. Human chatter scales gently with how many guests are on the floor (silent when you're alone) and caps at a cozy level once 8 guests are there, so a full café stays pleasant. A small robot beeps once in a while. No hiss, and no synthesized dishes, talk or steam.
- **Spaceships** pass outside the window every 12 to 18 seconds, in the café and in matches: a donut saucer, a rocket, a freighter with crates and a teapot. Each flies a path of its own, anywhere between the sill and the top of the window, left or right, often slightly up or down. Those further away are smaller, slower and quieter. Where the buttons, or on phones the shelf, would hide them, they keep to the part that's seen. Each comes with a barely audible hum through the glass that moves along with it. They're only to look at, and everyone sees their own.
- How loud and how often each of these is, are `volume` and `every` in `src/client/soundConfig.ts`. The default mixer levels are Everything 100%, Music 15%, Café 5%, Sounds 30% and Buttons 15%; counter and chatter settings are `CAFE_COUNTER` and `CAFE_CHATTER`, and the playlists and fades `MUSIC`.
- In the café you hear steps on wood as feet come down, the coffee machine, sips, chairs, and cups landing on the floor or in the trash. Other guests are quieter the further away they are.
- Boosters rustle and tear, cards whirl and slap down, each a little higher than the one before, and each rarity above common has a chime of its own. A super rare walks out to drums, stone doors and steps, with a moment of silence before its chord. The music steps back for all of it. Grading has a stamp, the lens passing and a click as the case closes.
- In a match: cards you touch, draw and play, monsters arriving, moving, striking, blocking and falling, and a small bell as the turn changes. The last 5 seconds of anyone's clock tick like wood. Bell and ticks are quieter when it's the other player's move.
- Buttons click like wood, and what isn't possible knocks twice.

**Loading**: the game's name over a mug that a moon rises out of, as far as loading is, with a line saying what's happening. It stays until you've joined and the café, or your match after a reload, is drawn with everything in it. Then the camera moves in. If the server is away it says so and keeps trying; if the game can't start there's a Try again button.

**Collecting**: every card is something you own, and your decks are made of those. All numbers are in `src/shared/collection.ts`.
- **Start:** pick two planets at the cashier for a free starter deck: two of each of their 1st century commons and of the café's own monsters, 20 cards. You also have 200 coins, enough for two boosters. Whoever sits down without a deck plays with a borrowed starter deck of two random planets.
- **Boosters** cost 100 coins, one kind per planet: 3 commons, 1 uncommon, 1 rare, opened by ripping the pack and turning the cards over, the rare last (see Opening a booster). In 8 of 100 the rare is a **super rare** instead. Every card is from that planet or the café, and can come again: there's no limit to how many copies you own. Cards you have fewer than 2 of are three times as likely as the others. It takes about 93 boosters to have 2 of everything of one planet but its super rares, and 353 for all four (77 and 287 before the 8th century), less with the coins from spares and the cashier's single cards.
- **Energy boosters** cost 50 coins and hold 3 energy cards, each from any of the four planets: 2 commons and 1 uncommon. One of the commons can be something better: an uncommon in 8 of 100, a rare in 3, a super rare in 1. The uncommon is a rare in 10 of 100. So about one booster in five has an upgrade, turned over last. Free boosters from stamp cards are planet boosters only.
- **Opening a booster**:
  - **Rip it** with a swipe, like in Fruit Ninja: the pack is cut exactly where you swiped, in any direction. The two halves fly apart, foil and light burst out, and the cards are dealt onto the table. A tap or a short swipe only makes it wobble. Space swipes for you.
  - **Turn a card over** with a click: it lifts off, whirls around in space and slams down, which pushes the others aside. Uncommons whirl once more and rares twice, and only the last half turn shows what it is. Cards lying face down lean towards the mouse.
  - **A super rare walks out**, like a star in a football game: it spins into light, spotlights come on in front of a closed moon gate, and three hints fall: its planet, its kind, its cost and Power. The gate opens, a dark figure walks out against the light, everything goes quiet, and then it stands there in full color under its name, until its card slams down among fireworks. About 9 seconds; a click skips to the card. Face down it glows like any rare, so nobody knows before.
  - With reduced motion there's no whirling, shaking or flashing, and a super rare starts with the figure in full color.
- **A booster you paid for is always yours**: it's saved until you've turned over all its cards. After a lost connection, a reload or a match it opens by itself in the café, and no other can be bought before. A page from before an update with new cards is asked to reload, and pays nothing.
- **Single cards**: sell any card that isn't in one of your decks to the cashier for 10, 20 or 30 coins by rarity (60 for a super rare). The cashier only has the single cards players sold, as many as they sold, and sells them for 30, 60 or 120 coins (500 for a super rare). Those are the prices without a grade, however worn the card is; a grade multiplies both (see Grading). The cards on sale are counted by card and condition. "Sell spares" sells copies without a grade, the most worn first, down to 2. The stock is shared by everyone and survives updates. The cashier's panel has a button for each side: "Buy single cards" shows what's for sale, "Sell my cards" your own copies, those he takes and pays most for first. "New to me" and "Spares" leave only the ones you don't have, or have more of than a deck can use. Buying, and selling a card you may want to keep, takes a second click.
- **Grading** (numbers in `src/shared/grading.ts`): every copy of a card has a condition from 1 to 10 from the moment it's made, and shows it at once as wear: rubbed corners and nicks from 9 down, scratches from 7, a bent corner from 5, a coffee stain from 4, folds from 3, a tear from 2, dirt and tape on a 1. A 10 has nothing. Nobody is told the number.
  - Out of 1000 new cards 5 are a 10, 20 a 9, 60 an 8, 120 a 7, 180 a 6, 200 a 5, 170 a 4, 125 a 3, 80 a 2 and 40 a 1.
  - The grading counter tells the grade for 15, 30, 45 or 90 coins by rarity. It's never lower than the card looks, and can be higher: 12% of the time for a 1, up to 28% for a 9. Each grade more after the first has a 35% chance, so a 1 becomes a 10 once in 37,000 times. The card then looks like its new grade.
  - **The grading machine** is an owl made of metal. Your card falls into its head and lands behind the window in its belly. A lens goes over every corner, a line of light sweeps up and down, and the owl's eyes follow. A shutter comes down, a stamp thumps, and a sealed envelope slides out and flies up to you.
  - **The envelope:** a click breaks the seal, the flap opens and the card slides out. A swipe rips the envelope exactly where you swiped, like a booster. Space clicks for you.
  - Then ten lamps light up one by one to tell the grade, first up to what the card looked like, then maybe on. An 8 or better gets rays and sparks, a 10 a rain of gold. A click skips the machine, and another one the lamps. The grade is saved before any of it starts, so nothing is lost if you leave.

![A card in the grading machine, its envelope, and a 10](Documentation/ArtDirection/images/grading-machine.webp)

  - **A grade is forever.** Nothing wears cards out, graded or not, and a graded card can't be graded again. It stands in a clear case with its number on top, also after it's sold.
  - Energy cards are graded like all others, the commons too. Only copies you own can be, not the ones the café lends.
  - A grade multiplies the cashier's prices: ×0.5, 0.6, 0.7, 0.9, 1.1, 1.4, 1.8, 2.5, 4 and 10 from 1 to 10. Grading pays on average from about 8 up. Below that it's a gamble. A whole booster, with only the right cards graded, still sells for less than it costs; a test checks it.
  - It's only about looks and coins: a card plays the same in any condition. The deck browser shows your best copy of each card. The grading counter has two lists, "No grade" and "Graded", with the fee on each card, and beside the chosen one what the cashier would pay for it with a grade of 4, 6, 8, 9 or 10. At both counters every copy has its own place. Pointing at one reads it there as well, and a click holds on to it, so moving to the buttons doesn't pick another. Click it again to let go.
  - **In a match** every card shows its wear, and its case with the number if it's graded: in your hand, large when you point at it or at its monster, on the chain, and when the enemy or whoever you watch plays it. You play with your best copies, and a card keeps its condition when it comes back to a hand or the deck. The bot's, borrowed and newly created cards look new.
  - Cards from before there were grades got a condition of their own.
- **Coins:** 50 for beating a player, 20 for losing to one, 30 and 10 against a bot, and 60 more for the first win of the day (UTC). That's more for playing with people, and something for everyone.
- **Stamp card:** each finished match is a stamp, won or lost, and 5 are a free booster.
- A match pays only who stays until the end and made at least 3 plays or moves. Leaving pays nothing.
- **Orders:** three small goals at a time, once you have a starter deck. There's no waiting: as soon as all three are done there are three new ones, and nothing runs out. Each brings 30 coins at once, and every 9 a free booster, as often as you like. They wait behind a note beside the first steps and open in their place when you click it. Going into the game, the note is closed. The end of a match or a night fight says how they moved on (`src/shared/orders.ts`).
  - **They lead to other decks:** each three are one about the table, one about a kind of card and one about a color, and the next ones are about something else if they can be.
    - **Table:** finish 3 matches, win one, win 3 fights in The Long Night, capture 6 moons, score 8 by holding moons, fight in 6 showdowns, destroy 8 enemy monsters, have a monster with 10 Power, win from behind, play 8 different cards in a match, win without playing a Trick, win with a single planet, or play a monster, a Trick and a Gear in one match.
    - **Kind of card:** monsters, Tricks, Gears, Actions or Showdown Tricks; cards for 2 energy or less, or 5 or more; monsters with up to 3 Power, or 6 or more; uncommons or rares; cards from one century, from the 2nd on; cards with a keyword or moment (Stealth, Warp, Resonance, Legacy, Quickdraw, Formation, Weaken, Surge, Armor, On Attack, On Death); Gambles, Bounties and Mofus.
    - **Color:** cards, monsters or Tricks of one planet, or café cards. The bar has the planet's color.
  - **Only what your cards can do:** an order comes once you own enough cards for it that go into one deck, so new cards bring new orders.
  - **Swap** one of each three for another of the same group. One you no longer have the cards for can always be swapped.
  - Most take 2 or 3 matches with a deck that suits them. One match adds only so much to an order, and lessons count for none. In The Long Night everything counts except what's about matches, also in a fight that's lost. For two, each has their own cards, and moons and showdowns are for both.
- **Milestones:** lasting goals to claim, on your own player card. A note under your coins says when one is ready.
  - **Binder:** a page for each century, counting its commons, uncommons and rares without the energy cards the café lends. A quarter brings 30 coins, half 50, and all of them a free booster and a title.
  - **Guestbook:** three tiers each for matches played, boosters opened (planet and energy ones, once all their cards are turned over), cards graded 8 or more, orders finished, Long Night runs won and runs won for two, for how many lanterns saw the morning and for how full the Night book is. Trades, coffees, lanterns and the book bring titles only. With all three claimed it goes on counting for good: the number is large, and the bar fills up to the next round one, which brings nothing. Where there's an end (regulars, lanterns, the book) it says out of how many. A card graded 8 or more counts for whoever had it graded, also once it's sold.
  - **Titles:** wear one you earned on your player card, or keep the automatic one. The rules are in `src/shared/milestones.ts`.
- Bots play a starter deck against decks with up to 2 rares, and a full one (`buildDeck`) against better ones, with random cards of all centuries.
- Coins can't be bought with money. Cards change hands through the cashier and in trades, furniture in trades, coins never do.

**Trading**: two guests swap cards and furniture, up to 6 things each. The rules both sides share are in `src/shared/trading.ts`.
- **Asking:** the other one gets a note at the top of the screen with "Trade" and "Not now" and has 20 seconds. Asking someone who already asked you is a yes. After a no you can't ask the same guest again for 30 seconds. Nobody can be asked at a table, with a booster in their hands or before they have their starter deck.
- **Offering:** your spare cards are on the left (below on phones), the rarest and best kept first, and both offers on the right. A tap puts a card in or takes it back. Point at a card, or hold a finger on it, to see it large, in its real condition, with how many you have. Cards your decks need aren't offered to you. The sofa over your cards shows the furniture in your inventory, with how many you have of each. What stands in a room has to be packed up first. The chat stays open.
- **Agreeing:** everything changes hands when both have agreed to the same offers. Any change takes back both agreements, and for 1.2 seconds after one nobody can agree, so nothing can be swapped out at the last moment. With only one side giving, the button says so: "Give it away for nothing" and "Take the present".
- **Nothing can be doubled or lost,** whatever happens. An offer is only a note: cards and furniture stay with their owner until `swapGoods()` in `src/profiles.ts` checks both offers once more against what's saved and moves everything in one database transaction. After a crash either all of it happened or none of it. Whoever leaves, sits down, loses the connection or logs in ends the trade, and nothing has changed. `test/trading.test.ts` kills a server in the middle of a swap to prove it.

![Two guests trade](Documentation/ArtDirection/images/trading.webp)

**Accounts**: everyone starts as a guest, whose collection is kept in this browser. "Log in" at the top creates an account from it, with a name and a password, which works on any device. Only you see that name: in the café you keep your dessert name. No email is asked for, so a lost password can't be reset. Logging in to another account leaves the guest's collection in the browser until you log out.

**Discord sign-in** is another way into an account, without a password, and always optional.
- Opened as an activity inside Discord, the game signs you in while it loads. It doesn't if you logged out there before, or use an account with a password.
- Everywhere else, like on itch.io, "Log in" has a "Continue with Discord" button that opens Discord's window.
- The first time, what you have as a guest becomes your account's. After that it's the same collection wherever you sign in with Discord.
- Logged in with a password, "Connect Discord" adds it to that account. Two collections are never merged.
- Everyone in the café and in matches sees your Discord name, and the button says so first.

**Deck browser**: "My Collection" in the café, and the Deck button in a match. The cashier's single cards use the same screen.
- **Your Decks**: up to 6, each a tile with its name, planets and number of cards, and a + for another one. A click opens a deck, with Back, Edit deck, Rename and Delete.
- **Deck editor**: the collection with all its filters on the left, the deck's list with its name on the right, and between them the card you point at in either, large and with its keywords. "Energy" over the list switches both sides to the deck's energy cards. On phones Cards, Energy and Deck are three tabs.
- **Saving:** nothing changes before "Save deck". Every way out of the editor asks first when something isn't saved: Save & Leave, Leave Without Saving or Cancel. If a trade takes the screen away, the editor is still open the next time. A deck with fewer than 20 cards can be saved, but not played.
- **One copy, one deck**: a copy of a card is in one deck at a time, energy cards too, except the common ones the café lends. The editor says on each card how many are in this deck and how many are left ("1 in, 2 left"), dims those that only other decks have, and names those decks beside the large card. What any deck has, finished or not, can't be sold or traded.
- **Building:** point at a card and change how many are in the deck with − and + right on it or in the list (beside the large card on phones). "Build it for me" makes a good deck of your planets from what no other deck has: the rarest cards first, on a curve of costs, with about 7 Tricks and Gear (`pickDeck` in `src/shared/collection.ts`). Clear it first to switch planets. Both ask once more before they replace a deck. In a match it's only for reading.
- **Views** at the top: your decks, all cards, the energy deck and **Keywords**, the glossary (see Cards). The cashier has Buy and Sell there, the grading counter No grade and Graded. Each view can be narrowed down by planet, by century, with one more switch like "Cards I own", and with the search field, which finds names, types, rarities, planets, keywords and words in the text (`matches` in `src/shared/browse.ts`).
- Cards are sorted by cost, with how many you own. Ones you don't have are dark. Point at or tap one to read it large, with its rarity, century and what its keywords and trigger mean.
- **Pages** have up to 21 cards (15 in the editor), and as many as fit at a readable size on phones. Go back and forth with ‹ and ›, straight to a page by its number, or by scrolling, swiping or the Left and Right keys. Cards are the same size on every page.
- **Century** is the edition a card came out in. Every card has one, and the browser filters by it. The first set is the 1st century, the later sets are the 2nd to the 7th, Neon Outlaws, the 8th, and Echoes of Eternity, the 9th.
- **Set symbols**: each century has a small symbol, at the bottom left of its cards and on its filter: a mug under a crescent moon (1st), a ringed planet (2nd), a cut crystal (3rd), a counter bell (4th), a telescope (5th), a wizard's hat (6th) a throwing star (7th), a sheriff's star with a revolver's chamber before a setting sun (Neon Outlaws) and the two halves of a Vault drawn apart around its core (Echoes of Eternity). They're drawn in `src/client/setSymbol.ts`. A new century needs one.
- On a card the symbol shines more the rarer it is, always in the same shape: one flat color on commons, silver on uncommons, polished metal in the color of the frame on rares, with light that moves as the card leans, and foil in all colors with a flashing star on super rares. On the filter it's one color.

![One card of each century with its symbol](Documentation/ArtDirection/images/set-symbols.webp)

![Two symbols as common, uncommon, rare and super rare](Documentation/ArtDirection/images/set-symbols-rarity.webp)

- In a match it shows how many cards are left to draw (never which) and whose move it is, with the clock against a player. It closes when you have to pick a card or the match ends.
- **On phones** all card screens have a layout of their own, one for each way of holding the phone, in which everything touched is at least about 32 pixels large. The filters are behind a "Filter" button and lie over the card you're reading, a cross closes the screen, and a tap on the large card shows it on the whole screen with all of its text. The cashier's boosters are in two rows on an upright phone, and the buttons in the café are larger.
- Left and Right turn pages, Up and Down change the planet. Space or Escape close it, and in the editor go back. In the search field Escape empties it first.

**Decks:** up to 6, each with 20 to 25 cards you own, at most 2 copies of each and at most 2 planet colors. Shuffled once; no deck searching. Three card types:
- **Monster:** has a cost and one number, Power.
- **Trick:** a one-time effect.
- **Gear:** a permanent object on the table (`Match.gears`). There are two kinds:
  - **Equipment** (`equip` cost): attaches to one of your monsters (or can be played unattached into your dock). A monster can wear any number of Equipment — Power bonuses add up, shared keywords use the highest number, and all worn triggers and Actions apply. Equipment stays attached until its wearer is destroyed or returned to hand, at which point it detaches into its original owner's dock (even if the monster was stolen). While unattached in your dock it is inactive, and on your turn outside a showdown you can pay its **Equip** cost to attach it to one of your monsters (click it or drag it onto the monster). Whoever reads a monster's card sees all attached Equipment tucked underneath it.
  - **Dock Gear** (no `equip` cost, `aim: "table"`): stands directly in your dock as a 3D relic, enters ready, and provides lasting (`In Dock`), triggered, or activated (`Action`) effects from the dock.
  - In a dock, monsters and Gears stand in one row, the Gears to the right of the monsters, so the cards in the hand never cover them. When it's crowded the row moves closer together and the Gears stand in a zigzag.

**Energy cards** are the resource, in an energy deck of their own (after Riftbound's runes): 12 cards, shuffled. 2 flip at the start of each turn and become planets on the table. Each gives 1 energy per turn, whatever its color, and glows until that is spent. Power costs recycle them (see there). The second player flips 3 on their first turn. Energy refills at the start of your turn; what you keep can pay for Showdown Tricks on the enemy's turn.

**Your turn (45 seconds against a player, no clock against a bot; the enemy can only act in showdowns):**
1. Score 1 point per moon you hold.
2. Flip 2 energy cards, refill energy, ready your monsters, draw a card. Opening hand is 4. An empty deck has no penalty.
3. In any order, as often as you can: play cards (monsters land in your dock, tired) and move each ready monster once, dock to moon or back. Each side fits 4 monsters per moon.
4. Moving onto a moon with enemies is an attack. It starts a showdown there at once; afterwards your turn goes on, so you can play cards or attack again.
5. End the turn: you capture the moons you stand on.

**Clock**: in matches between two players, a panel under the main button with the seconds left in large digits and a bar, teal on your move and pink on theirs. Below 10 seconds it turns red and pulsates once per second, on both players' moves and in showdowns too. For people whose system asks for less motion only the color pulsates. It's dimmed while a clash plays out. Matches against a bot (including after a bot takes over for a leaver) have no clock.

**Showdown** (after Riftbound's): against a player, the turn's clock stops and each decision gets 15 seconds. Against a bot there is no clock.
- The attacker starts with **focus**. Until they pass or play a Trick, they can drag in more ready monsters to attack together.
- Whoever has focus plays a Showdown Trick or passes, which hands focus over. Two passes in a row with no Tricks waiting start the clash.
- A Trick played here waits on the **chain**, and the other player gets **priority** to respond with one of their own. Two passes in a row (playing a Trick counts as its player's first) resolve the newest Trick, then whoever played the next one gets priority. A Trick whose target is gone does nothing. Once the chain is empty, focus goes to the player who didn't have it.
- If only one side is left on the moon and the chain is empty, the showdown ends without a clash.
- Showdown Tricks say so on the card and have a bright bolt in its corner, like Flare Shot or Bubble Wrap (`showdown` in `src/shared/cards.ts`). Everything else is for your own turn, outside showdowns.
- **Showdown Equipment** has the same bolt and can be played at the same moments, always onto one of your monsters: so far only Vanishing Act. In a showdown it waits on the chain like a Trick, but it isn't one: no Encore, no On Trick or On Reaction, and what stops or turns Tricks can't touch it. If its monster is gone when it arrives, it stands in your dock instead of being lost. Equipping it from there works only on your turn, outside showdowns, as with all Equipment.
- The game passes for a player who, from what everyone can see (cards in hand, energy, monsters that could join), can't do anything. It doesn't when they merely hold no such Trick, because that would give their hand away. Against a bot there's nothing to give away: there, in The Long Night and in the café (also once a bot took over for a leaver), it passes for everyone who has nothing they could really play, use or add, after a second. Lessons never pass for anyone.

**Tutorial**: the end of a match at the tutorial table, about 2 minutes. You start 5 to 4 ahead, and the bot holds the right moon.
- Three turns are enough, with one new thing at a time: play a monster, let it rest, take the free moon, see it score, then attack the other one, win the showdown with a Trick and make the last point with a capture.
- The bot says the next step in a panel above the main button. Teal dots run from the card or monster to where it goes, or the main button has a pulsating frame.
- **It never forces anything:** every legal move is allowed, and the bot then says what makes sense from there (`lessonHint` in `src/shared/lesson.ts`). It never attacks and doesn't take the last point, so nobody loses.
- **"Stop tutorial"** is always there and leaves with one click. There's no clock, and no automatic passing.
- The cards are always the same, whatever deck you have. It pays no coins or stamps, and nobody can watch it.

**Advanced lessons**: six situations from the end of a match, at the advanced table. Each is won within one or two turns by one good idea, and lost by the obvious move.
1. **Don't fight what you can move:** send a guard home with a Trick, and take the empty moon with a small monster.
2. **Small hit first:** a Shield blocks one hit, however large. Spend a small one on it, then the big one.
3. **One monster, two moons:** Ready your strongest and let it clear both moons, while a small one holds the first.
4. **Step back to win:** holding one moon never brings the last point, so when their moon is too strong, give yours away and take it back.
5. **Answer on their turn:** keep energy for a Trick on their turn. The newest one on the chain happens first.
6. **Hold both to win:** holding both moons at the start of your turn breaks the 7-point cap and wins right away, even from 6 points — protect both so neither can be broken.
- The bot leads you as in the tutorial, and every legal move is allowed. It also says when a try can't be won any more. Then the same situation is set up again.
- Winning shows what to remember, and the next lesson. Your profile keeps how far you got; after the sixth it starts over. No coins or stamps, no clock, no spectators.
- The lessons are in `src/shared/tactics.ts`, the room is `TacticsRoom`. `test/tactics.test.ts` wins each by doing what the bot says, and checks with random moves that the bot is right about whether it can still be won.

![The two teaching tables, the second lesson, the end of the first, and waiting for a player](Documentation/ArtDirection/images/advanced-lessons.webp)

**Clash:** Both sides deal their total Power at once, filling enemy monsters in arrival order. Damage equal to Power destroys a monster. Survivors heal at end of turn. Power is both attack and health, so the weaker side is always wiped out and equal sides both are. A Shield, Armor or Daze can change that: a Shield or Armor takes damage in a monster's place, and a dazed monster deals none. If both sides are left standing, the attackers go back to their dock.

**Capture:** Be alone on a moon at end of turn that you didn't hold when the turn began: 1 point. You hold it while a monster stays there.

**Last point:** Holding a single moon can't take you past 7. The eighth must come from a capture (even if you step off a moon and retake it on a later turn) or from holding **both** moons at the start of your turn — a double hold can score past 7 up to the goal (so holding both moons wins from 7 or from 6). After round 15 the leader wins. A tie goes to more total Power on the moons, then to the next capture. (The Power tiebreak was added because 7-7 with a moon each is safe for both to sit on forever: about 30% of bot matches never ended.)

**The Dark Moon:** One card, Dr. Mofu, raises a third moon between the other two, out of a hole in the table, and lands on it at once: tired, without a showdown.
- It gives points for captures and holds like the others. Past 7 it takes any **two** moons now.
- **He can win alone:** each time his player's turn starts while they hold it and a Dr. Mofu of theirs stands on it, he's a turn closer. With the second they win, whatever the score. Both players read how long he still needs under the score.
- So the enemy has two turns to beat him, send him back to the dock, into the hand or to another moon, or win first. The count starts over when someone else holds the moon.
- It falls as soon as no Dr. Mofu is on it, after the showdown if there is one, and whoever is left there goes back to their dock. Another Dr. Mofu can raise it again.
- While it's up, the next Dr. Mofu, of either player, comes to the dock like any monster. He can move there: who drives the other's away keeps the moon up, and counts from 0.
- Cards about "the other moon" mean all the others. Orbit Swap only swaps the outer two, and Torii Gate leads from the dark one to the emptier of them.

**What the enemy did**: every card of theirs that does something appears large beside the table for 3.5 seconds, and what it does sets out from there, so nothing happens without its cause on screen. On upright phones they're below the table, in the empty space over the chat.
- That's each card they play, a Showdown Trick as it resolves (until then it's on the chain), and a monster whose effect goes off, with its trigger as the caption, like "On Attack". Keywords alone, like Grow, only show their name over the monster.
- Up to 3 stack, the latest in front. In a showdown they never cover the moon being fought for. Spectators see both players' cards.
- The chat stays visible if there's room below the cards, and hides behind them if not. While you write, they move beside it.

**Effects have one look each**, whoever does them: a shape in its own color flies from who does it, a card, a monster or a Gear, to whoever it's about, and lands there with an impact that the monster reacts to. So everyone learns them once, and never needs a line or a word. New kinds of effects get a look of their own too.

| Effect | What flies | What happens there | How they take it |
|---|---|---|---|
| Damage | red spike | a burst of light, and the number | knocked back |
| Destroyed | large red spike | two crossed cuts | bursts |
| Blocked by a Shield or Armor | red spike | a shield stands in its way | braces |
| Weaken | violet arrow down | arrows sink onto them | sags |
| More Power: Boost, Surge | green arrow up | arrows rise behind them | jumps |
| Shield, Armor, saved | light blue plate | plates close around them | braces |
| Pin, or has to rest | blue chain link | chains are drawn tight | jerks down |
| Daze | yellow spiral | stars circle their head | reels |
| Bounty | golden badge | it's pinned on them | jerks |
| Healed | pink heart | hearts rise | jumps |
| Ready | amber star | a ribbon of light | spins in a jump |
| Moved, or changes sides | pale ribbon | a whirl | jumps, and only then goes there |
| New monster | bubble | it bursts, and there they are | |
| Cards | a card to the deck | the cards come off it | |
| Energy | amber crystal to the energy | crystals grow | |
| Look at cards | crystal ball to the deck | the top cards rise and sink back | |

- **Cause before consequence:** numbers, damage and falling wait until the effect arrives. What sets off something else comes first, and who does something as they die does it as they burst. All of it takes 3 seconds at most, and when the next thing happens, what's still on its way arrives at once.
- What a monster does to itself, like Grow, doesn't fly, it only happens there. Tricks and Gear also have the effect of their card, as it arrives. Deathskull, Deny, Thunder Bolt and Horizon's Edge have a choreography of their own instead.
- With reduced motion nothing flies or jumps: who does it and whom it's about light up, with the same shape.

**Before you play**, and only on your own screen: pointing at a card you can play shows where it can go, or whom it touches if it picks them by itself. So does an open Action. While you carry or aim something, everyone it would touch has a ring, also by On Play and On Attack, with a small sign for what happens: a sword for damage, a cross for destroyed, arrows up and down for Power, a shield, a pin, a spiral for Daze, a star for a Bounty, a plus for healed, a bent arrow for moved and a round one for Ready.
- One sign for each monster at most, and none where the forecast already has a number or the same cross. Who a Gamble would hit isn't told.
- **The enemy learns nothing from it.** What you point at, pick up or aim at never leaves your screen, so nobody can tell that you have something to play. Keep it that way for everything new: no help may tell more than the table and the rules do. Only the moves themselves do.
- **In a showdown** everyone the waiting Tricks will touch has a ring, for both players, since those are on the table already. What happens next is the brightest.

**Power and damage on the table**: the number over a monster is always its Power, which is what it deals in a clash and what the moon's label adds up. Damage doesn't lower it. Only who is damaged has a small bar below the number, with a piece for each Power, and beside it in small how much is left, so nobody has to count. What's left is pale yellow, the lost pieces are red. A small arrow beside the number says that it's more or less than on the card. **None of it needs colors:** lost pieces are only a thin line, and the arrow points up or down, so it also works for the colorblind. Keep it that way: a color never says something alone. Pointing at it says it in words. Everyone else has one number only, which keeps the table calm.

**Forecasts**: while you carry a monster, a line under each moon it can reach says who would hold it. In a showdown the panel says who holds the moon if nobody does anything more. A red cross marks each monster that would fall, and aiming a Trick shows the change in Power beside those it touches. End turn shows the points it would score. Only what's on the table and your own hand counts, so a hidden Trick can still change things. Spectators see the showdown forecast; lessons have none. What it works out is `src/shared/forecast.ts`.

**Table talk**: the speech bubble at the top, or the keys 1 to 6, say "Good luck", "Nice move", "Wow", "Oops", "Thank you" or "Good game" under your name. Regulars answer in their own words. It works in The Long Night for two and not in lessons, spectators only see it, and you can hide what others say.

**After a match**: beside the verdict are the score over the rounds, captures, showdowns won, monsters defeated, a comeback if there was one and each side's strongest monster. Coins count up over the stamp card. Rematch is the main button, and you can switch decks for the next match. If the tab is hidden when it becomes your move, its title says "Your move".

**Controls:** Drag cards and monsters with the mouse. Drag a card sideways in the hand to sort it. Click a monster of yours to use its Action. Hover to enlarge. On a touchscreen, hold a finger on a card or monster to read it, enlarged as far as fits next to the finger, never under it. Slide sideways to read the next card in the hand, up to pick it up, and then sideways to put it somewhere else in the hand; a monster is picked up by moving the finger. Letting go without that does nothing. Click End turn (Pass in a showdown) or press Space. Space also presses the main button in the café, where E sips a cappuccino and Q drops the cup. Enter opens the chat, everywhere. A rematch is only a click, so a late Space doesn't ask for one.

The Colyseus server owns shuffles, timers, moves and scores. Hands are sent only to their owner.

## The Long Night

Runs against bots, alone or for two, with the pull of a game like Slay the Spire: different every time, easy to begin, and hard to master. Its rules are in `src/shared/night.ts` (map, rewards, prices, coins, levels), `lanterns.ts`, `dares.ts`, `spirits.ts`, `foes.ts` (enemies), `charms.ts`, `engravings.ts`, `themes.ts` and `encounters.ts`.

**The idea:** the moons have gone dark, and you carry a lantern through the night. The points of a match are the damage: yours beat the enemy, and each point they score takes 1 **Light** from you, for the whole run. So it's played like any other match, and every moon you give up hurts until the end.

**The airlock**, on a landing right of the café's floor, opposite the lift, is where it begins. Its tabs are **Alone** (a run of your own, or "Go on" and "Give up" for one that waits, beside the daily run with its board), **For two** (look for a partner or join one), **Watch** and **Book**.
- **You start** with 25 Light and 10 cards of 1 of the four planets and the café, others in every run (`firstCards()`). The core can always be played: two each of two common monsters for 2 energy, and two of the café's large plain monsters. The rest makes each run its own: two uncommon or rare monsters, a surprise of any rarity, and a star, which is a rare monster or, once in four runs, a super rare one. The first screen names the two best of them, and "Your deck" shows all. Two who start on the same planet get different ones. One card of your own of that planet or the café comes along, in its condition, and stays yours whatever happens. Whoever has none borrows one. Then you pick 1 of 3 charms.
- **Lanterns** (`lanterns.ts`) are six ways to begin, picked at the airlock. Each has a rule for the whole night, and cards or a price that go with it. They ask for other plans and aren't stronger: the bot wins about as often with each. What opens one counts in any run, also in one that's lost later.

  | Lantern | Its rule | Opens when you |
  |---|---|---|
  | Café Lantern | The night as it is | have it from the start |
  | Tinker's Lantern | The first Gear you play each turn costs 1 energy less, but at least 1. 2 Gears and 3 Light more | have it from the start |
  | Moth Lantern | What your monsters do On Death happens twice. 2 of them more, 4 Light less | beat the first boss of a run |
  | Paper Lantern | The second time you move each turn, that monster gets Surge 2. 2 cards more that are good at moving, 7 Light less | keep 3 dares in one run |
  | Magpie Lantern | 60 more stardust, and at each stop the first swap of cards or goods is free. Campfires give 2 Light less | have 200 stardust at once |
  | Hollow Lantern | Draw 1 more card at the start of a fight, 8 Light more. The café's 2 large monsters stay at home | win a run |

  Below each stands the highest level won with it, its **dawn**. There are no coins for that, only titles for 2, 4 and 6 lanterns. Two who travel together bring one each, and both work for both.
- **The map:** three stops, two random planets and then the Far Moon, each with 6 steps and a boss. Paths split and join, on two of three steps there's more than one way, and every path ends at the boss, who can be seen from the start. About 11 fights and 40 minutes for a whole run.

| Place | What happens |
|---|---|
| Fight | First to 3 points at the very first place, then 4, 6 and 9 at the three stops. Then pick 1 of 3 cards, or none for 10 stardust |
| Strong enemy | 5, 7 and 9 points, and a rule of its own. Brings 1 of 2 charms too, and better cards |
| Boss | 7, 10 and 11 points and a rule that changes the match. Then 1 of 3 rares, and a spirit waits, and the new morning brings 6 Light back. The first boss also brings a second planet, and the second boss lets you add a third (or stay with two) |
| Trader | Sells 5 cards and 2 charms, and takes a card out of your deck, for stardust. That's what enemies leave behind, and it's only good for this run |
| Campfire | 8 Light back, or engrave a card |
| Encounter | One of 12 short stories with 2 or 3 choices. What each brings and costs is on its button |
| Treasure | A charm |

- **Dares:** before each fight but the very first and the last boss, the enemy's screen offers two ways to make it harder, one for stardust and one for a charm, a rare card, an engraving or a copy. Take one or none. "It begins with 2 more energy cards" or "Its monsters have +1 Power" always pay when the fight is won. "Give up 3 points at most" and "Win by round 6" only pay when they're kept, and cost 3 more Light if not (two who travel together get 5 points and 8 rounds). Of two, whoever's turn it is to pick charms decides.
- **Good play pays early:** a clean win, with 1 point given up at most, brings 15 stardust. So the easy fights at the first stop are where a strong deck begins.
- **Other cards or goods:** what a fight brings and what a trader has can be swapped for something else, for 15 stardust and 10 more each time. At the next stop it's 15 again.
- **Your deck** can have any number of copies of a card, and three or more planets, which allows what normal matches don't. Your energy deck automatically splits its 12 cards across every color whose Power your cards need.
- **Fights** begin with 2 planets on the table for each side. You go first, and there's no clock. From round 10 on the dark takes 1 Light at the start of your turn, then 2, then 3, so nobody can wait forever. There's no last round.
- **Engravings** (`engravings.ts`) make one card better for the rest of the run, on all its copies. Pick a card, then 1 of 3 for it: Polished if that's of use to it, and two others that change with the card and the place. Each card can have one. Those with a price in Light never take the last one, and their sign is pink.

  | Engraving | For | What it does |
  |---|---|---|
  | Polished | all | A monster has +1 Power. A Trick or Gear costs 1 energy less (at least 1) and 1 Power less (down to none) |
  | Keen | monsters | On Attack: Surge 2 |
  | Sturdy | monsters | On Play: Armor 2 |
  | Loyal | monsters | The first time each fight one of them is destroyed, it returns to your hand |
  | Hungry | monsters | +3 Power, but 1 Light each time you play it |
  | Bright | all | On Play: Draw 1 card |
  | Echoing | Tricks | The first one you play each fight happens twice |
  | Borrowed | Tricks and Gear for 3 energy or more | Costs 2 energy less, but 1 Light each time you play it |
- **Themes** (`themes.ts`) are what a deck can be built around: Gear, Weaken, fallen monsters, Tricks, Boosts and moves. From the second fight on, the first of the cards a fight brings fits the theme that deck and charms have most of, once there's enough of it, and the screen says so. The others stay a surprise.
- **Charms** last the whole run: 45 of them, 2 or more for each theme, built on words players know from cards, like "On Trick: Deal 1 damage to the weakest enemy". The rules of enemies are charms on their side. In a fight both stand below the score, and jump when they do something.
- **Moon spirits** (`spirits.ts`) wait after the first and the second boss: the Koi of the Tide, Grandmother of the Wood or the Worm Around the Moon, never the same one twice in a run. Each offers three things to take one of: a strong charm without a price, so nobody is forced into a bargain, and two of its own **blessings**. Those are stronger, change how the rest of the night is played, and have a price that's written on them.

  | Spirit | Blessing | You get | The price |
  |---|---|---|---|
  | Koi | Hunger of the Tide | Your monsters have +2 Power | The dark comes 3 rounds earlier |
  | Koi | Second Moonrise | Draw 2 more cards each turn | Campfires give 4 Light less |
  | Koi | String of Pearls | 200 stardust now, and traders take half | Enemies begin with 1 more card |
  | Grandmother | Small Pack | Take up to 4 cards out now, and draw 2 more as a fight starts | Pick from 1 card less after each fight |
  | Grandmother | The Long Bargain | Engrave 3 cards now | Enemies leave half as much stardust |
  | Grandmother | A Guest for the Night | A Croissant Ram waits in your dock as a fight starts | Enemies begin with 2 more cards |
  | Worm | Glass Lantern | 3 more energy each turn | Your lantern holds 10 Light less |
  | Worm | Sworn Moon | 2 points as a fight starts | Each fight you win takes 1 Light |
  | Worm | Quiet Path | Treasures instead of strong enemies at the next stop | The boss there has a second rule |
  | Worm | Open Palm | Your cards cost 1 energy less, but at least 1 | Begin each fight with 1 card less |
- **Bosses** are Enkai, Tsurumi, Midori and Gasha on their planets, and Deathskull or Barista Bot "after hours" on the Far Moon.
- **The Night book** (`nightBook.ts`), the airlock's fourth tab, has a sign for every charm, engraving, spirit, blessing, enemy, encounter and lantern there is. When a run ends, all it has shown is written down there, also when it's lost or given up, and the end of the run says how much of it was new. What nobody has shown you is a dark shape. Enemies also say how often you beat them. It brings no coins, only titles for a quarter, half and all of it.
- **It's saved after every step.** Leaving is fine at any time: the run waits at the airlock. A fight that was left begins again, with the same shuffle. It can only be open in one window.
- **Watching:** "Watch" at the airlock lists everyone who's out there, with their stop, their Light and who they fight. Spectators see the map, what there is to pick from and the fights, never a hand, until the player leaves.
- **It ends** when the last boss falls or your Light is gone, with what you beat and what it brought.
- **Coins and boosters**, paid after each fight: 15, 20 and 30 coins for fights by stop, 25, 35 and 50 for strong enemies, 40, 60 and 90 for the bosses, and 60 more for the first boss of the day. Every boss beaten also brings a free booster at the cashier (in both normal and daily runs). A won run is about 430 coins and 3 free boosters. Lost fights pay nothing, there are no stamps, and levels don't pay more.
- **Levels:** winning a run opens the next of 10 levels, and brings an extra free booster the first time on each. Every level adds a rule to those before it, like stronger bosses or colder campfires (`LEVEL_RULES`).
- **The daily run** is the same for everyone until midnight UTC: map, cards and shuffles, with a planet and a lantern of its day and without a card of your own. Only the first try counts. The board shows the 10 best and your place. Points: 20 for a fight, 40 for a strong enemy, 100 for a boss, and for making it to the morning 200 and 5 for each Light left. Beginning a fight again costs 15.
- **For two:** open "For two" at the airlock to look for a partner (a note floats over the airlock while you do anything else in the café) or join someone who is looking, on their level. You share the table, Light, charms and engravings; each has their own deck, hand, energy, stardust, card rewards and full coins. Turns alternate: you, the enemy, your partner, the enemy. Both draw and flip energy on each team turn, and either can move any of the team's monsters. In showdowns both share focus and priority: either can play Showdown Tricks or use Showdown Actions with their own hand and energy, and both pass to hand focus or priority over. The game passes for one who can't do anything, so only who has a choice is waited for. Enemies take more points (+1 in the very first fight, then +3 at the first two stops and +4 at the last, and +3 for bosses). Between fights a bar says what each of you does, like "Mochi is at the trader", with a light on for whoever it waits for. What one of you picks for both (charms, dares, encounters, spirits) opens for the other one to look at, with a flag on what's picked right now. "See the map" puts it away. What your partner does for themselves is named below the map, with "Watch" to look on. Both pick the next place on the map; if you disagree for 15 seconds, whoever opened the run decides. If one leaves, the other can keep playing alone right away; if neither plays on alone (or the server restarts), the same two players can continue the run together from "For two" at the airlock, or either can choose to go on alone or give up. No daily run for two.
- **Balance:** the bot wins 21% of runs on level 0 (37% for two) and about 1% on level 10, with every lantern within 5 points or so (`npx tsx scripts/balance.ts 2400 night 0 [two]`). People should do better.

## Cards

In the 1st century each planet has 7 cards: monsters of four sizes, called 1, 2, 4 and 6 in their ids (base Power 2, 3, 5, 8), two Tricks and one Gear. Sizes 2 and 6 have the planet's keyword. Gear gives +2 Power and that keyword. Sizes 1 and 4 each have a triggered effect (below). Names and texts are in `src/shared/cards.ts`.

**Every monster does something**: each has a keyword or an effect that fits its color, and new ones must too. The smallest have a small one:

| Monster | Text | Fits because |
|---|---|---|
| Cinder Chick, red | On Play: 1 damage to the strongest enemy | damage opens the way, also for Last Bite |
| Boba Wisp, blue | On Trick: Ready this monster | Tricks, and being where it matters |
| Thornling, green | On Death: Boost 1 for your weakest | many that make each other bigger |
| Shadeling, violet | On Death: Pin the strongest enemy in their dock | losses that pay, and pinning |

Mosshara has an eighth card, **Space Unicorn**: a monster for 3 energy with 3 Power that draws a card whenever it moves.

Vitrix has an eighth card too, **Dying Starlight**: an expensive rare Trick that destroys all monsters on both moons, your own too. A star falls in on itself over the table and bursts, and the wave strikes both moons. The docks are safe, "On Death" still fires, and it can't be played in a showdown. Keep a ready monster in the dock and you can take an empty moon in the same turn.

| Planet | Inspired by | Keyword | Common Trick | Rare Trick |
|---|---|---|---|---|
| Cindra, red | 55 Cancri e | Ambush | 3 damage to an enemy monster | 2 damage to all enemies on a moon |
| Vitrix, blue | HD 189733 b | Drift | Send an enemy to its dock | Ready two monsters: the one you pick and your strongest other one that can't move |
| Mosshara, green | K2-18 b | Grow 3 | Boost 2 | Flip 2 extra energy cards, with their energy right away |
| Nocthra, violet | TrES-2 b | Shell 2 | Pin an enemy, draw 1 card | Your monsters on a moon get +2 Power each until your next turn |

**Power costs**: a card can cost Power of its planet's color besides energy. The code calls it `recycle`, so it isn't mixed up with the Power of monsters; players read "2 Cindra Power".
- **Planets on the table:** three columns, sorted by color. One that can still pay energy floats and glows; a spent one lies dark, and a recycled one bursts and leaves its place empty. Both players see both sides, and dots at the edge of the screen repeat them. What flips next is a secret, even to its owner. Rarer energy cards have rings, a moon or gold hoops around their planet.
- **Paying:** energy and Power are paid apart, as in Riftbound. First the energy, then each Power recycles one planet of its color, dark or glowing. Recycling takes no energy away: what the planet gave this turn stays.
- **Recycled energy cards** go to the bottom of the energy deck and flip again once the others have. Until then their owner has less energy each turn, so Power is the lasting price and energy the one that comes back.
- **Gained energy** (Grill Boar, Eclipse Pact and others) lights up dark planets. Energy beyond the planets face up shows as sparks next to the pile.
- **The energy deck** always has 12 cards of the deck's one or two colors, at least 1 of each. You choose how many of each color in the Energy tab of the deck browser: + swaps a card in for a plainer one of its color, or for one of the other color. By default it follows the Power your cards cost, at least 4 of each. It's made to fit whenever the deck changes (`fitEnergy`), so it can always be played.
- **Energy cards to collect:** each planet has a common, an uncommon, a rare and a super rare one (Ember, Flare, Corona and Heart of Cindra; Drizzle, Squall, Aurora, Heart of Vitrix; Sprout, Blossom, Canopy, Heart of Mosshara; Dusk, Midnight, Eclipse, Heart of Nocthra). As in Riftbound all of a color play the same; rarity is about looks. The café lends everyone the commons. Any number of copies fits.
- **In planet boosters** an energy card can take any place of its rarity, half as likely as another card there, and at most 1 per booster. Energy boosters have nothing else.
- **What cards cost** is energy, and for about 3 of 5 cards of a planet Power as well: 2 of 5 commons, 3 of 5 uncommons and nearly all rares and super rares. **Every color has the same share**, spread over monsters, Tricks and Gear and over small and large cards, so none feels harder to pay for. New sets keep to it: a test in `test/rules.test.ts` counts. A Power cost is for a strong effect, not for a color. **A monster costs as much energy as it has Power.** Only a few cost 1 or 2 energy more, because they keep paying off or bring company, and five cost less. A test in `test/rules.test.ts` has the list. Tricks and Gear are priced by simulation (`scripts/balance.ts <games> cards`).
- **No card is simply worse than another.** When two cards of a color (or one that fits every deck) do the same, the dearer or weaker one has to have something the other hasn't: another target, a condition that pays, an Action, a second use. Nor are two cards the same under two names. It counts across rarities too: a super rare may be stronger, but never a common made pointless. `test/fairness.test.ts` finds cards with the same words, abilities or numbers; the rest takes reading, so compare a new card with those of its cost and its kind. Thornling and Shadeling are the exception, as other cards put them on the table.
- **Violet is worth playing:** its cards are clear advantages. Only five ask for one of your own monsters (Dark Roast, Eclipse Pact, Final Bow, Count Vole, Eclipse Censer), and each pays more than it takes. None weakens your own monsters. Keep it so with new ones: a drawback is rare, and only for something really strong.
- Costs of two colors work in the rules, but no card has one: it would only fit one of the six pairs of planets.

**Actions**: a monster or Gear can have an Action, used again and again for a price of its own, apart from what the card cost.
- **Using one:** click or tap your monster (or its spark). A panel beside it shows its Action and that of its Gear, each with its price, and says why when it can't be used. Then pick a target if it needs one. A spark by a monster's Power means it has an Action, and is lit while that can be used. On the card the price is in a lamp-colored label.
- **Price:** energy, Power of its color (which recycles planets, as always), **Exhaust** (it can't move any more this turn, so it has to be able to) and **Sacrifice** (itself or another of yours is destroyed first), or several of them. It's paid at once and in full, also if the Action then does nothing.
- **What they cost:** little enough to be used in most turns. With Exhaust a small effect is free and a large one 1 energy, as staying home is a price already. Without it a small one is 1 energy and a large one 2, never more. Only the strongest ask for Power, at most 2 in each color. One that Readies always costs something, or it could go on forever. `npx tsx scripts/actions.ts` measures how often they can be used and are.
- **When:** on your own turn, from the turn it's played, in the dock or on a moon. Exhaust needs a monster that could still move, so not one that just arrived. Once per turn unless the card says more; it counts again from each turn's start, the enemy's too.
- **In a showdown** only Showdown Actions work, for both players. They wait on the chain like a Trick and can be answered. If who used it or its target is gone by then, nothing happens.
- An Action isn't a Trick: On Trick doesn't fire and Null Signal can't stop it. Paying Power for one does fire On Recycle on your other monsters. Using one doesn't exhaust anybody unless its price says so.
- In code: `action` on a card in `cards.ts`, its effect in `ACTIONS` and what else it needs in `ACTION_NEEDS` in `rules.ts`. `usesOf()` lists every way to use one, for the client, the bot and automatic passes.

**The 9th century, Echoes of Eternity,** is 64 cards: six peoples from six worlds, and the Vaults under them that are waking up. 15 per planet (6 commons, 4 uncommons, 3 rares, 2 super rares; 11 or 12 of them monsters), 3 for everyone, and the Moon-Worm as a third super rare for Vitrix. Why each card is what it is: `Documentation/Expansions/EchoesOfEternity/CARDS.md`. Who the peoples are: `WORLD.md` there.

*Cindra*

| Card | Type | Energy | Power cost | Power | Text or Action |
|---|---|---|---|---|---|
| Dominion Legionnaire, common | Monster | 2 |  | 2 | Resonance 2. |
| Solar Standard Bearer, common | Monster | 3 |  | 3 | On Attack: Give your other monsters there Surge 2 each. |
| Obsidian Infantry, common | Monster | 3 | 1 | 3 | Quickdraw 1. On Death: Deal 1 damage to the strongest enemy on its moon. |
| Molten Excavator, common | Monster | 4 |  | 4 | Action, Exhaust: Deal 1 damage to all enemies on moons. |
| Crystal Storm, common | Showdown Trick | 2 | 1 |  | Deal 1 damage to all enemies on 1 moon. Deal 2 instead if you have a monster on the other moon. |
| Imperial Decree, common | Trick | 1 |  |  | Ready 1 of your monsters and give it Surge 2. |
| Stormglass Huntress, uncommon | Monster | 3 | 1 | 3 | On Move: When it moves onto a moon, deal 2 damage to the strongest enemy on the other moon. |
| Furnaceborn Executioner, uncommon | Monster | 5 | 1 | 5 | On Attack: Deal 2 damage to the weakest enemy there. If it has no Power left, give this monster Surge 2. |
| Solar Lance Interceptor, uncommon | Monster | 3 | 2 | 3 | Ambush, Resonance 2. |
| Resonance Blade, uncommon | Gear | 2 |  | +1 | Equip 1. While Worn: Gives +1 Power and Resonance 3. |
| Seraphon, rare | Monster | 4 | 1 | 4 | Quickdraw 2. On Kill: Give this monster Boost 1 and Armor 1. |
| General Mordek, rare | Monster | 5 | 2 | 5 | Showdown Action, 2 energy: Deal 2 damage to 1 enemy, then 1 more if it has Gear. |
| The Sunless Coronation, rare | Showdown Trick | 3 | 2 |  | Give 1 of your monsters Quickdraw 2 this turn. Give it Surge 1 for each of your other monsters. |
| Aurelia, super rare | Monster | 5 | 2 | 5 | Resonance 2. On Play: On each moon, give your strongest monster Surge 2 and deal 2 damage to the strongest enemy. |
| The Cathedral of Falling Stars, super rare | Monster | 7 | 2 | 7 | On Attack: Deal 1 damage to all enemies there, then 3 to the strongest survivor. |

*Vitrix*

| Card | Type | Energy | Power cost | Power | Text or Action |
|---|---|---|---|---|---|
| Palace Attendant, common | Monster | 2 |  | 2 | On Play: Look at your top 2 cards. Keep 1, the other goes to the bottom. |
| Silent Meditation, common | Trick | 1 | 1 |  | Draw 1 card, and 1 more for each moon where you have a monster. |
| Thalassian Navigator, common | Monster | 3 |  | 3 | Warp, Resonance 1. |
| Lantern Drifter, common | Monster | 2 |  | 2 | Drift. On Move: When it moves back to your dock, draw 1 card. |
| Tactical Withdrawal, common | Showdown Trick | 1 | 1 |  | Send 1 of your monsters on a moon back to your dock. Heal it and draw 1 card. |
| Resonance Compass, common | Gear | 1 |  | +1 | Equip 1. While Worn: Gives +1 Power and Warp. |
| Gravity Weaver, uncommon | Monster | 4 | 1 | 4 | Action, Exhaust: Move 1 of your other monsters to the opposite moon. |
| Ambassador of the Deep, uncommon | Monster | 3 | 1 | 3 | On Reaction: Send the weakest enemy in that showdown to its dock. |
| Glasswing Skimmer, uncommon | Monster | 4 |  | 4 | Drift, Resonance 2. |
| Celestial Archive Vessel, uncommon | Monster | 5 | 1 | 5 | On Recycle: If this monster is on a moon, draw 1 card. |
| Prince Vaelor, rare | Monster | 4 | 1 | 4 | Warp. On Trick: Ready this monster and give it Surge 1. |
| Leviathan-Class Worldship, rare | Monster | 6 | 1 | 6 | On Move: When it moves onto a moon, bring your strongest unpinned monster from your dock if there's room. |
| Crown of Ancestral Echoes, rare | Gear | 3 | 1 | +2 | Equip 2. On Reaction: Draw 1 card and give the wearer Surge 2. |
| Caelion, super rare | Monster | 5 | 2 | 5 | Action, 1 energy, Exhaust: Your next Trick this turn happens twice. |
| Nymara, super rare | Monster | 6 | 2 | 6 | Resonance 3. On Attack: Send the weakest enemy there to its dock if it has 4 Power or less. |
| Moon-Worm, super rare | Monster | 8 | 2 | 7 | On Showdown: Move this monster to that moon if there's room. |

*Mosshara*

| Card | Type | Energy | Power cost | Power | Text or Action |
|---|---|---|---|---|---|
| Kharuun Pathfinder, common | Monster | 2 | 1 | 2 | On Capture: Flip 1 extra energy card if you have a monster on the other moon. |
| Nomadic Beastkeeper, common | Monster | 3 | 1 | 3 | End of Turn: On a moon, give your weakest other monster there Armor 1. |
| Glasshorn Grazer, common | Monster | 2 |  | 2 | Grow 2, Legacy 2. |
| Reef Guardian, common | Monster | 4 |  | 4 | Formation 2, Legacy 2. |
| Frontier Transport, common | Monster | 3 |  | 3 | Resonance 1. On Capture: Give your weakest monster on the other moon Boost 1. |
| Mineral Carapace, common | Gear | 1 | 1 | +1 | Equip 1. While Worn: Gives +1 Power and Legacy 2. |
| Imperial Sunwarden, uncommon | Monster | 4 |  | 4 | Shield, Legacy 2. |
| Crystalback Shepherd, uncommon | Monster | 3 | 1 | 3 | Action, Exhaust: Give 1 of your other monsters Boost 1 and Armor 1. |
| Planetary Harvest, uncommon | Trick | 2 | 1 |  | Draw 1 card. Flip 1 extra energy card per moon you occupy. Gain its energy now. |
| Mantle of Shifting Gravity, uncommon | Gear | 2 | 1 | +1 | Resonance 2. Equip 1. On Capture: Give the wearer Armor 2. |
| Maeryn, rare | Monster | 4 | 1 | 4 | Legacy 3. On Move: When it moves onto a moon, give your weakest other monster there Boost 1. |
| Vorkath Siege Monastery, rare | Monster | 6 | 1 | 6 | Grow 3. On Play: Give this monster Armor 1 for each of your Gears. |
| Heart of the First Mountain, rare | Gear | 3 | 1 |  | Start of Turn: On each moon, give your weakest monster Boost 1. |
| Rhakar, super rare | Monster | 6 | 2 | 6 | Formation 2. On Play: Put a Glasshorn Grazer in your dock if there's room. |
| Kharuun's Living Horizon, super rare | Monster | 7 | 2 | 7 | Legacy 4. Start of Turn: On a moon, give each of your monsters there Boost 1 and Armor 1. |

*Nocthra*

| Card | Type | Energy | Power cost | Power | Text or Action |
|---|---|---|---|---|---|
| Hive of Singing Stones, common | Monster | 2 |  | 2 | Stealth, Legacy 1. |
| Foundry Initiate, common | Monster | 3 | 1 | 3 | On Loss: Give all your monsters Armor 1. |
| Memory Acolyte, common | Monster | 2 | 1 | 2 | On Death: Give the strongest enemy Weaken 1. Draw 1 card. |
| Architect Drone, common | Monster | 3 |  | 3 | Shell 1, Legacy 2. |
| Orbital Courier, common | Monster | 4 |  | 4 | On Capture: Draw 1 card if you've lost a monster you can bring back. |
| Echo of the Fallen, common | Showdown Trick | 1 | 1 |  | Give 1 of your monsters Surge 1 for each Power printed on your last lost monster, up to 5. |
| Keeper of the Ninth Bloodline, uncommon | Monster | 3 |  | 3 | On Loss: Give your weakest monster on a moon Boost 1. |
| Vault Sentinel, uncommon | Monster | 4 | 1 | 4 | Shell 2. On Death: Pin the strongest enemy on its moon. |
| Forge-Class Troop Carrier, uncommon | Monster | 5 |  | 5 | On Play: Return your last lost monster to your hand if it costs 3 energy or less. |
| The Broken Treaty, uncommon | Showdown Trick | 2 | 1 |  | Give 1 enemy on a moon Weaken 2. If it's alone there on its side, Pin it. |
| Elyssara, rare | Monster | 4 | 1 | 4 | Legacy 3. Action, 1 energy, Exhaust: Return your last lost monster to your hand. |
| The Hollow Pilgrim, rare | Monster | 5 | 1 | 5 | Stealth. On Attack: Give the strongest enemy there Weaken 2 if you have a monster to bring back. |
| Awakening of the Vault, rare | Trick | 4 | 2 |  | Give all enemies on moons Weaken 1. Give them Weaken 2 instead if you have a monster to bring back. |
| Veyra, super rare | Monster | 5 | 2 | 5 | Legacy 2. On Loss: Give the strongest enemy Weaken 1. Give this monster Boost 1. |
| The Eighth Architect, super rare | Monster | 7 | 2 | 7 | On Play: On each moon, give the strongest enemy Weaken 2 and Pin it. |

*Café*

| Card | Type | Energy | Power cost | Power | Text or Action |
|---|---|---|---|---|---|
| The Interstellar Caravan, rare | Monster | 4 |  | 4 | Action, Exhaust: Gain 2 energy if this monster is on a moon. |
| The Last Cartographer, rare | Monster | 5 |  | 5 | On Play: Look at your top 3 cards. Keep 1, the others go to the bottom. |
| Aeternum, super rare | Monster | 8 |  | 8 | On Attack: Each side sends all but its strongest monster here back to its dock. |

- **Resonance X** (red and blue): +X Power on a moon while you have a monster on the other moon. It's gone the moment that one falls, also in the middle of a clash.
- **Legacy X** (green and violet): when it's destroyed, it gives +X Power for good to your weakest survivor on the same moon or in the same dock. Who falls at the same moment gets nothing.
- **What it's about:** standing on both moons, and what you leave there. Cindra shoots at the moon it isn't on, Vitrix moves between them, Mosshara leaves something to whoever remains, and Nocthra uses what it lost.
- **Six peoples, not colors:** the ivory and gold of the Solaryn Dominion, the crystal and cloth of the Vaelari Clans, the black plates and embers of the Obsidian Covenant, the floating things of the Aetherion Order, the fins of the Thalassian Houses and the turning stone of the Silent Architects. Each has cards of several colors.
- **Moon-Worm** (super rare monster, 8 energy and 2 Power, Vitrix) comes to every fight. As a showdown begins on a moon, on either player's turn, it moves there, from the dock or the other moon, also while it rests. It has to: a moon it held alone is given up. Pinned, or with 4 of yours there already, it stays where it is.
  - It comes as the showdown begins: before On Attack and before anyone can answer. So it can be hit by what the attacker brings along. It doesn't count as moving: no On Move or On Attack of its own, and it keeps the move it has.
  - Both players' worms come. Who joins the attack later doesn't call it again.
  - With two copies a bot won 9.0 points less often than with two Kettle Hounds (9,720 games), next to 10.2 for Tempest Leviathan, which also costs 8. The other large super rares are between 1 and 13.
  - It looks like the moons it eats: plates of gray rock with small craters, ice that glows between them, a round mouth full of teeth and a crescent on its brow. When it's played, something digs its way under the table, and a moon rises, cracks and bursts.
- **Its ten super rares** come to the table like those of Neon Outlaws: two suns and a street of banners for Aurelia, an eclipse for the Cathedral, a circle of slabs that closes for the Eighth Architect.
- **Balance** and what bots can't tell about it: `Documentation/Expansions/EchoesOfEternity/QA.md`.

![The 9th century, Echoes of Eternity](Documentation/ArtDirection/images/century-9-cards.webp)

![Its ten super rares as they stand on the table](Documentation/ArtDirection/images/century-9-super.webp)

![Aurelia, the Cathedral of Falling Stars and Caelion come to the table](Documentation/ArtDirection/images/century-9-entrances.webp)

**The 8th century, Neon Outlaws,** is 63 cards: rebels, mercenaries and bounty hunters on the frontier between the planets. Its 34 people are the first humans among the cards. 15 per planet (6 commons, 4 uncommons, 3 rares, 2 super rares; 9 of them monsters) and 3 for everyone. Why each card is what it is: `Documentation/Expansions/NeonOutlaws/CARDS.md`.

*Cindra*

| Card | Type | Energy | Power cost | Power | Text or Action |
|---|---|---|---|---|---|
| Frontier Gunner, common | Monster | 3 |  | 3 | Quickdraw 1. |
| Dustborn Raider, common | Monster | 4 |  | 4 | On Attack: Deal 1 damage to all enemies there. |
| Chrome Mustang, common | Monster | 2 | 1 | 2 | Action, 1 energy, Exhaust: Ready 1 of your other monsters. |
| Quick Reload, common | Showdown Trick | 1 | 1 |  | Give 1 of your monsters Quickdraw 2 until the end of this turn. |
| Draw!, common | Showdown Trick | 2 | 1 |  | Deal 3 damage to the strongest enemy in this showdown. If it has more Power than your strongest there, deal 3 to yours too. |
| Standard Plasma Pistol, common | Gear | 1 | 1 | +1 | While Worn: Gives +1 Power and Quickdraw 1. |
| Ruby Riot, uncommon | Monster | 4 | 1 | 4 | On a Moon: Has +1 Power for each of your Gears, up to 3. |
| Amber Fang, uncommon | Monster | 3 |  | 3 | On Attack: Give this monster Surge 1 for each enemy there. |
| Ricochet, uncommon | Showdown Trick | 4 | 2 |  | Deal 3 damage to 1 enemy, then 2 to the strongest other one, then 1 to the next strongest. |
| Six-Shooter Mk. IV, uncommon | Gear | 3 | 1 | +1 | Showdown Action, 1 energy: Deal 1 damage to the strongest enemy there. Works 3 times each turn. |
| Cherry Dynamite, rare | Monster | 5 | 2 | 5 | Action, 1 energy, Exhaust: Deal 3 damage to 1 enemy on a moon and 1 to all other enemies there. |
| Dante Wildfire, rare | Monster | 6 | 2 | 6 | Warp. On Kill: Ready this monster. |
| The Peacemaker, rare | Gear | 3 | 2 | +2 | Quickdraw 2. On Kill: Draw 1 card. |
| Scarlett Vayne, super rare | Monster | 6 | 2 | 6 | Quickdraw 3. On Kill: Deal 3 damage to the strongest enemy on the other moon. |
| Jax Hellborn, super rare | Monster | 8 | 3 | 8 | On Attack: Use up to 4 of the energy you have left. Deal that much damage to all enemies there. |

*Vitrix*

| Card | Type | Energy | Power cost | Power | Text or Action |
|---|---|---|---|---|---|
| Saloon Bartender, common | Monster | 2 | 1 | 2 | Action, 1 energy: Give this monster Armor 1, then Gamble for a Monster. If you win, draw 1 card. |
| Colony Deputy, common | Monster | 2 |  | 2 | On Capture: Pin the strongest enemy in their dock. |
| Neon Courier, common | Monster | 3 | 1 | 3 | On Capture: Until your next turn, your next Showdown Trick costs 2 energy less, but at least 1. |
| Warning Shot, common | Showdown Trick | 2 |  |  | Send 1 enemy with 4 Power or less from its moon to its dock. Draw 1 card. |
| Emergency Escape, common | Showdown Trick | 1 |  |  | Send your monsters on 1 moon to your dock and Ready them. |
| Energy Cartridges, common | Gear | 2 |  | +1 | On Reaction: Give this monster Surge 2. |
| Leon Sterling, uncommon | Monster | 4 | 1 | 4 | Showdown Action, 1 energy: Move this monster from your dock into this showdown. |
| Marcus Hale, uncommon | Monster | 5 | 1 | 5 | On a Moon: The enemy's Tricks and Actions can only pick this monster there. |
| Duststorm Ambush, uncommon | Showdown Trick | 2 | 1 |  | Swap 1 of your monsters in this showdown with the strongest one in your dock. |
| Plasma Lasso, uncommon | Gear | 3 | 1 | +1 | Showdown Action, 1 energy: Pull 1 enemy from its dock into this showdown. |
| Cole Maverick, rare | Monster | 5 | 2 | 5 | Warp. On Move: Give this monster Shield, then Gamble on your top 1 or 2 cards. If all of them are Monsters, draw that many cards. |
| Victoria Steele, rare | Monster | 6 | 2 | 6 | On Reaction: Send the weakest enemy in that showdown to its dock. |
| Phantom Spurs, rare | Gear | 2 | 2 | +1 | Drift and Warp. On Move: Give this monster Armor 1. |
| Nyxara, super rare | Monster | 6 | 1 | 6 | Warp. Showdown Action, 1 energy: Move 1 of your other monsters from your dock to this monster's moon. |
| Seraphine Six, super rare | Monster | 8 | 2 | 8 | End of Turn: Use up to 6 of the energy you have left. For every 2, Pin the strongest enemy that isn't pinned yet. |

*Mosshara*

| Card | Type | Energy | Power cost | Power | Text or Action |
|---|---|---|---|---|---|
| Asteroid Prospector, common | Monster | 3 |  | 3 | On Capture: Flip 1 extra energy card. |
| Desert Huntress, common | Monster | 3 | 1 | 3 | On Play: Put Bounty 1 on the strongest enemy. |
| Frontier Raptor, common | Monster | 4 |  | 4 | On Attack: Give this monster Boost 1. |
| Covering Fire, common | Showdown Trick | 2 | 1 |  | Give your monsters on 1 moon Armor 1 and deal 1 damage to all enemies there. |
| Into the Sunset, common | Showdown Trick | 2 |  |  | Send 1 of your monsters from its moon to your dock and give it Boost 2. |
| Reinforced Holster, common | Gear | 1 | 1 | +1 | On Attack: Give this monster Armor 2. |
| Ivy Thorn, uncommon | Monster | 4 | 1 | 4 | Action, 1 energy: Give 1 of your other monsters that costs 3 energy or less Boost 2. |
| Kai Redwood, uncommon | Monster | 4 |  | 4 | Grow 2. On Bounty: Give this monster Boost 2. |
| Neon Stampede, uncommon | Showdown Trick | 4 | 2 |  | Give your monsters on 1 moon Surge 1 for each of them. |
| Outlaw's Duster, uncommon | Gear | 3 | 1 | +1 | Start of Turn: Give this monster Armor 3 if it has none. |
| Jade Wilder, rare | Monster | 5 | 2 | 5 | On Kill: Put a new copy of the last monster the enemy lost in your dock, if it costs 5 energy or less. |
| Hunter Knox, rare | Monster | 6 | 2 | 6 | On Play: Put Bounty 1 on all enemies. |
| High Noon, rare | Showdown Trick | 4 | 2 |  | Give 1 of your monsters Boosts until it has as much Power as the strongest enemy, and Surge 1. |
| Alexander Cross, super rare | Monster | 7 | 2 | 7 | On Bounty: Give all your monsters Boost 1. Action, 1 energy: Put Bounty 1 on 1 enemy on a moon. |
| Atlas Kane, super rare | Monster | 9 | 2 | 9 | On Capture: Give all your monsters there Boost 2 and Armor 2. |

*Nocthra*

| Card | Type | Energy | Power cost | Power | Text or Action |
|---|---|---|---|---|---|
| Railway Enforcer, common | Monster | 4 |  | 4 | On Loss: Give this monster Armor 2. |
| Backstreet Gambler, common | Monster | 2 |  | 2 | On Play: Give the strongest enemy Weaken 1, then Gamble for a Monster with 4 Power or more. If you win, give the strongest enemy Weaken 2. |
| Wanted Drifter, common | Monster | 3 |  | 4 | On Play: Put Bounty 1 on this monster. |
| Bounty Collected, common | Showdown Trick | 2 | 1 |  | Give 1 enemy Weaken 2. If that destroys it, draw 2 cards. |
| Saloon Brawl, common | Showdown Trick | 3 |  |  | Give the strongest enemy in this showdown Weaken 1 for each other monster there, up to 4. |
| Outlaw's Bandana, common | Gear | 1 |  | +1 | On Attack: Give the strongest enemy there Weaken 1. |
| Sierra Frost, uncommon | Monster | 4 | 1 | 4 | Action, 1 energy, Exhaust: Give 1 enemy on a moon Weaken 1, or Weaken 3 if it has a Bounty. |
| Silas Crow, uncommon | Monster | 3 | 1 | 3 | On Trick: Give the weakest enemy Weaken 1, then Gamble for a Trick. If you win, give the weakest enemy Weaken 2. |
| Wanted Dead or Alive, uncommon | Showdown Trick | 1 | 1 |  | Put Bounty 2 on 1 enemy and give it Weaken 1. |
| Lucky Star, uncommon | Gear | 2 | 1 |  | Start of Turn: Gain 1 energy, then Gamble: does your top card cost 3 energy or less, or 4 or more? If you're right, gain 1 more. |
| Vincent Noir, rare | Monster | 5 | 2 | 5 | On Bounty: Give the strongest enemy Weaken 2 and put Bounty 1 on it. Action, 2 energy: Put Bounty 1 on 1 enemy. |
| Raven Lux, rare | Monster | 5 | 2 | 5 | Stealth. On Attack: Destroy the weakest enemy there if it has 4 Power or less. |
| Dead Man's Hand, rare | Trick | 3 | 2 |  | Give the strongest enemy Weaken 2, then Gamble with your top 5 cards, face up. You can swap 1. Give Weaken 2 again for each that costs as much energy as another. |
| Lady Velvet, super rare | Monster | 6 | 2 | 6 | Action, 1 energy: Give the strongest enemy Weaken 1, then Gamble: is your top card a Monster, Trick or Gear? If you're right, put it in your hand, and if it's no Monster give Weaken 2. Works twice each turn. |
| Lucian Graves, super rare | Monster | 6 | 2 | 6 | On Death: Put this monster back in your dock with 2 Power less, as long as it has any left. |

*Café*

| Card | Type | Energy | Power cost | Power | Text or Action |
|---|---|---|---|---|---|
| Whiskey, rare | Monster | 4 |  | 4 | Action, 1 energy: Heal 1 of your other monsters and give it Surge 1 and Armor 1. |
| Black Market Express, rare | Monster | 6 |  | 6 | On Move: Look at your top 2 cards. Keep 1, the other goes to the bottom. |
| The Stranger, super rare | Monster | 9 |  | 9 | On Attack: Daze all others there but the strongest enemy. |

- **Quickdraw X** (red) is for clashes: right before one it's in, a monster deals X damage to the strongest enemy there. Both sides draw at the same moment, so who falls to it still draws, but deals no damage in the clash. It comes after both players passed, so nobody can answer it any more: its number stands beside the monster's Power for all to see, and the forecast counts it. Shield and Armor stop it, and a dazed monster doesn't draw.
- **Bounty X** (green and violet) is a price on a monster's head. When it's destroyed, however that happens, the other player draws X cards. Bounties add up, to 9, and are gone if the monster changes owner. **On Bounty** is each time you collect one.
- **Gamble** (violet and blue) is luck to plan with. Something is sure and happens first, then its player does one thing, and if they win there's more. Never more than one thing: a Gamble stays quick. Each of the seven plays its own way. Three pick 1 of their top 3 cards, face down: Saloon Bartender looks for a Monster, Backstreet Gambler for a strong one, Silas Crow for a Trick. Three call what comes before it's turned over: Lucky Star how much energy it costs, Lady Velvet which kind of card it is, Cole Maverick whether he bets on 1 or 2 Monsters. Dead Man's Hand is a poker hand of 5, face up, and 1 of them can be swapped.
  - Nobody sees a card that's face down, also not in the browser of whoever picks. Once it's over both see all that lay there, and it goes to the bottom of the deck. Bots go by the odds of what's left in the deck.
  - It waits for its player: nothing else can be done. Between two people they have 8 seconds while the clock of the turn stands still. Then the game makes the first call or turns a card over for them, and a poker hand stays as it is.
  - What it wins happens once the effect that set it off is done. In a showdown that's before the enemy may answer. Several Gambles play one after the other.
- **In the match** a Bounty is a golden star beside the monster's Power, and Quickdraw a red sight, both with their number. A Gamble shows its cards over the table, large for who plays it and smaller for the enemy and who watches, lit when they won.
- **Colors:** Cindra shoots first and burns what energy is left. Vitrix brings reinforcements into showdowns and moves others out of them. Mosshara hunts, and grows with every catch. Nocthra puts prices on heads and gambles.
- **The Dark Moon changes the whole place.** A hole into the void tears open in the middle of the table, arms of violet light wind down into it, and a black moon with glowing cracks comes up and stays over it. The edge of the hole burns in the color of who holds the moon, violet while nobody does. The neon goes down, the sky goes dark, and a storm turns around the table with lightning in its clouds. The table lies in the storm's eye, so nothing on it is covered, and monsters keep their light. A flash comes every 3 to 9 seconds, flickers twice at most, and never comes for people who want less motion. All of it goes again when the moon falls.
- **Super rares have an entrance**, and so have the rare monsters of the first seven centuries: when one is played, a scene of 1.5 to 3 seconds shows who it is: the Astro Golem puts itself together from stones in the air and drops, Chubei rings his bell and four Mofus of light come hopping, Scarlett Vayne shoots eight rounds out of the air, Lady Velvet deals herself a royal flush, The Stranger steps out of an eclipse, and Dr. Mofu is struck by lightning on top of his own moon. The monster is on the table from the start, so nobody waits for it and nothing is hidden: rules and clock run on. Several can play at once, and with reduced motion it only fades in. Deathskull in Space Wood has its swarm instead. They're in `src/client/entrances/`.
- **Decks:** cards of the set go with all others. Whoever rewards a Bounty or draws first does something without that, too. Four café regulars play some of them: Bruno, Vesper, Juniper and Sable.
- **Where they come from:** planet boosters and the cashier's single cards, at the same odds as before. Starter decks stay as they were.
- **Balance** and what bots can't tell about it: `Documentation/Expansions/NeonOutlaws/QA.md`.

![The 8th century, Neon Outlaws](Documentation/ArtDirection/images/century-8-cards.webp)

![Its nine super rares as they stand on the table](Documentation/ArtDirection/images/century-8-super.webp)

![Atlas Kane and Lady Velvet come to the table](Documentation/ArtDirection/images/century-8-entrances.webp)

**The 7th century** is 52 cards: warriors, small animals in training and creatures from Asian myths. 10 per planet (5 commons, 3 uncommons, 2 rares; 5 or 6 of them monsters), a second picture of each planet's flagship, a Mofu for each planet, and for everyone a sword, a bolt of lightning and the herder of the Mofus. Last came Dr. Mofu, the boss.

![The 7th century without its Mofus and their herder](Documentation/ArtDirection/images/century-7-cards.webp)

![The four Mofus](Documentation/ArtDirection/images/century-7-mofus.webp)

*Cindra*

| Card | Type | Energy | Power cost | Power | Text or Action |
|---|---|---|---|---|---|
| Dojo Hamster, common | Monster | 2 | 1 | 3 | On Attack: Give this monster Surge 2. |
| Akita Ashigaru, common | Monster | 3 | 1 | 3 | Ambush. On Kill: Draw 1 card. |
| Meteor Macaque, common | Monster | 3 |  | 3 | On Loss: Deal 1 damage to the strongest enemy. |
| Shuriken Storm, common | Showdown Trick | 2 |  |  | Deal 1 damage to 1 enemy on a moon for each of your monsters there. |
| Kiai!, common | Showdown Trick | 1 | 1 |  | Give 1 of your monsters Surge 2. Draw 1 card. |
| Soot Ninja, uncommon | Monster | 4 |  | 4 | Stealth. On Attack: Deal 2 damage to the strongest enemy there. |
| Taiko Oni, uncommon | Monster | 5 | 1 | 5 | On Attack: Give your other monsters there Surge 2. |
| Flare Naginata, uncommon | Gear | 2 | 2 | +1 | On Kill: Ready this monster. |
| Duel at Dawn, rare | Trick | 4 | 2 |  | Your strongest monster and 1 enemy deal damage equal to their Power to each other. |
| Enkai, the Comet Ronin, rare | Monster | 9 | 3 | 9 | Ambush. On Attack: Deal 4 damage to the strongest enemy there. Showdown Action, 2 energy: Give this monster Surge 3. |

*Vitrix*

| Card | Type | Energy | Power cost | Power | Text or Action |
|---|---|---|---|---|---|
| Moon Rabbit Engineer, common | Monster | 3 |  | 3 | On Play: Draw 1 card. Draw 1 more if you have a Gear. |
| Spirit Koi, common | Monster | 3 |  | 3 | On Move: Give this monster Armor 1. |
| Kappa Tactician, common | Monster | 3 |  | 3 | On Reaction: Daze the strongest enemy in that showdown. |
| Vanishing Act, common | Showdown Equipment | 1 | 1 | — | Stealth. Equip 1 Vitrix Power. On Play: Send this monster to your dock. Daze the strongest enemy on its moon. |
| Perfect Parry, common | Showdown Trick | 1 | 1 |  | Give 1 of your monsters Armor 2. Encore: Draw 1 card too. |
| Ripple Ninja, uncommon | Monster | 4 | 1 | 4 | Stealth. On Capture: Draw 2 cards. |
| Shinobi Scarf, uncommon | Gear | 2 |  | +2 | While Worn: Gives +2 Power and Stealth. |
| Torii Gate, uncommon | Trick | 5 | 1 |  | Move your monsters from 1 moon to the other one, as many as fit. |
| Thousand Cranes, rare | Trick | 3 | 2 |  | Give your monsters on moons Shield. Draw 1 card for each, up to 3. |
| Tsurumi, Crane Kunoichi, rare | Monster | 8 | 3 | 8 | Stealth, Drift. On Attack: Daze all enemies there. |

*Mosshara*

| Card | Type | Energy | Power cost | Power | Text or Action |
|---|---|---|---|---|---|
| Sumo Panda, common | Monster | 4 |  | 4 | Start of Turn: Give this monster Armor 1. |
| Cosmic Tanuki, common | Monster | 3 |  | 2 | On Play: Put 1 Thornling in your dock. |
| Star Kodama, common | Monster | 2 | 1 | 2 | End of Turn: Give your strongest other monster Armor 1. |
| Tea Ceremony, common | Showdown Trick | 2 |  |  | Heal all your monsters and give them Armor 1. |
| Bamboo Guard, common | Showdown Trick | 2 | 1 |  | Give 1 of your monsters Boost 1 and Armor 2. |
| Astral Kitsune, uncommon | Monster | 3 |  | 3 | Stealth, Grow 2. |
| Bonsai Armor, uncommon | Gear | 3 | 1 | +1 | Start of Turn: Give this monster Boost 1. |
| Petal Formation, uncommon | Trick | 3 | 1 |  | Give your monsters on 1 moon Boost 1. If there are 3 or more: Boost 2 instead. |
| Seedling Doubles, rare | Trick | 4 | 2 |  | Put 2 new copies of 1 of your monsters that costs 3 energy or less in your dock. |
| Midori, the Dreaming Kirin, rare | Monster | 9 | 3 | 7 | Grow 4. End of Turn: Give all your other monsters Boost 1 and Armor 1. |

*Nocthra*

| Card | Type | Energy | Power cost | Power | Text or Action |
|---|---|---|---|---|---|
| Ninja Kitten, common | Monster | 2 | 1 | 3 | Stealth. On Attack: Give the weakest enemy there Weaken 1. |
| Lantern Yokai, common | Monster | 3 |  | 3 | On Death: Flip 1 extra energy card. |
| Tengu Crow, common | Monster | 4 |  | 4 | On Kill: Return the last monster you lost to your hand. |
| Poison Needle, common | Showdown Trick | 1 |  |  | Give 1 enemy Weaken 1 and Pin it. |
| Honor the Fallen, common | Trick | 3 |  |  | Give 1 of your monsters Boosts equal to the Power of the last monster you lost, up to 4. |
| Dusk Shinobi, uncommon | Monster | 4 | 1 | 4 | Stealth. On Capture: Give the strongest enemy Weaken 3. |
| Cursed Kabuto, uncommon | Gear | 2 | 1 | +3 | On Kill: Give this monster Boost 1. |
| Night Parade, uncommon | Trick | 4 | 1 |  | Put 2 Shadelings in your dock. Encore: 3 instead. |
| Final Bow, rare | Showdown Trick | 2 | 1 |  | Destroy 1 of your monsters, then the strongest enemy with as much Power or less. Draw 1 card. |
| Gasha, the Hollow Shogun, rare | Monster | 9 | 3 | 9 | On Play: Give all enemies Weaken 2. Showdown Action, 2 energy + 1 Nocthra Power: Give the strongest enemy there Weaken 2. |

*Mofus*

| Card | Type | Energy | Power cost | Power | Text or Action |
|---|---|---|---|---|---|
| Hinoko, the Ember Mofu, super rare, Cindra | Monster | 2 |  | 2 | Ambush. On Kill: Give this monster Boost 2. |
| Koyuki, the Frost Mofu, super rare, Vitrix | Monster | 2 |  | 2 | On Trick: Give this monster Armor 1. |
| Wakaba, the Meadow Mofu, super rare, Mosshara | Monster | 2 |  | 1 | On Capture: Put 1 new copy of this monster in your dock. |
| Kage, the Dusk Mofu, super rare, Nocthra | Monster | 2 |  | 2 | On Death: Give all enemies on its moon Weaken 1. |

*Café*

| Card | Type | Energy | Power cost | Power | Text or Action |
|---|---|---|---|---|---|
| Horizon's Edge, super rare | Gear | 9 |  | +4 | On Attack: Destroy all enemies there. |
| Thunder Bolt, super rare | Showdown Trick | 5 |  |  | Destroy 1 enemy. |
| Chubei, the Mofu Herder, super rare | Monster | 6 |  | 2 | On Play: Put 2 Mofus of your planets in your dock. Action, 2 energy: Ready all your Mofus and give them Surge 1. |

- **Stealth** is the set's new keyword: while a monster with it is in its dock, the enemy can't target it. Not with Tricks or Actions, and "the strongest enemy" skips it for the next one. Whoever owns it always can, and so can everyone once it's on a moon. "All enemies" still means all, for nothing is picked. 6 monsters, Shinobi Scarf and Vanishing Act have it. The rule is `hidden()` in `rules.ts`: new cards that pick an enemy by themselves use `foes()`, not `allOf()`.
- **In the match** a monster in Stealth is a shadow you can see through, the enemy's a little more than your own, with a masked face beside its Power. It steps out of it as it leaves the dock. Pointing at it explains it, and aiming at it anyway says why that doesn't work.

![A match with monsters in Stealth in both docks, and Horizon's Edge clearing a moon](Documentation/ArtDirection/images/century-7-match.webp)

- **Flagships:** one rare per planet costs 9 to 11 energy and 3 Power (Enkai, Tsurumi, Midori, Gasha), nearly a whole late turn. No other monster of the set costs more than 5.
- **Alternate pictures:** each flagship is also a super rare with a model, a painting and a world of its own (`altOf` on the card, made by `alternate()`, so cost, Power and effects are always the same). In a deck both count as one card: at most 2 together (`copiesOf()`). In the collection they're two. Effects are found with `baseOf()`.
- **Horizon's Edge** (super rare Equipment, 9 energy, Equip 4, no Power, any deck): +4 Power, and On Attack it destroys all enemies there, before the clash and whatever Shield or Armor they have. Every attack takes the moon. You give up a turn for it, and when its wearer falls it detaches to your dock until you pay Equip 4 to hand it to someone else. Bots don't see what it's for. One taught to equip it and attack at once won 67% of the 360 games in which it played it, and about as many with two copies in its deck as with two Kettle Hounds. With only the strongest enemy destroyed it was no better than any big card.
- **Thunder Bolt** (super rare Showdown Trick, 5 energy, no Power, any deck): destroy 1 enemy, whatever Shield or Armor it has. On a moon it finds anyone, in its dock Stealth protects. It says what it does and does it for a fair price: with two copies a bot won about as often as with two Kettle Hounds (54.7% and 54.0% of 432 games). For 6 or 7 energy it was a little behind them.
- **Mofus** (one super rare for exactly 2 energy per planet) are small, round and fluffy, from Japanese "mofu mofu", and the cute side of the super rares. Each does in small what its planet does, costs no Power, and is playable on the first turn. Won with two copies in the deck, bot against bot, 108 games each: Hinoko 62%, Koyuki 55%, Wakaba 61%, Kage 58%, next to 56% for two Kettle Hounds. That's good for its cost but no must, about ±9 of it is chance. Bots never have them.
- **Chubei, the Mofu Herder** (super rare monster, 6 energy, no Power, any deck) brings the Mofus together. A deck has room for two kinds at most, so he brings his own: one for each color of the energy deck, or two of the same if it has only one. In The Long Night it's 2 as well, however many planets there are.
  - **His whistle** readies all your Mofus and gives them Surge 1, once a turn and not in showdowns. For 7 energy he comes, whistles, and both go to a moon in the same turn. Later a Mofu that has moved already moves again. Pinned ones stay, and he isn't a Mofu himself.
  - **He's frail on purpose:** 2 Power for 5 energy, because he never comes alone. Who wants to stop the flock goes for him first.
  - **Balance:** with two copies a bot won 57.3%, with two Kettle Hounds 53.9% (3,456 games each). With 3 Power it was 62.4%, for 6 energy with 3 Power 54.8%. What the whistle costs hardly matters to bots, because they don't plan turns around it. Watch him with real players who have Mofus of their own.
- **Dr. Mofu** (super rare Nocthra monster, 7 energy, 5 Power cost, 8 Power) is the boss: a Mofu grown large in armor of obsidian and moon silver, behind a cracked mask of moonstone with one crescent for eyes. Scholar and tyrant, and a character of our own. He turns the match around: he raises the Dark Moon (rules under "Last point"), and if he holds it for 2 turns his player wins at once. Mofus need nothing of him: Chubei's whistle and orders for Mofus don't count him.
  - **Balance,** from `npx tsx scripts/doctor.ts 4000`, where three kinds of bot know what he threatens: a raised moon wins the match by itself 32% of the time. He's beaten on it in 12% and sent off in 9%, and in the rest the match ends on points first. With two copies a bot won 61.1%, with two Kettle Hounds 58.9%.
  - **Two turns,** because with 3 or 4 he wins by himself at most 13% of the time: matches end on points before that. With 1 turn the enemy gets only one chance, and his player won 77 to 82% of the matches in which he was played.
  - **5 Power cost** keeps him out of decks that only have some Nocthra, and brings him a turn or two later. For 2 he won 64%, and for 8 energy he came so late that he hardly ever won by himself. It was 4 until two of five cards of each color lost their Power cost, which made him easier to pay for.
  - Bots aren't people: watch him in real matches. Turns are `REIGN` in `constants.ts`, the rest is his line in `cards.ts`.
- **Colors:** Cindra attacks and deals damage. Vitrix steps aside, draws and dazes. Mosshara stands together, with Armor and Boosts. Nocthra weakens and pins, and brings back who it lost.
- **Where they come from:** planet boosters, at the same odds as before, and the cashier's single cards. Starter decks stay as they were.
- **Balance**, bot against bot with all seven centuries and today's costs: Cindra 49%, Vitrix 47%, Mosshara 51%, Nocthra 53%, 8 rounds, the first player wins 56%. Before monsters cost their Power, all 40 were between +1.9 (Midori) and -2.3 (Final Bow) in the last run, about ±1.5 of which is chance. Bots hardly ever play Flare Naginata and Bonsai Armor, and don't use Stealth to wait for a better moment, so their numbers say little about those: watch them with real players.

**The 6th century** is about Tricks: 35 of its 43 cards are Tricks, 22 of them Showdown Tricks. 10 per planet (8 Tricks, 1 monster, 1 Gear; 5 commons, 3 uncommons, 2 rares) and 3 Tricks for the café (2 uncommons, 1 rare). They're cheap, so a turn has room for two or three, and energy kept for the enemy's turn is worth something.

![All 43 cards of the 6th century](Documentation/ArtDirection/images/century-6-cards.webp)

*Cindra*

| Card | Type | Energy | Power cost | Power | Text or Action |
|---|---|---|---|---|---|
| Hot Sauce, common | Trick | 2 | 1 |  | Deal 2 damage to 1 enemy. Encore: 4 instead. |
| Flash Fry, common | Trick | 2 |  |  | Deal 1 damage to 1 enemy. Draw 1 card. |
| Fan the Flames, common | Showdown Trick | 2 |  |  | Give 1 of your attackers Surge 3. |
| Hot Oil, common | Showdown Trick | 2 | 1 |  | Deal 1 damage to all enemies in this showdown. Encore: 2 instead. |
| Grease Fire, common | Showdown Trick | 2 |  |  | Deal 3 damage to 1 attacker. |
| Last Call, uncommon | Trick | 2 |  |  | Ready 1 of your monsters and give it Surge 3. Encore: Surge 5 instead. |
| Empty the Tank, uncommon | Showdown Trick | 1 | 2 |  | Use up to 5 of the energy you have left. Deal that much damage to 1 enemy. |
| Sparkler, uncommon | Gear | 2 | 1 | +1 | On Trick: Give this monster Surge 1. Showdown Action, 1 energy: Double this monster's Surges. |
| Popcorn Golem, rare | Monster | 4 | 1 | 4 | On Trick: Deal 1 damage to the weakest enemy. Showdown Action, 1 energy: Give this monster Surge 1 for each Trick you've played this turn. |
| Grand Finale, rare | Showdown Trick | 3 | 2 |  | Deal 2 damage to the weakest enemy, once for each Trick you've played this turn, up to 5 times. |

*Vitrix*

| Card | Type | Energy | Power cost | Power | Text or Action |
|---|---|---|---|---|---|
| Paper Plane, common | Trick | 2 |  |  | Move 1 of your monsters from its moon to the other one. Draw 1 card. |
| Cold Brew, common | Trick | 1 | 1 |  | Draw 1 card. Until your next turn, your next Showdown Trick costs 2 energy less, but at least 1. |
| Brain Freeze, common | Showdown Trick | 3 |  |  | Daze 1 enemy in this showdown. |
| Wrong Order, common | Showdown Trick | 1 |  |  | Stop the enemy Trick or Action it answers, if that costs 3 energy or less. |
| Note to Self, common | Showdown Trick | 1 | 1 |  | Draw 1 card. Encore: Draw 2 instead. |
| Whiteout, uncommon | Showdown Trick | 4 | 2 |  | Daze all enemies in this showdown. |
| Hourglass, uncommon | Gear | 2 | 1 | +1 | While Worn: Your first Showdown Trick each turn costs 1 energy less, but at least 1. Showdown Action, 1 energy: Daze 1 enemy there. |
| Origami Crane, uncommon | Monster | 3 | 1 | 3 | On Reaction: Give all your monsters in that showdown Armor 1. Showdown Action, 1 energy: Send this monster from its moon to your dock. |
| Return to Sender, rare | Showdown Trick | 2 | 2 |  | Turn the enemy Trick it answers from 1 of your monsters onto 1 enemy. |
| Echo Chamber, rare | Trick | 2 | 2 |  | The next other Trick you play this turn happens twice. |

*Mosshara*

| Card | Type | Energy | Power cost | Power | Text or Action |
|---|---|---|---|---|---|
| Walnut Shell, common | Showdown Trick | 1 |  |  | Give 1 of your monsters Armor 3. |
| Group Hug, common | Showdown Trick | 2 |  |  | Give your monsters on 1 moon Armor 2. |
| Compost, common | Trick | 1 | 1 |  | Flip 1 extra energy card. Draw 1 card. |
| Growth Spurt, common | Trick | 2 | 1 |  | Give 1 of your monsters Boost 1. Encore: Boost 3 instead. |
| Surprise Sprout, common | Showdown Trick | 2 |  |  | Put 1 Thornling on 1 moon where you have monsters. |
| Stand Behind Me, uncommon | Showdown Trick | 2 | 1 |  | Give 1 of your monsters on a moon Armor 3. It takes damage before your others there. |
| Potluck, uncommon | Trick | 2 |  |  | Draw 1 card for every 2 of your monsters, up to 3. |
| Tea Cozy, uncommon | Gear | 2 | 1 | +1 | While Worn: Has +2 Power while you have 2 energy or more left. Showdown Action, 1 energy: Give this monster Armor 2. |
| Watering Elephant, rare | Monster | 5 | 2 | 5 | On Trick: Give your weakest other monster Boost 2. Showdown Action, 2 energy: Give 1 of your monsters Armor 2. |
| Safety Net, rare | Showdown Trick | 3 | 2 |  | Your monsters on 1 moon go to your dock and heal instead of being destroyed, once each until the end of this turn. |

*Nocthra*

| Card | Type | Energy | Power cost | Power | Text or Action |
|---|---|---|---|---|---|
| Leftovers, common | Trick | 1 | 1 |  | Return the last other Trick you played to your hand, if it costs 3 energy or less. |
| Borrowed Time, common | Showdown Trick | 1 | 1 |  | Give 1 of your monsters Surge 3. Encore: Draw 1 card too. |
| Stage Fright, common | Showdown Trick | 1 |  |  | Give 1 enemy Weaken 1. Encore: Weaken 3 instead. |
| Loan Shark, common | Trick | 1 | 1 |  | Gain 4 energy. Draw 1 card. |
| Scapegoat, common | Showdown Trick | 3 |  |  | Daze the strongest enemy in this showdown and give it Weaken 1. |
| Return Ticket, uncommon | Showdown Trick | 1 | 1 |  | Give 1 of your monsters Surge 2. If it's destroyed this turn, return it to your hand. |
| Midnight Oil, uncommon | Trick | 2 |  |  | Draw 2 cards. Encore: Draw 3 instead. |
| Witch Hat, uncommon | Gear | 3 |  | +1 | On Reaction: Give the strongest enemy there Weaken 1. Action, 1 energy + exhaust: Flip 1 extra energy card. |
| Bookworm, rare | Monster | 4 | 2 | 4 | On Trick: Gain 1 energy. Action, 1 energy: Return the last Trick you played to your hand, if it costs 3 energy or less. |
| Shell Game, rare | Showdown Trick | 3 | 2 |  | Until the end of this turn, 1 of your monsters and the strongest enemy trade Power in this showdown. |

*Café*

| Card | Type | Energy | Power cost | Power | Text or Action |
|---|---|---|---|---|---|
| Serving Tray, uncommon | Showdown Trick | 2 |  |  | Give 1 of your monsters Armor 3. Draw 1 card. |
| Fortune Cookie, uncommon | Trick | 1 |  |  | Look at your top 2 cards. Keep 1, the other goes to the bottom. Encore: Draw 1 card too. |
| Revolving Door, rare | Showdown Trick | 2 |  |  | Move 1 of your monsters from your dock into this showdown, or out of it to your dock. |

- **When a Trick can be played:** a Trick is for your own turn outside showdowns; a Showdown Trick works there too, on either player's turn. Every Trick shows which it is in its top right corner: a bright bolt for a Showdown Trick, a quiet clock for the others (`drawTiming` in `theme.ts`). Its explanation says the same in words.
- **Sorting the hand:** a card that's dragged along the hand takes the place it's at, and the others make room. It works at any time, also on the enemy's turn and with cards that can't be played. New cards come in on the right. A card that's carried over the table and not played goes back to its old place. The order is only on the player's own screen (`handOrder.ts`): the server knows cards by their id, so nobody else sees it, and a reload forgets it.
- **In the hand** cards that can't be played are dim, and pointing at one says why first, in red ("Not enough energy", "You aren't attacking"). A Trick that costs less right now shows that number in green over the printed one (`costOf()` in `rules.ts`; everything that needs a card's price has to ask it). A polished Trick or Gear has the Power it doesn't cost anymore crossed out in green (`priceOf()` gives both).
- **Colors:** Cindra deals damage and pushes attackers, more of it for each Trick in a turn. Vitrix dazes, stops and redirects, and makes the next Trick cheaper. Mosshara protects with Armor, grows and brings company. Nocthra uses things twice: Tricks from the discard, and monsters it lost. The café's three fit any deck and need no Power.
- **Checked by what they do:** no card changed its color. Close calls: Scapegoat dazes, which is Vitrix's, but weakens as well, so it's violet. Paper Plane moves without being Ready, which would be red. Potluck draws for having many monsters, so it's green, not blue. Loan Shark's energy is gone by your next turn, while Compost's planet stays: violet and green.
- **Decks it makes possible:** Cindra with many small Tricks (Sparkler, Popcorn Golem, Grand Finale), Vitrix that keeps its energy for the enemy's turn (Hourglass, Cold Brew, Origami Crane), Mosshara that can't be pushed off a moon (Tea Cozy, Group Hug, Safety Net), Nocthra that plays the same Trick again (Bookworm, Leftovers, Loan Shark).
- **Together:** Echo Chamber doubles any Trick, also of another color. Cold Brew and Hourglass add up, down to 1 energy. Shell Game is best with your smallest monster there. Return Ticket on whoever Final Bow takes brings it back. Fan the Flames on a monster with Sparkler, then its Action, is the biggest single attack.
- **With older cards:** Boba Wisp, Library Kraken and every other On Trick, Star Charts for more Tricks, Dark Roast with Return Ticket. Deny answers all of it, and it's the first set that gives Deny much to do.
- **What keeps it from running away:** Leftovers can't return a Leftovers, both ways to return a Trick stop at 3 energy, Leftovers costs Power each time and Bookworm's works once per turn. Costs never fall below 1. Echo Chamber can't double another Echo Chamber, and a doubled Trick counts as one for Encore, On Trick and Grand Finale, which stops at 5. Safety Net saves each monster once.
- **Balance**, bot against bot with all six centuries: Cindra 50%, Vitrix 49.5%, Mosshara 50%, Nocthra 50%. One run of `balance.ts … cards` is off by up to 5 points for a single card, so these are averages of six: all 43 are between +2.9 (Grease Fire) and -3.6 (Note to Self, Midnight Oil), within what older cards do (Seed Bomb +3.7, Star Charts -3.8). Those numbers are from before monsters cost their Power and violet was reworked. Bots hardly ever play Return to Sender, Echo Chamber, Last Call, Loan Shark or Gear with an Action, and don't keep energy for the enemy's turn, so their numbers say little: watch those with real players.
- **Not there yet:** own worlds for the 9 rares, which borrow those of older ones.

**The 5th century** is a set of 19 cards: 7 travelling monsters (3 of the planets and 4 of the café) and 12 standalone Dock Gears (3 per planet: 1 common, 1 uncommon, 1 rare).

| Card | Type | Planet | Energy | Power cost | Power | Text or Action |
|---|---|---|---|---|---|---|
| Crystal Drone, common | Monster | Cindra | 3 | 1 | 3 | On Death: Deal 2 damage to the weakest enemy. |
| Cosmic Slime, common | Monster | Vitrix | 2 |  | 2 | On Death: Draw 1 card. |
| Nebula Drone, uncommon | Monster | Vitrix | 3 |  | 3 | Warp. Action, exhaust: Deal 1 damage to 1 enemy on a moon. |
| Void Scout, uncommon | Monster | Café | 2 |  | 2 | Drift. On Capture: Draw 1 card. |
| Tea Turret, uncommon | Monster | Café | 3 |  | 3 | Showdown Action, 1 energy: Deal 1 damage to 1 enemy there. |
| Astral Wraith, rare | Monster | Café | 5 |  | 4 | Warp. On Attack: Weaken 1 for the strongest enemy there. |
| Astro Golem, rare | Monster | Café | 7 |  | 6 | Shell 2. Action, 2 energy: Give this monster Shield. |
| Ember Brazier, common | Gear | Cindra | 2 |  | — | On Attack: Give your attacking monster Surge 1. |
| Starlight Mortar, uncommon | Gear | Cindra | 3 | 1 | — | Action, 1 energy: Deal 1 damage to 1 enemy on a moon. |
| Nova Furnace, rare | Gear | Cindra | 4 | 2 | — | On Recycle: Deal 1 damage to the strongest enemy and give your monsters on moons Surge 1. |
| Pocket Astrolabe, common | Gear | Vitrix | 2 | 1 | — | Action, 2 energy: Look at your top 2 cards. Keep 1, the other goes to the bottom. |
| Tide Beacon, uncommon | Gear | Vitrix | 3 | 1 | — | In Dock: Your first Trick each turn costs 1 energy less, but at least 1. |
| Lunar Orrery, rare | Gear | Vitrix | 4 | 2 | — | On Reaction: Draw 1 card and give your weakest monster on that moon Shield. |
| Starlight Sprinkler, common | Gear | Mosshara | 2 |  | — | Start of Turn: Give your weakest monster Boost 1. |
| Moonvine Trellis, uncommon | Gear | Mosshara | 3 | 1 | — | In Dock: Your monsters on moons have +1 Power while you have 2 or more monsters there. |
| Orbital Greenhouse, rare | Gear | Mosshara | 5 | 2 | — | End of Turn: Put 1 Thornling in your dock and give it Armor 1. |
| Shadow Chime, common | Gear | Nocthra | 3 |  | — | On Loss: Give the strongest enemy Weaken 2. |
| Eclipse Censer, uncommon | Gear | Nocthra | 2 |  | — | Action, 1 energy: Destroy 1 of your monsters. Gain 3 energy and draw 2 cards. |
| Hollow Reliquary, rare | Gear | Nocthra | 4 | 2 | — | In Dock: Enemies on moons have -1 Power, to a minimum of 1. |

**The 4th century** adds 42 cards: 10 per planet (5 commons, 3 uncommons, 2 rares) and 2 for the café, an uncommon and a rare. Dose of Insanity (see "Café cards") came to it later. Every monster and Gear has an Action.

*Cindra*

| Card | Type | Energy | Power cost | Power | Text or Action |
|---|---|---|---|---|---|
| Lighter Gecko, common | Monster | 2 |  | 2 | Action, 1 energy: Deal 1 damage to 1 enemy. |
| Bellows Wombat, common | Monster | 3 | 1 | 3 | Showdown Action, 1 energy: Give this monster Surge 2. |
| Mortar Crab, common | Monster | 3 | 1 | 3 | Showdown Action, sacrifice itself: Deal 4 damage to 1 enemy. |
| Candelabra Goat, common | Monster | 4 |  | 4 | Action, 1 Cindra Power: Ready this monster. |
| Pepper Grinder, common | Gear | 2 |  | +1 | Showdown Action, 2 energy: Deal 1 damage to all enemies there. |
| Ember Archer, uncommon | Monster | 4 |  | 4 | Action, exhaust: Deal 2 damage to 1 enemy on a moon. |
| Campfire Bison, uncommon | Monster | 5 | 1 | 5 | Showdown Action, 2 energy: Give all your monsters Surge 1. |
| Double Shot, uncommon | Showdown Trick | 1 | 1 |  | Give 1 of your monsters Surge 2. It can use its Action again this turn. |
| Magma Hydra, rare | Monster | 6 | 1 | 6 | Action, 1 energy + 1 Cindra Power: Deal 2 damage to 1 enemy. Works 3 times each turn. |
| Comet Skillet, rare | Gear | 3 | 2 | +2 | Showdown Action, 2 energy: Deal damage equal to this monster's Power to 1 enemy there. |

*Vitrix*

| Card | Type | Energy | Power cost | Power | Text or Action |
|---|---|---|---|---|---|
| Star Gondolier, common | Monster | 3 | 1 | 3 | Action, 1 energy: Move 1 of your monsters from its moon to the other one. |
| Walrus Warden, common | Monster | 4 |  | 4 | Showdown Action, 2 energy: Give 1 of your other monsters Shield. |
| Sonar Orca, common | Monster | 3 | 1 | 3 | Action, exhaust: Look at your top 2 cards. Keep 1, the other goes to the bottom. |
| Propeller Puffin, common | Monster | 4 | 1 | 4 | Action, 1 energy + exhaust: Send 1 enemy with 3 Power or less from its moon to its dock. |
| Ice Skates, common | Gear | 2 | 1 | +1 | Action, 1 energy: Send this monster from its moon to your dock and Ready it. |
| Beacon Hermit, uncommon | Monster | 4 | 1 | 4 | Showdown Action, 2 energy: Send 1 enemy there to its dock. |
| Force Umbrella, uncommon | Gear | 3 |  | +1 | Shield. Showdown Action, 1 Vitrix Power: Give this monster Shield. |
| Blueprints, uncommon | Trick | 2 | 1 |  | Draw 1 card for each of your monsters with an Action, up to 3. |
| Chronarch, rare | Monster | 5 | 1 | 5 | Action, 1 Vitrix Power + exhaust: Ready all your other monsters. |
| Echo Narwhal, rare | Monster | 6 | 2 | 6 | Showdown Action, 2 energy: Stop the enemy Trick or Action it answers. |

*Mosshara*

| Card | Type | Energy | Power cost | Power | Text or Action |
|---|---|---|---|---|---|
| Teacup Wren, common | Monster | 2 | 1 | 2 | Action, exhaust: Give 1 of your other monsters Boost 1. |
| Hot Spring Capybara, common | Monster | 3 |  | 3 | Showdown Action, 2 energy: Heal 1 of your monsters and give it Boost 1. |
| Cabbage Rabbit, common | Monster | 3 | 1 | 3 | Action, 2 energy: Put 1 Thornling in your dock. |
| Gardener Goose, common | Monster | 3 | 1 | 3 | Action, 1 energy: Give your other monsters on its moon Boost 1. |
| Flower Pot, common | Gear | 1 |  | +1 | Action, 1 energy + exhaust: Give this monster Boost 2. |
| Walking Hive, uncommon | Monster | 4 | 2 | 4 | Showdown Action, 2 energy: Put 1 Thornling on this monster's moon. |
| Haystack Yak, uncommon | Monster | 5 | 2 | 5 | Grow 2. Showdown Action, 1 energy: Give this monster Surge 1 for each of your other monsters. |
| Harvest Feast, uncommon | Trick | 3 | 2 |  | Give Boost 2 to all your monsters with an Action. |
| Terrarium Sage, rare | Monster | 6 | 2 | 5 | Action, 2 energy + 1 Mosshara Power + exhaust: Put a new copy of 1 of your other monsters in your dock. |
| Golden Acorn, rare | Gear | 2 | 2 | +1 | Action, 2 energy: Double this monster's Boosts. |

*Nocthra*

| Card | Type | Energy | Power cost | Power | Text or Action |
|---|---|---|---|---|---|
| Candle Rat, common | Monster | 2 |  | 2 | Action, 2 energy: Draw 1 card. |
| Pawnshop Possum, common | Monster | 3 | 1 | 3 | Action, 1 Nocthra Power: Gain 3 energy and draw 1 card. |
| Jinx Raven, common | Monster | 3 |  | 3 | Action, exhaust: Give 1 enemy Weaken 1. |
| Gravedigger Gopher, common | Monster | 3 |  | 3 | Action, exhaust: Return the last monster you lost to your hand. |
| Leech Lantern, common | Gear | 2 | 1 | +1 | Showdown Action, 1 energy: Give the strongest enemy there Weaken 1 and this monster Boost 1. |
| Pillow Sheep, uncommon | Monster | 5 |  | 5 | Action, exhaust: Pin 1 enemy. |
| Count Vole, uncommon | Monster | 4 | 2 | 4 | Action, sacrifice another: Give this monster Boosts equal to the other one's Power. Draw 1 card. |
| Moonlight Séance, uncommon | Trick | 5 | 2 |  | Put the last monster you lost into your dock and Ready it. |
| Magpie Baron, rare | Monster | 4 | 2 | 4 | Action, 2 energy + exhaust: Trade your weakest other monster for 1 enemy. Both go to their new owner's dock. |
| Eclipse Mask, rare | Gear | 3 | 2 | +2 | Showdown Action, 2 energy: Give all enemies there Weaken 2. |

*Café*

| Card | Type | Energy | Power cost | Power | Text or Action |
|---|---|---|---|---|---|
| Travel Mug, uncommon | Gear | 2 |  | +1 | Action, 1 energy + exhaust: Draw 1 card. |
| Red Panda Ronin, rare | Monster | 6 |  | 5 | Action, 1 energy + exhaust: Ready 1 of your other monsters. It can use its Action again this turn. |

- **Colors:** Cindra pays for damage and one big turn, Vitrix for where monsters are and for Shields and answers, Mosshara for growth that takes several turns, Nocthra with its planets, and now and then with a monster of its own. The café's two go with anything and need no Power.
- **Checked by what they do:** no card changed its color. Mortar Crab sacrifices, but only itself and for damage, so it's red. Candelabra Goat gets Ready to attack, not to reposition. Pawnshop Possum makes energy, but out of a planet, so it's violet.
- **Together:** Exhaust Actions cost little or nothing for whoever stays on a moon. Red Panda Ronin and Double Shot let an Action work twice, Chronarch readies everyone who was exhausted. Teacup Wren and Flower Pot make the Boosts that Golden Acorn doubles. Harvest Feast and Blueprints count Actions, from Gear too.
- **With older cards:** On Recycle monsters (Drill Mole, Quill Hedgehog, Scarecrow Keeper) feed on Actions that cost Power. Thornlings and Shadelings are what Count Vole and Eclipse Censer eat, with Umbra Cat and Midnight Empress watching. Terrarium Sage copies a Mushroom Queen.
- **Balance**, bot against bot with all four centuries: Cindra 51%, Vitrix 49%, Mosshara 49%, Nocthra 51%, the first player wins 56%, 9 rounds. All 42 are within 3.3 points per copy: best Mortar Crab, Double Shot (+2.4) and Moonlight Séance (+2.2), weakest Harvest Feast (-3.2) and Gravedigger Gopher (-2.8). Bots rarely play Gear with an Action, so those numbers say little.
- **Not there yet:** flavor text, which no card supports, and own worlds for the 9 rares, which borrow those of older ones.

**The 3rd century** adds 10 more to each planet, 5 commons, 3 uncommons and 2 rares. Most of them have a Power cost: they're stronger for the energy they show, and pay for it with planets. No monster is plain.

*Cindra: attack and destruction. Damage from every side, and bigger turns for each Power card played.*

| Card | Type | Energy | Cindra Power | Power stat | Text |
|---|---|---|---|---|---|
| Fuse Weasel, common | Monster | 3 |  | 3 | On Attack: Deal 2 damage to the weakest enemy there. |
| Drill Mole, common | Monster | 4 | 1 | 4 | On Recycle: Give this monster Surge 2. |
| Lava Lynx, common | Monster | 4 | 1 | 4 | Ambush. On Kill: Give this monster Boost 2. |
| Pocket Meteor, common | Showdown Trick | 4 |  |  | Deal 4 damage to 1 enemy. |
| Flashover, common | Showdown Trick | 4 |  |  | Give your monsters on 1 moon Surge 2. |
| Salsa Hyena, uncommon | Monster | 2 | 2 | 4 | On Recycle: Deal 2 damage to the weakest enemy. |
| Backdraft, uncommon | Showdown Trick | 2 | 2 |  | Deal 4 damage to all monsters on 1 moon, yours too. |
| Siege Salamander, uncommon | Monster | 6 | 2 | 7 | On Capture: Deal 3 damage to all enemies on the other moon. |
| Nova Wyvern, rare | Monster | 7 | 2 | 7 | Ambush. On Attack: Deal 2 damage to all enemies there. |
| Chain Reaction, rare | Trick | 5 | 3 |  | Deal 4 damage to 1 enemy. If that destroys it, repeat this on the strongest one left. |

**Deathskull in Space Wood** (super rare Monster, 6 energy + 2 Cindra Power, Power 5, an extra 3rd century card): Ambush. On Play: Deal 1 damage to all enemies, in the dock too, and Surge 1 for this monster for each of them. The fuller their table, the harder it hits, at once, and on an empty one it can still take a moon right away. Two copies win about as much as two Nova Wyverns or Comet Phoenixes, bot against bot. Bots never have it.

**Deny** (super rare Showdown Trick, 1 energy + 3 Mosshara Power, an extra 4th century card): If your opponent played a Showdown Trick this turn, destroy 1 enemy. Any enemy, in the dock too, whatever Shield it has.
- It counts from the moment they play the Trick, so Deny can answer it on the chain, and until the turn ends, also outside the showdown. Actions don't count. An enemy's Deny does, so it can be denied back.
- It doesn't stop their Trick, but one aimed at the destroyed monster loses its target.
- One energy is cheap, three planets aren't. Bots never have it.
- Its 3 Mosshara Power are the three moons in its picture. Its joke, the `flavor` of a card, stands under the explanations beside the enlarged card.

*Vitrix: position and answers. Warp, whole moons sent home, and the first counterspell.*

| Card | Type | Energy | Vitrix Power | Power stat | Text |
|---|---|---|---|---|---|
| Snapshot Minnow, common | Monster | 3 |  | 3 | Warp. On Attack: Daze the weakest enemy there. |
| Prism Turtle, common | Monster | 3 | 1 | 3 | On Recycle: Give this monster Shield. |
| Saucer Squid, common | Monster | 5 |  | 5 | On Play: Send the weakest enemy on a moon to its dock. |
| Rain Check, common | Showdown Trick | 3 |  |  | Send all attackers in this showdown to their dock. |
| Star Charts, common | Trick | 1 | 1 |  | Draw 2 cards. |
| Portal Belt, uncommon | Gear | 2 | 1 | +2 | Gives +2 Power and Warp. |
| Umbrella Ray, uncommon | Monster | 4 |  | 4 | On Attack: Give all your monsters there Shield. |
| High Tide, uncommon | Trick | 2 | 1 |  | Send all enemies on 1 moon to their dock. |
| Gravity Manta, rare | Monster | 6 | 3 | 6 | Warp. On Attack: Send the strongest enemy there to its dock and Pin it. |
| Null Signal, rare | Showdown Trick | 1 | 1 |  | Stop the enemy Trick it answers and put that card in your hand. |

*Mosshara: spread and grow. Thornlings on the moons themselves, and copies.*

| Card | Type | Energy | Mosshara Power | Power stat | Text |
|---|---|---|---|---|---|
| Honeydipper Bee, common | Monster | 3 | 1 | 3 | On Move: Give your strongest other monster Boost 1. |
| Turnip Badger, common | Monster | 4 |  | 4 | On Capture: Put 1 Thornling in your dock. |
| Topiary Ram, common | Monster | 4 |  | 4 | Grow 2, Formation 2. |
| Regrowth, common | Showdown Trick | 2 | 1 |  | Heal your monsters on 1 moon and give them Boost 1. |
| Garden Path, common | Trick | 2 |  |  | Put 1 Thornling on each moon where you have monsters. |
| Scarecrow Keeper, uncommon | Monster | 4 | 2 | 4 | On Recycle: Put 1 Thornling in your dock. |
| Flower Crown, uncommon | Gear | 1 |  | +1 | Gives +1 Power and Formation 3. |
| Lantern Elk, uncommon | Monster | 5 | 2 | 5 | Start of Turn: Give all your monsters on moons Boost 1. |
| Grandmother Oak, rare | Monster | 5 | 2 | 5 | On Play: Put a new copy of your strongest other monster in your dock. |
| Overbloom, rare | Trick | 2 | 3 |  | Double the Power of 1 of your monsters for as long as it lives. |

*Nocthra: the night gives back. Losses turn into Shadelings, damage, energy and cards, and enemies get weaker.*

| Card | Type | Energy | Nocthra Power | Power stat | Text |
|---|---|---|---|---|---|
| Inkwell Slime, common | Monster | 2 | 1 | 2 | On Death: Put 1 Shadeling in your dock. |
| Quill Hedgehog, common | Monster | 4 | 2 | 4 | On Recycle: Give the strongest enemy Weaken 1. |
| Dusk Jackal, common | Monster | 4 | 1 | 4 | Shell 2. On Kill: Draw 1 card. |
| Dark Bargain, common | Showdown Trick | 3 | 1 |  | Give 1 enemy Weaken 2 and your weakest monster Boost 2. |
| Creeping Dark, common | Showdown Trick | 4 | 2 |  | Give all enemies on 1 moon Weaken 2. |
| Puppet Spider, uncommon | Monster | 6 | 2 | 4 | On Play: Take the weakest enemy into your dock. |
| Eclipse Pact, uncommon | Trick | 1 | 1 |  | Destroy 1 of your monsters. Gain energy equal to its Power and draw 2 cards. |
| Chandelier Moose, uncommon | Monster | 5 | 2 | 5 | On Loss: Give the strongest enemy Weaken 2. |
| Midnight Empress, rare | Monster | 6 | 2 | 6 | On Loss: Put 1 Shadeling in your dock. |
| Total Eclipse, rare | Trick | 7 | 3 |  | Destroy all enemies but the strongest one. |

- **Build around it:** On Recycle rewards a deck full of Power costs (Drill Mole, Salsa Hyena, Prism Turtle, Scarecrow Keeper, Quill Hedgehog).
- **With older cards:** Midnight Empress and Inkwell Slime feed Dark Roast and Umbra Cat. Eclipse Pact and Grill Boar give back energy after planets were destroyed, and Moonbloom flips new ones. Garden Path fills moons for Hedgehog Marshal, Honeydipper Bee likes Drift Fins, Backdraft prepares Last Bite, and Overbloom doubles a Great Grove Bear.
- **Colors checked by what a card does:** no card had to change its color. Eclipse Pact makes energy, but out of a sacrifice, so it's violet and not green. Puppet Spider moves an enemy, but keeps it, so it isn't blue.
- **Balance** with energy decks, bot against bot with all three centuries: Cindra 52%, Vitrix 48%, Mosshara 49%, Nocthra 51%, 9 rounds, the first player wins 54%. Starter decks: 46% (Nocthra) to 53% (Mosshara). Most cards are within 2 points per copy; the weakest are Star Charts (-5) and Great Grove Bear (-4), which bots play badly.

**The 2nd century** adds 10 cards to each planet: 5 commons, 3 uncommons and 2 rares. They come from boosters or as single cards; starter decks stay as they were.

*Cindra, red: attack.* Surge makes its monsters strong only on the turn that counts, damage opens the way, and On Kill keeps a won clash going.

| Card | Type | Cost | Power | Text |
|---|---|---|---|---|
| Matchbox Mimic, common | Monster | 2 | 1 | On Attack: Surge 2 for itself |
| Kaboom Toad, common | Monster | 2 | 2 | On Death: 2 damage to the strongest enemy on its moon |
| Grill Boar, common | Monster | 4 | 4 | On Kill: 3 energy |
| Overheat, common | Showdown Trick | 3 | | Surge 5 for 1 of yours |
| Ember Rain, common | Showdown Trick | 3 | | 1 damage to all enemies, in the dock too |
| Pepper Rooster, uncommon | Monster | 3 | 3 | On Attack: Surge 1 for all of yours |
| Last Bite, uncommon | Showdown Trick | 4 | | Destroy 1 damaged enemy |
| Caldera Bull, uncommon | Monster | 6 | 6 | On Kill: 3 damage to the strongest enemy in their dock |
| Comet Phoenix, rare | Monster | 6 + 1 | 5 | Ambush. On Death: back to your hand |
| Solar Rhino, rare | Monster | 6 + 1 | 6 | On Kill: Ready all of yours |

*Vitrix, blue: control.* Shields win time, On Trick rewards a deck full of Tricks, and monsters end up where they shouldn't be.

| Card | Type | Cost | Power | Text |
|---|---|---|---|---|
| Lightbulb Shrimp, common | Monster | 2 | 1 | On Trick: Boost 1 for itself |
| Snow Globe Seal, common | Monster | 2 | 2 | Shield |
| Telescope Heron, common | Monster | 3 | 3 | On Play: keep 1 of your top 2 cards |
| Slipstream, common | Showdown Trick | 2 | | Send 1 of yours to your dock and Ready it |
| Bubble Wrap, common | Showdown Trick | 2 | | Shield for 1 of yours, draw 1 |
| Bubble Helmet, uncommon | Gear | 2 | +1 | Shield |
| Absolute Zero, uncommon | Trick | 7 | | Pin all enemies in their dock |
| Faucet Eel, uncommon | Monster | 4 | 4 | On Attack: the weakest enemy there goes to its dock |
| Orbit Swap, rare | Trick | 3 + 1 | | Swap the monsters of both moons |
| Library Kraken, rare | Monster | 5 + 1 | 5 | On Trick: draw 1 |

*Mosshara, green: grow wide.* It fills the table with Thornlings, and Formation, the Marshal, Garden Party and the Bear turn numbers into Power.

| Card | Type | Cost | Power | Text |
|---|---|---|---|---|
| Clover Cub, common | Monster | 2 | 1 | Formation 2 |
| Blossom Slug, common | Monster | 2 | 2 | On Death: Boost 2 for your strongest |
| Acorn Squirrel, common | Monster | 4 | 2 | On Play: 1 Thornling with Boost 1 in your dock |
| Sprinkler Axolotl, common | Monster | 4 | 3 | End of Turn: Boost 1 for your weakest other one |
| Garden Party, common | Trick | 4 | | Boost 1 for all of yours |
| Seed Bomb, uncommon | Trick | 5 | | 2 Thornlings in your dock |
| Solar Ladybug, uncommon | Monster | 3 | 2 | Start of Turn: 2 energy |
| Hedgehog Marshal, uncommon | Monster | 4 | 4 | On a Moon: +1 Power for your others there |
| Mushroom Queen, rare | Monster | 6 + 1 | 4 | End of Turn: 1 Thornling in your dock |
| Great Grove Bear, rare | Monster | 6 + 1 | 4 | On a Moon: +1 Power for each other monster you have, anywhere |

*Nocthra, violet: trade.* Weaken makes enemies small enough to take, and its own losses pay in cards, energy and Power.

| Card | Type | Cost | Power | Text |
|---|---|---|---|---|
| Lampshade Moth, common | Monster | 2 | 2 | On Death: Weaken 2 for the strongest enemy |
| Umbra Cat, common | Monster | 2 | 2 | On Loss: Boost 1 for itself |
| Juicebox Bat, common | Monster | 4 | 4 | On Attack: Weaken 1 for all enemies there |
| Dark Roast, common | Trick | 1 |  | Destroy 1 of yours, draw 3 |
| Dim the Lights, common | Showdown Trick | 4 |  | Weaken 3 for 1 enemy |
| Night Echo, uncommon | Trick | 1 |  | The last monster you lost returns to your hand, draw 1 |
| Abyss Angler, uncommon | Monster | 5 + 1 | 5 | On Play: Weaken 2 for the weakest enemy |
| Trashcan Raccoon, uncommon | Monster | 3 | 3 | On Loss: 2 energy |
| Moonlit Invitation, rare | Trick | 8 + 1 |  | Take 1 enemy with 4 Power or less, as shown now, into your dock |
| Nebula Ferryman, rare | Monster | 6 + 1 | 5 | On Play: the last monster you lost returns to your dock |

- **Across planets:** Dark Roast sets off every On Death (Kaboom Toad, Blossom Slug, Comet Phoenix), Drift Fins make Faucet Eel attack more, Shields save a Hedgehog Marshal, and any cheap Tricks feed Library Kraken.
- **Colors checked by what a card does:** the Phoenix comes back like a violet card, but it's an Ambush attacker, so it's red. Pinning is violet's, but a whole dock standing still is control, so Absolute Zero is blue. Energy comes from kills in red, over time in green and from losses in violet.
- **"Strongest" and "weakest"** go by Power, ties by who arrived first (last for the weakest). Thornlings stop at 8 monsters in a dock. Monsters put into a dock have their keywords, but no On Play. "The last monster you lost" is one card, seen by hovering Night Echo or Nebula Ferryman; a Phoenix isn't lost.

**Keywords**: a mechanic that several cards share has one name and one definition, in `KEYWORDS` (`src/shared/cards.ts`). Cards show only the name, monsters as a label and texts in color. Hovering or holding a card explains it, and **Keywords** in the deck browser lists them all, with the triggers and an example card for each.

| Keyword | Means | On |
|---|---|---|
| Ambush (was Rush) | Can move and attack on the turn it's played | Chili Fox, Kiln Drake, Rocket Kettle |
| Drift | One more move each turn | Glider Ray, Tempest Leviathan, Drift Fins |
| Warp | Can move from one moon straight to the other | Snapshot Minnow, Gravity Manta, Portal Belt |
| Grow X | +1 Power at the start of each of your turns, up to +X | Flowerpot Snail, Canopy Titan, Vine Mantle |
| Shell X | +X Power on a moon during the enemy's turn | Moon Crab, Eclipse Tortoise, Obsidian Shell |
| Formation X | +X Power while another of yours is on the same moon | Clover Cub |
| Resonance X | +X Power on a moon while you have a monster on the other moon | Dominion Legionnaire, Nymara, Resonance Blade |
| Legacy X | When destroyed, gives +X Power for good to your weakest survivor on the same moon or in the same dock | Reef Guardian, Elyssara, Mineral Carapace |
| Shield | Blocks the next damage, all of it, then it's used up; no help against Destroy or Weaken | Snow Globe Seal, Bubble Helmet, Bubble Wrap |
| Bounty X | When it's destroyed, the other player draws X cards; adds up, gone if it changes owner | Desert Huntress, Hunter Knox, Wanted Dead or Alive |
| Quickdraw X | Deals X damage to the strongest enemy there right before a clash, both sides at once; not while dazed | Frontier Gunner, The Peacemaker |
| Gamble | Pick 1 of your top 3 cards, face down, or make the call the card asks for. Then it's turned over, and goes to the bottom of your deck. What you get without luck comes first | Saloon Bartender, Lady Velvet |
| Stealth | The enemy can't target it while it's in its dock, its owner can | Ninja Kitten, Astral Kitsune, Vanishing Act |
| Boost X | +X Power for as long as the monster lives; adds up | Fern Stag, Rich Soil |
| Surge X | +X Power until the end of the turn; adds up | Matchbox Mimic, Overheat |
| Weaken X | -X Power for as long as the monster lives; without Power left it's destroyed | Juicebox Bat, Dim the Lights |
| Armor X | Takes the next X damage in the monster's place and is used up by it; adds up, stays until then; no help against Destroy or Weaken | Walnut Shell, Origami Crane |
| Daze | Deals no damage in clashes until the end of this turn; still takes it | Brain Freeze, Whiteout |
| Encore | What follows happens if you've played another Trick this turn, before this one or after it on the chain | Hot Sauce, Note to Self |
| Pin | Can't move until its owner's next turn is over | Hush |
| Ready | Can move again this turn; doesn't undo Pin | Second Wind |
| Action | Click the monster, who wears the Gear, or the Dock Gear to pay the price and use it, once per turn | Lighter Gecko, Travel Mug, Starlight Mortar |
| Equip | Pay this price on your turn (outside a showdown) to attach an unattached Equipment from your dock to one of your monsters | Rocket Kettle, Horizon's Edge |
| Exhaust | Part of a price: can't move any more this turn | Ember Archer |
| Sacrifice | Part of a price: the monster is destroyed first | Count Vole |

- Ambush, Drift, Warp, Grow, Shell, Formation, Resonance, Legacy, Shield and Stealth are abilities: a monster has them itself or from its Gear. The same one twice doesn't add up, the higher number counts.
- A new keyword needs a mechanic that at least two cards share, or will. One card's own effect stays text.
- Reserved for when a card needs them: Guard, Rally, Overrun, Cloak, Anchor, Salvage X. Use those names and meanings.

**Triggers**: every other effect is written as **when: what**, and the *when* is always one of the names in `TRIGGERS` (`src/shared/cards.ts`). The card prints it in lamp color before the effect, hovering a card explains it, and its name (or the keyword's) floats over a monster when it fires.

| Trigger | Fires | Used by |
|---|---|---|
| On Play | once, as the card is played | every Trick, Cinder Chick, Espresso Cat, Kettle Hound; Ambush works then too |
| Start of Turn | start of its owner's turn | Grow |
| On Move | each time its owner moves it, to a moon or back to the dock; being sent away by a Trick doesn't count | Space Unicorn: draw 1 card |
| On Showdown | as a showdown begins on a moon, on either player's turn, before On Attack | Moon-Worm |
| On Attack | as it moves onto a moon with enemies, before anyone can respond | Oven Golem: 2 damage to the enemy that arrived first. Croissant Ram: Surge 2 |
| On Capture | it's on a moon as its owner captures it | Storm Jelly: draw 1 card. Fern Stag: Boost 1 |
| On Trick | each time its owner plays a Trick, before that does anything | Boba Wisp, Lightbulb Shrimp, Library Kraken |
| On Reaction | each time its owner plays a Trick in a showdown, on either player's turn, before that does anything | Origami Crane, Witch Hat |
| On Recycle | each time its owner pays Power for another card or its Action, before that does anything | Drill Mole, Salsa Hyena, Prism Turtle, Scarecrow Keeper, Quill Hedgehog |
| On Kill | it's still standing after a clash that destroyed an enemy, once per clash, on either turn | Grill Boar, Caldera Bull, Solar Rhino |
| On Death | it's destroyed or its Power is used up, on either turn | Night Owl: draw 1 card. Thornling, Shadeling, Torte Colossus |
| On Bounty | each time its owner collects a Bounty, on either player's turn | Kai Redwood, Vincent Noir, Alexander Cross |
| On Loss | another of its owner's monsters is destroyed | Umbra Cat, Trashcan Raccoon |
| End of Turn | end of its owner's turn, after captures | Sprinkler Axolotl, Mushroom Queen |
| On a Moon | lasting: while it stands on one | Hedgehog Marshal, Great Grove Bear |
| While Worn | lasting: on the monster wearing it | Equipment |
| In Dock | lasting: while this Gear stands in your dock | Tide Beacon, Moonvine Trellis, Hollow Reliquary |

New ones follow the same pattern, like On Damage.

Effect wording: start with a verb (Deal, Destroy, Draw, Give, Pin, Ready, Send, Flip, Put, Return, Take, Swap, Gain), say how many as a digit ("Deal 3 damage to 1 enemy."), and use "all" for everyone. New cards reuse these keywords, triggers and words. A card without a keyword or an effect fails a test.

**Café cards** belong to no planet and go with every deck, on top of the two planet colors:
- **The café's own monsters** (common): everyone has two of each from the start and no booster holds them. They have no color, so they share: small gifts to whoever is with them, which go with any deck.
  - Espresso Cat (cost 3, Power 3): On Play: Surge 2 for your strongest other monster.
  - Kettle Hound (4, 4): On Play: Boost 1 for your weakest other monster.
  - Croissant Ram (6, 6): On Attack: Surge 2 for itself.
  - Torte Colossus (7, 7): On Death: Boost 1 for all of yours, a slice for everyone.
- **Stacked Coffee** (rare Trick, cost 1, the lowest cost there is): look at the top 3 cards of your deck, keep 1, the others go to the bottom. Only you see them. Nothing else can be done until you pick; if time runs out you keep the top one.
- **Dark Space Lotus** (super rare Trick, cost 3): flip 2 extra energy cards. Their energy comes from your next turn on, unlike Moonbloom's. Bots never have it.
- **Horizon's Edge** (super rare Gear, cost 9) and **Thunder Bolt** (super rare Showdown Trick, cost 5), both 7th century: see there. Bots never have them.
- **Dose of Insanity** (super rare Showdown Trick, cost 3, 4th century): Surge 4 and Weaken 1 for 1 of your monsters, Ready it, draw 1 card. One wild turn and a hangover: a monster with 1 Power doesn't survive it. It lets a monster attack on the turn it's played, or again after a won clash, and replaces itself, so it's never a dead card in any deck. Bots never have it.

The full decks of bots and balance runs are 25 random cards of two planets and Stacked Coffee, never super rares, at most two copies of each, on a curve of costs and with up to 6 Tricks and Gear where possible (`buildDeck`).

Also in: bot, rematch button (the other player starts) and a 3-second finisher. Target match length is under 10 minutes; balance simulations use 1v1 (`npx tsx scripts/balance.ts`, with `<games> <card id> [cost]` for what one card is worth, and with `<games> cards` for all of them).

**Deathskull in Space Wood's entrance**: for 3 seconds the table turns red, bare trees grow around it, and a great skull rises before a dying sun. It roars, and a swarm of 42 skulls pours out of its mouth, circles the table and dives at every enemy. Damage, numbers and deaths show as the swarm lands, about 1.5 to 2 seconds in; the server doesn't wait for it, and both players can go on. The rest of the swarm flies into the monster itself, which five small skulls keep circling. It's in `src/client/swarm.ts`.

**Deny resolving**: a barrier of emerald hexagons goes up before the enemy, three spells break on it, it shatters, and a bolt jumps from it to the monster, which turns to light from the top down. The damage shows as the bolt lands, 0.74 seconds in. It's in `src/client/denial.ts`.

**Horizon's Edge striking**: a black hole opens behind the enemies there and pulls the light out of the air, a cut goes through them all, splitting into colors, and the hole falls in on itself. The damage shows as the cut goes through, half a second in. It's in `src/client/severing.ts`.

**Thunder Bolt striking**: the table goes dark, and light from everywhere runs together on the enemy. For a moment only one point of light is left. Then lightning as wide as the monster comes down in two drawn frames, black on light and light on black, with lines rushing in from the edges of the screen. It strikes twice more, waves run out over the table and the ground stays cracked and glowing. The damage shows as it lands, 0.8 seconds in. With reduced motion there are no flashes and only one strike. It's one shader on one square, in `src/client/thunder.ts`.

![Thunder Bolt lands](Documentation/ArtDirection/images/century-7-thunder.webp)

**Every Trick and Gear** has an effect on the table as it takes effect, made of what its planet is made of: flames, ice, leaves or stars. The rarer the card, the more there is to see:
- **Common:** one short gesture of about half a second that shows what the card does, as a burst, rain, plates closing or leaves winding up. Arrows and the like come from the effect itself, the same for all cards.
- **Uncommon:** two beats. The planet's sign draws itself on the table, the thing on the card appears, and the gesture follows, larger and with a small shake.
- **Rare:** a small scene of its own. Total Eclipse hangs a black sun over a dark table, Shell Game shuffles three barrels, Grand Finale fires rockets from your side.
- **Super rare:** about two seconds that light up the whole table. Dark Space Lotus opens on a golden mandala, Dose of Insanity turns the table into a spiral, and Horizon's Edge falls from the sky.
- **Gear** comes down, clicks on and turns into light. The rare ones flare up again when their wearer attacks.
- Showdown Tricks show theirs as they leave the chain, not when they're played, and those that fizzle show nothing. The effects never hold up the game or cover its numbers. For people whose system asks for less motion they are only a sign of light that comes and goes.

![Rare Tricks and Gear take effect](Documentation/ArtDirection/images/spells.webp)

**What's in the enemy's hand**: their cards hang from the top of the screen beside their name, as a fan of backs with the number on it. Cards they draw fly in from their deck, and cards they play fly out to the table. Spectators see it for who's on top.

**The play log** is a small list at the right with what was played in this match, the latest on top: a round look at the card and its name, in the color of who played it. A card before the name is a card played, an arrow an Action, and a name that's crossed out lost its target. Point at one, or tap it, to read the card, with who played it, in which round and on whom. It's in the room's state (`plays`), so it's still there after a reload and for spectators.

**Damage feedback**, all on the client and stronger for bigger hits:
- In a clash both sides lean back, dash and touch as the damage lands. A short hit stop holds that moment.
- Whoever is hit flashes white, is knocked back and trembles, with sparks and a ring of light. Its Power number, the moon and its label, the monsters around it, the café mugs and the camera shake along.
- Damage numbers pop, larger for more damage and lamp-colored when they destroy. A destroyed monster swells and flickers for a moment, then bursts in its planet's color.
- Then the clash's winners hop and a banner says who won. Shaking is much weaker for people whose system asks for less motion.

## Later, in order
1. ELO, shown with each guest's name in the café. Bot games don't change it.
2. More super rares: something to collect once everything else is complete. The flagships' second pictures were the first that are only cosmetic.
3. Team tables, 2v2 to 4v4, with teams acting together.

## Interface rules
- Every screen has one clear primary action: the filled lamp-colored button (Play or what's next to you in the café, Buy, End turn or Pass, Rematch, Done). Everything else is a quiet outlined button.
- Rules live in tooltips (hover a planet, the score, energy, End turn or "?"). With a finger they show while you hold it, and a tap on the score, energy or "?" leaves them open until the next tap. On screen there's at most one short line saying what to do next.
- Yours is always teal and at the bottom, theirs always pink and at the top. A lamp-colored base means "you can move this".
- On cards, the energy cost is top left with a colored planet under it for each Power it costs, and Power top right (on Gear, the Power it adds; on Tricks, a bolt or a clock for when they can be played), so both show in the hand. The set's symbol is at the bottom left.
- When something isn't allowed, say why in a few words.

## Art direction

**Style:** Neon Cosmic Fantasy: a painted world in deep space, with dark carved stone, wild creatures and neon that is always a light source. Creatures are cut into broad flat planes with crisp edges and look painted; the mesh itself never shows. `Documentation/ArtDirection/` says how all of it is made; start with its README before making or changing art.

**Card backs** keep the crescent and its small moon in the middle. Only the trim changes with the player or booster. Three alternate prints can be tried for a whole session by opening the game with `?back=meridian` (brass compass), `?back=tide` (silver currents) or `?back=vesper` (copper sunset). The choice is local to that page. Without it the original violet print stays in use.

**Palette:** two thirds dark: void `#11111F`, deep space `#211B35`, plum `#392444`; a quarter in between: nebula `#71365E` and the creatures; a tenth neon: pink `#FF4FAD`, cyan `#40E5D0`, violet `#A66BFF`, amber `#FFB45E`. Text `#F6EFFF`, in Alegreya Sans. Planets: `#FF5A3C`, `#4DA3FF`, `#5FD068`, `#9B6BFF`.

**Shape and scale:** Table 4 × 2.6 units, moons 0.6 wide, cards 0.36 × 0.5. Monsters stand 0.3 to 0.6 tall by cost, each with one clear silhouette. They may be wild, funny, cute or cool science fiction, as long as they fit this world. No brows, lids or hoods added to look angry. Nothing floats around them: rings, bubbles and sparks there always mean something in the game. Power floats above them in large digits.

**Guests** are the one exception to flat planes and crisp edges: collectible vinyl toys, soft, round and smooth, 2.35 heads tall, with large oval eyes, thick loose clothes and far too large shoes, so people stand out from the world around them. No blush on their cheeks. `Documentation/AvatarArt/` has their art direction and says how to make something new to wear.

**The people of Neon Outlaws** (8th century) are the other exception, because a hewn stone can't have a human face. They're adults of about 7 heads: smooth underneath, with hard painted planes, dark clothes and armor, and one strong accent in their planet's color that also lights them from behind. Rebels, mercenaries and soldiers first, the west only as a spice: three of them wear a hat. Faces have brows and lids, and super rares may have a small light close to the body, never like a Shield bubble or the ring of a Gear. `Documentation/CreatureArt/PEOPLE_PIPELINE.md` says how they're made, `Documentation/Expansions/NeonOutlaws/LOOKS.md` who they are.

**The peoples of Echoes of Eternity** (9th century) are made the same way, but each comes from somewhere: cut, material and equipment say which of six worlds, before the color of the card does. `Documentation/Expansions/EchoesOfEternity/WORLD.md` has their colors, signs and what they never wear.

**Café floor:** guests stand about 1 unit tall, and are recognized by their outline from across the room. 40° down, following your guest, with a teal ring under it. What you can use gets a lamp-colored ring.

**Light and camera (match):** A cool lamp overhead, pink light from the left and cyan from the right on every edge. The table is an arena of hewn stones with straight, uneven edges, painted like the creatures, with a ring of wedges around each moon. It floats among faceted rocks and crystals, with your edge cyan and theirs pink, before a nebula and the orbited planet's bright rings. Fixed camera, 50° down, 40° field of view. The finisher swings low, freezes the winning monster in speed lines, then bursts the moon in its color.

**Assets:** Every creature, and every object on a Trick, Gear or energy card, is modelled in Blender by a script of its own (`scripts/creatures/roster/`, `objects/`) from a few large flat planes, with light and brushwork painted into the surface. It has to look good as bare clay, before any paint. `Documentation/CreatureArt/README.md` says how; Storm Jelly, Rocket Kettle and Telescope Heron are the measure for all others. Every card is a painting of the same model at home on its planet, made by `npm run art:cards`. The world behind it is built and painted the same way and gets richer by rarity, so commons read clearly: a floor and two stones for commons, things from the planet at the sides for uncommons, a big world, glowing crystals and faint foil for rares. The figure is always what you read first. Only the three cards after existing pictures are drawn stroke by stroke, so people recognize them. Cards get fancier by rarity: commons are plain, with just a black border and a picture that ends in a straight line above the text; uncommons get a silver line, and their picture fades into the text; on rares it goes on behind the text, nearly full art. The set's symbol goes from one flat color to shining foil. All text on a card is aligned left, and under the name is only its type: the planet shows in its colors. No dots as separators in any of the game's texts. Rares are holo windows (below). Super rares have animated edge-to-edge art and fine gold lines instead of a frame (Deny's are emerald, alternate Gasha's violet). Wear and the cases of graded cards are drawn over all of them (`src/client/wear.ts`). Wear should look like it happened to real printed card, not like shapes on top: a shader frays its borders down to paper fibers, gives every scratch and fold a lit and a shadowed side, and lets scratches on rares catch the light. Coffee soaks in: a crooked, broken print of a cup with a puddle beside it, dark where it dried, with the picture showing through and bare paper around it stained brown. The moons, mugs and ships are simple parts melted together (`src/client/parts.ts`, `cafeParts.ts`, `scripts/art/sculpt.ts`).

**Rare cards**: each is a window into its own small world, with a shader of its own (`src/client/foil.ts`).
- The card leans in perspective with the mouse and sways a little by itself, less for people whose system asks for less motion. Touchscreens only get the sway.
- Layers lie at real depths: a world behind the frame, the monster or picture standing in front of it, sparks or petals floating toward you. Monsters really turn as the card leans.
- Foil on top, with a pattern that belongs to the card, lights up by angle. The text stays calm and readable.
- Commons and uncommons stay flat, so a rare stands out in the hand.

| Card | World | Foil |
|---|---|---|
| Kiln Drake | inside a furnace | dragon scales |
| Lava Spill | cracked rock over deep lava | shimmering stones |
| Tempest Leviathan | waves in a storm, with lightning | water ripples |
| Second Wind | a tunnel of wind | swirling lines |
| Dying Starlight | shells of gas flying off a bursting star | four-pointed glints |
| Canopy Titan | a deep forest with sunbeams | leaves |
| Moonbloom | petals behind petals | lace |
| Eclipse Tortoise | a black sun and its corona | hexagon shield |
| Long Shadow | a canyon of obsidian shards | cut glass |
| Comet Phoenix | comets falling past | feathers |
| Solar Rhino | the sun over a burnt plain | cut rays |
| Library Kraken | bookshelves under the sea | curling lines of ink |
| Orbit Swap | moons on crossing orbits | circles around two middles |
| Mushroom Queen | a wood of glowing mushrooms | spots |
| Great Grove Bear | pines under northern lights | rings of wood |
| Moonlit Invitation | arches leading to the moon | damask |
| Nebula Ferryman | a river that mirrors a nebula | moonlight on water |
| Nova Wyvern | fire thrown off by a new star | wing leather |
| Chain Reaction | blasts setting each other off | links of a chain |
| Gravity Manta | space bent into a funnel | lines of force |
| Null Signal | noisy waves that go flat at an edge | blocks of code |
| Grandmother Oak | a hollow tree, seen from inside | bark |
| Overbloom | a flower that never stops opening | spirals of seeds |
| Midnight Empress | silk curtains before the stars | a moth's wing |
| Total Eclipse | the moon's shadow over clouds | phases of the moon |
| Stacked Coffee | cream turning into a galaxy | record grooves and glitter |
| Dark Space Lotus (super rare) | a black hole bending the stars, lotuses of light opening out of it, a lotus of black glass in front | a mandala in gold lines, splitting light and crushed glass |
| Deathskull in Space Wood (super rare), after a painting | a painted wood under a burning sky torn open to the stars, eyes blinking between the trees; in front a black skull drawn in strokes of bone, and small skulls flying out of the card. Branches and fire grow in from its gold lines, and all of it beats like a heart | a swarm of skulls, cracks of light and crushed glass |
| Deny (super rare), after a picture | spells of blue light breaking on an emerald barrier, a nebula and three moons; in front an astronaut with a smirk holds up a large palm. Instead of gold it has a frame of cut emerald and neon, with a charge running around it | hexagons that light up from where the barrier is struck, and two sweeps of light, emerald and rainbow |
| Dose of Insanity (super rare), after a painting | a cave whose painted ceiling melts, lightning and a sea of curls; in front a hand pours a pink potion into a giant's pointed head, who screams and cries gold | a hypnotic spiral and crushed glass |
| Enkai, the Comet Ronin | comets falling past him with tails of fire | cuts of a sword |
| Tsurumi, Crane Kunoichi | feathers of light sinking through a blue shaft | rows of feathers |
| Midori, the Dreaming Kirin | a garden at night in a dream, with fireflies and a second moon | blossoms |
| Gasha, the Hollow Shogun | banners of armies that are gone, and their souls going up | plates of armor, laced together |
| Duel at Dawn | the sun coming up behind the grass, ray by ray | cuts in two directions, one for each school |
| Thousand Cranes | all the other cranes | a sheet unfolded again, with its creases |
| Seedling Doubles | a whirl of leaves | leaves in pairs, of which only one shines |
| Final Bow | curtain behind curtain, and a light that looks for you | a rose in one line, with rays |
| Enkai (super rare) | he takes his tea on a comet of ice, and a lotus of light opens behind him | a bubble as thin as light around him, and crushed glass in the color of embers |
| Tsurumi (super rare) | the moon behind her, wings of feathers, and the light her blades leave in the air | two crossed cuts that flash, and slivers of plasma flying past you |
| Midori (super rare) | awake, with a storm in the antlers that lights the clouds from within | scales of jade, with lightning jumping along the gaps |
| Gasha (super rare) | space goes round and into the star in his hands, until a beam comes out. Its lines are violet, with the horns of a helmet in the corners | lines of force that bend into the star, and shards |
| Hinoko, the Ember Mofu (super rare) | a bed of coals that glow up and die down, with embers rising | small flames |
| Koyuki, the Frost Mofu (super rare) | northern lights over snowy hills with firs, in falling snow | snow crystals and frost |
| Wakaba, the Meadow Mofu (super rare) | a meadow at night with fireflies and dandelion seeds under a crescent moon | clover |
| Kage, the Dusk Mofu (super rare) | an alley of paper lanterns as it gets dark | waves |
| Dr. Mofu (super rare) | his throne of broken moon rock in the eye of a storm, with a black moon whose cracks glow behind it, a void portal at his feet, and clouds that turn around it with lightning in them. Its lines are gold, and between them a moon grows, is full, and goes again | an orrery of three moons, and lightning that forks in from the corners as the card leans |
| Chubei, the Mofu Herder (super rare) | his flock hops home over the hills at night, one color for each planet, under a crescent like the one on his crook | curls of wool |
| Horizon's Edge (super rare) | a black hole bends the sky around the blade, and the blade has cut the sky open. Its frame is a thin orbit with small worlds on it, bent where the cut leaves the card | rings crowding towards the hole, and broken glass along the cut, each piece a prism |
| Thunder Bolt (super rare) | the drums of a thunder god under their cloud, and the storm they called goes on behind them, lit from within by its lightning | the branches lightning burns into glass, with a charge running out along them |

The 9th century's surface is the pattern of the people a card belongs to, the same on all of theirs: rays, facets, hexagons, constellations, waves or plans. The Moon-Worm belongs to none, and has bite marks in rows. Its super rares share a frame, a string of small worlds. They're in `src/client/foilNinth.ts`.

| 9th century | Behind it |
|---|---|
| Seraphon | strokes of his blade hang in the air under two suns |
| Maeryn | the storm she was born in, with splinters of glass and lightning |
| General Mordek | the hammers of a forge, in step |
| Elyssara | hours other people have lost, each with the sky it had |
| Prince Vaelor | the tide standing up behind him, wave behind wave |
| The Hollow Pilgrim | one door behind the other, and light in the last |
| Leviathan-Class Worldship | light from far above, and its own kind passing below |
| Vorkath Siege Monastery | its order walking behind it, candle after candle |
| The Interstellar Caravan | the road, with the lanterns of those ahead |
| The Last Cartographer | a map that draws itself and wipes out what is gone |
| The Sunless Coronation | two suns gone black, and a crown of what's left of their light |
| Awakening of the Vault | rings of stone that turn a step at a time |
| Crown of Ancestral Echoes | rings that never touch, and all who wore them |
| Heart of the First Mountain | crystal that lights up with every beat |
| Aurelia (super rare) | two suns around each other |
| Rhakar (super rare) | dunes behind dunes, and cities that walk |
| Veyra (super rare) | a reactor with six arms and as many wheels |
| Caelion (super rare) | a thousand voices, each a ring in the dark |
| Nymara (super rare) | the abyss, with lights on long threads |
| Moon-Worm (super rare) | the tunnel it ate through a moon, with the sky and a crescent at its end |
| The Cathedral of Falling Stars (super rare) | a window as wide as the sky |
| Kharuun's Living Horizon (super rare) | land in layers that move, and an eye |
| The Eighth Architect (super rare) | seven around a hole in the sky, and an empty place |
| Aeternum (super rare) | all worlds it ever passed, smaller and smaller |
