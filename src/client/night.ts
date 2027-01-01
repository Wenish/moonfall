import { Container, Graphics } from "pixi.js";
import { CARDS, PLANETS, effectText } from "../shared/cards.js";
import { CHARMS } from "../shared/charms.js";
import { DARES, dareText, type Dared } from "../shared/dares.js";
import { SPIRITS } from "../shared/spirits.js";
import { ENCOUNTERS, effectWords, type Effect } from "../shared/encounters.js";
import { ENGRAVINGS, canEngrave, engravingText, markOf } from "../shared/engravings.js";
import { FOES } from "../shared/foes.js";
import { CLEAN, LEAST_CARDS, LEVEL_RULES, SKIP_DUST, campfireLight, forBoth, goalOf, rerollPrice, rulesOf, whyNotChoice, type NightReward, type Run, type RunView, type Task } from "../shared/night.js";
import { THEMES } from "../shared/themes.js";
import { CARD_HEIGHT, type CardArt } from "./cardArt.js";
import { charmBadge, drawFlame, drawLantern, plane, rimOf } from "./charmIcons.js";
import { readLook } from "../shared/grading.js";
import { engravingSign } from "./engravingSigns.js";
import { drawPlanet } from "./menu.js";
import { createNightCrew } from "./nightCrew.js";
import { createNightMap, foePortrait, roundPortrait } from "./nightMap.js";
import { createNightOffers, type Form, type Item, type Offer } from "./nightOffers.js";
import { shapeOf, touchZoom } from "./screen.js";
import { COLORS, label, term } from "./theme.js";
import { Button, soundButton, type Tooltip } from "./widgets.js";

export interface NightActions {
  travel(lane: number): void;
  decide(pick: number, what?: string): void;
  leave(): void;
  sound(): void;
  /** What's picked and not taken yet, for whoever looks on. */
  look(key: string): void;
  /** Something the other of two did. */
  tell(text: string): void;
  /** The fight begins, or goes on after a look at the deck. */
  begin(): void;
}

const plain = (id: string) => effectText(CHARMS[id].text);
/** For the tooltip of a charm, anywhere. */
export const charmTip = (id: string) => ({ title: CHARMS[id].name, text: plain(id) });

/** A bar of Light with a lantern before it, or without a width only the lantern. Around the lantern's middle at (0, 0). */
export function drawLight(g: Graphics, light: number, most: number, width: number): Graphics {
  g.clear();
  const part = Math.max(0, Math.min(1, light / most));
  g.circle(0, 0, 24).fill({ color: COLORS.lamp, alpha: 0.05 + 0.16 * part }).circle(0, 0, 17).fill({ color: COLORS.lamp, alpha: 0.05 + 0.18 * part });
  drawLantern(g, part > 0.3 ? [0xffe2b0, 0xffb45e, 0xb4643a] : part > 0 ? [0xffb29a, 0xb4643a, 0x5a3440] : [0x7d74a6, 0x463f68, 0x2a2440]);
  if (!width) { return g; }
  g.roundRect(24, 8, width, 8, 4).fill(COLORS.off);
  if (part > 0) { g.roundRect(24, 8, Math.max(8, width * part), 8, 4).fill(part > 0.3 ? COLORS.lamp : COLORS.danger); }
  return g;
}
export const drawDust = (g: Graphics, x: number, y: number, r: number) => g.star(x, y, 4, r * 1.35, r * 0.5).fill(0xfff1cf).star(x + r * 0.9, y - r * 0.8, 4, r * 0.55, r * 0.2).fill(COLORS.violet);

const TOP = 66, TOP_TALL = 116;
/** What the two of a run do stands below that, smaller on a phone on its side. */
const CREW = 44, CREW_FLAT = 36;

/** The Long Night between its fights: the map, what there is to decide, and the end. In a fight only the enemy is introduced. */
export function createNight(art: CardArt, tooltip: Tooltip, actions: NightActions) {
  const root = new Container({ visible: false }), dark = new Graphics({ eventMode: "static" }), strip = new Container(), stripBack = new Graphics(), lantern = new Graphics(), signs = new Graphics(), charms = new Container();
  const map = createNightMap(art, tooltip, actions.travel, () => watch()), crew = createNightCrew();
  const offers = createNightOffers(art, (key) => { if (view?.task && !view.over && !watching() && !looking && !removing && !fighting) { actions.look(key); } });
  const light = label("", 21, { fontWeight: "900", fill: COLORS.lamp }), dust = label("", 21, { fontWeight: "900" }), level = label("", 16, { fill: COLORS.muted });
  const lightSpot = new Container(), dustSpot = new Container();
  for (const [spot, w] of [[lightSpot, 150], [dustSpot, 76]] as const) { spot.addChild(new Graphics().rect(0, -26, w, 52).fill({ color: 0xffffff, alpha: 0.001 })); }
  tooltip.attach(lightSpot, () => ({ title: "Light", text: "Every point an enemy scores takes 1 Light. It doesn't come back by itself: rest at campfires. When it's gone, the run is over." }), true);
  tooltip.attach(dustSpot, () => ({ title: "Stardust", text: "Enemies leave it behind. Traders take it for cards and charms. It's only good for this run." }), true);
  tooltip.attach(level, () => view?.level ? { title: `Level ${view.level}`, text: LEVEL_RULES.slice(0, view.level).map((rule) => `- ${rule}`).join("\n"), width: 420 } : null, true);
  const deck = new Button("Deck", 96, 42, "quiet", () => { looking = !looking; arrange(); });
  const sound = soundButton(42, actions.sound);
  let armed = 0;
  const leave = new Button("Leave", 88, 42, "quiet", () => { if (armed > 0 || view?.seat === -1) { armed = 0; actions.leave(); } else { armed = 3; leave.set("Sure?"); } });
  tooltip.attach(leave, () => view?.seat === -1 ? { title: "Stop watching", text: "Back to the café. The run goes on without you." } : view?.crew.length > 1 ? { title: "Leave", text: "Back to the café. You both can go on from here, but each of you alone." } : { title: "Leave", text: "Back to the café. Your run waits for you at the airlock, right where you are." });
  strip.addChild(stripBack, lantern, signs, light, dust, level, lightSpot, dustSpot, charms, deck, sound, leave, crew.root);
  root.addChild(dark, map.root, offers.root, strip);

  let view: RunView | null = null, fighting = false, met = "", form: Form = "wide", size = { width: 1280, height: 720 }, charmsShown = "";
  /** Looking through the deck, taking a card out at the trader's, and what the last fight brought. */
  let looking = false, removing = false, news: { title: string; note: string; bonus: string } | null = null, beaten = "", dustBefore = 0;
  /** `show()` was asked for. The run can come a moment later. */
  let shown = false;
  /** What's special about the coins of the last fight, and how many cards are still in the deck during one. */
  let bonus = "", inDeck = 0;
  /** Whose things the panel shows: for two it can be the other one's. Whether that was opened or closed by hand, and what each of them has picked there. */
  let seen = 0, peek: "" | "open" | "closed" = "", eyes: string[] = [];

  const me = () => view.crew[seen], watching = () => view.seat === -1, theirName = () => view.names[seen] || "They";
  /** What's shown is someone else's. */
  const reading = () => view.seat !== seen;
  /** What the other of two has before them, while there's nothing to do oneself. */
  const beside = () => (view.seat === -1 || view.crew.length < 2 || view.task || view.over ? null : view.crew[1 - view.seat].doing);
  const peeking = () => { const task = beside(); return !!task && (peek === "open" || (!peek && forBoth(task))); };
  const crewHeight = () => (!view || view.crew.length < 2 || view.over ? 0 : form === "flat" ? CREW_FLAT : CREW);
  const top = () => (form === "tall" ? TOP_TALL : TOP) + crewHeight();
  /** For what one of two picks for both. */
  const shared = () => (view.crew.length < 2 ? "" : watching() ? " It's for both of them." : reading() ? " It's for both of you." : " You pick for both of you.");
  /** The cards of the deck, each once. `pick` is told the place of one of them. */
  function deckItems(take: string, pick: (index: number) => void, blocked: (card: string) => string | null = () => null): Item[] {
    const { deck, own } = me(), order = ["monster", "trick", "gear"];
    return [...new Set(deck)].sort((a, b) => order.indexOf(CARDS[a].type) - order.indexOf(CARDS[b].type) || CARDS[a].cost - CARDS[b].cost || a.localeCompare(b)).map((card) => {
      const count = deck.filter((other) => other === card).length;
      return { key: card, card, look: own?.card === card ? own.look : "", mark: markOf(me(), card), tag: count > 1 ? `×${count}` : " ", blocked: blocked(card), take, pick: () => pick(deck.indexOf(card)) };
    });
  }
  const cannotEngrave = (card: string) => (canEngrave(me(), card) ? null : `${ENGRAVINGS[markOf(me(), card)].name} already`);
  /** A card of theirs over an offer, as it looks. */
  const portrait = (card: string, height: number) => ({ height, make: () => { const view = art.view(card, readLook(me().own?.card === card ? me().own.look : "")), node = new Container(); view.scale.set(height / CARD_HEIGHT); node.addChild(view); return node; } });
  /** The two best cards of a first deck, apart from the one they brought: every run begins with others. The star is its last one. */
  const stars = () => {
    const { deck, own } = me(), names = [...new Set(deck)].filter((card) => card !== own?.card && ["rare", "super"].includes(CARDS[card].rarity)).slice(-2).map((card) => CARDS[card].name);
    return names.join(" and ") || "ten cards";
  };
  const none = (text: string) => ({ text, press: () => actions.decide(-1) });
  /** Other cards or goods, for stardust. */
  const again = (text: string) => { const price = rerollPrice(me(), view.charms); return { text: price ? `${text} for ${price}` : `${text} for free`, press: () => actions.decide(0, "reroll"), enabled: me().dust >= price }; };

  function offerFor(task: Task): Offer {
    // what the last fight brought is one's own
    const fresh = reading() && !watching() ? null : news;
    if (task.kind === "cards") {
      return { title: fresh ? fresh.title : "Pick a card", note: fresh ? `${fresh.note}${fresh.bonus}${watching() ? "" : ` Pick a card for your deck.${task.fits ? ` The first one fits your ${THEMES[task.fits]}.` : ""}`}` : reading() ? "It goes in their deck for this run." : "It goes in your deck for this run.", items: task.cards.map((card, i) => ({ key: `${i} ${card}`, card, take: `Take ${CARDS[card].name}`, pick: () => actions.decide(i) })), main: { text: "Pick a card" }, none: none(task.from ? `None, +${SKIP_DUST} stardust` : "None of them"), ...(task.from ? { again: again("Other cards") } : {}) };
    }
    if (task.kind === "dare") { return dareOffer(task.foe, task.dares); }
    if (task.kind === "charm") {
      if (task.charms.length === 1) { const [id] = task.charms; return { title: reading() ? "They found a charm" : "You found a charm", ...(shared() ? { note: shared().trim() } : {}), picture: { make: () => charmBadge(id, 96), height: 96 }, story: `${CHARMS[id].name}\n${plain(id)}`, main: { text: "Take it", press: () => actions.decide(0) } }; }
      const first = !view.way.length && !view.stop && !view.won.fight, both = shared();
      return { title: first ? "Take a charm along" : "Pick a charm", note: (first ? `It works all night, in every fight.${both} ${reading() ? "Their" : "Your"} deck has ${stars()} tonight.` : `It lasts until the night is over.${both}`), items: task.charms.map((charm, i) => ({ key: charm, charm, take: `Take ${CHARMS[charm].name}`, pick: () => actions.decide(i) })), main: { text: "Pick a charm" }, ...(first ? { none: { text: "Your deck", press: () => { looking = true; arrange(); } } } : {}) };
    }
    if (task.kind === "spirit") {
      const { name, line, portrait: face } = SPIRITS[task.id];
      return { title: name, note: `“${line}”${form !== "flat" ? shared() : ""}`, picture: { make: () => roundPortrait(art, face, form === "flat" ? 40 : 58, rimOf("spirit-tide")), height: form === "flat" ? 80 : 116 },
        items: task.charms.map((charm, i) => ({ key: charm, charm, take: `Take ${CHARMS[charm].name}`, pick: () => actions.decide(i) })), main: { text: "Pick one" } };
    }
    if (task.kind === "planet") {
      const more = me().planets.length >= 2;
      return {
        title: more ? "A third planet?" : "A second planet",
        note: more ? "From now on you find its cards, too. Your energy deck makes room for every color your cards need." : "From now on you find its cards, too. Your deck keeps the one it has.",
        items: task.planets.map((planet, i) => ({ key: planet, planet, text: PLANETS[planet].style, take: `Pick ${PLANETS[planet].name}`, pick: () => actions.decide(i) })),
        ...(more ? { none: none("Stay with two") } : {}),
        main: { text: "Pick a planet" },
      };
    }
    if (task.kind === "deck") {
      const words = { remove: ["Take a card out", "It's gone for the rest of the run.", "Take it out"], polish: ["Engrave a card", `Next you pick what. It's on all copies of the card${view.crew.length > 1 ? ", your partner's too" : ""}, and each can have one engraving.`, "Engrave it"], copy: ["Copy a card", "You get one more of it.", "Copy it"] }[task.what];
      return { title: words[0], note: words[1], shelves: true, items: deckItems(words[2], (index) => actions.decide(index), task.what === "polish" ? cannotEngrave : task.what === "remove" && me().deck.length <= LEAST_CARDS ? () => `A deck keeps at least ${LEAST_CARDS} cards` : undefined), none: none("Not now") };
    }
    if (task.kind === "engrave") {
      const { card, options } = task, copies = me().deck.filter((other) => other === card).length;
      return {
        title: `Engrave ${CARDS[card].name}`, note: copies > 1 ? `It goes on all ${copies} copies, for the rest of the run.` : "For the rest of the run.", picture: portrait(card, form === "flat" ? 150 : 210),
        items: options.map((id, i) => ({ key: id, title: ENGRAVINGS[id].name, text: effectText(engravingText(id, card), term), sign: () => { const node = new Container(); node.addChild(engravingSign(id, 80)); return node; }, take: `Make it ${ENGRAVINGS[id].name.toLowerCase()}`, pick: () => actions.decide(i) })),
        none: none("Another card"), main: { text: "Pick one" },
      };
    }
    if (task.kind === "campfire") {
      const warm = campfireLight(view as unknown as Run), back = Math.min(view.most - view.light, Math.ceil(warm / view.crew.length)), flame = (paint: (g: Graphics) => void) => () => { const g = new Graphics(), node = new Container(); paint(g); g.scale.set(2.6); node.addChild(g); return node; };
      return { title: "A campfire", note: "Time for one thing before you go on.", items: [
        { key: "rest", title: "Rest", text: back ? `Get ${back} Light back.` : warm ? "Your lantern is full already." : "This fire gives you no Light.", sign: flame((g) => { drawFlame(g, [0xffe2b0, 0xffb45e, 0xff5a3c], 0, 0, 1.05); }), take: back ? `Rest for ${back} Light` : "Rest anyway", pick: () => actions.decide(0) },
        { key: "polish", title: "Engrave a card", text: "Make 1 of your cards better, for the rest of the run.", sign: flame((g) => { plane(g, 0x7d74a6, -9, -12, 9, -12, 9, 13, -9, 13); plane(g, 0xb9b0dc, -9, -12, 1, -12, -3, 13, -9, 13); g.star(2, 0, 4, 11, 3.6).fill(0xfff1cf); }), take: "Engrave a card", blocked: me().deck.some((card) => canEngrave(me(), card)) ? null : "Everything is engraved already", pick: () => actions.decide(1) },
      ], main: { text: "Pick one" } };
    }
    if (task.kind === "encounter") {
      const { name, text, choices } = ENCOUNTERS[task.id];
      if (task.after !== undefined) { return { title: name, story: task.after, main: { text: "Go on", press: () => actions.decide(0) } }; }
      const words = (does: Effect) => effectWords(does) || "nothing";
      return { title: name, ...(shared() ? { note: shared().trim() } : {}), story: text, choices: choices.map((choice, i) => ({
        text: choice.label, pick: () => actions.decide(i), blocked: whyNotChoice(view, me().dust, choice.does) ?? (choice.else ? whyNotChoice(view, me().dust, choice.else) : null),
        note: choice.chance ? `${Math.round(choice.chance * 100)}%: ${words(choice.does)}, else ${words(choice.else)}` : effectWords(choice.does),
      })) };
    }
    if (removing && !reading()) {
      return { title: "Take a card out", note: `For ${task.remove} stardust. It's gone for the rest of the run.`, shelves: true, items: deckItems(`Take it out for ${task.remove}`, (index) => { removing = false; actions.decide(index, "remove"); }), none: { text: "Back", press: () => { removing = false; arrange(); } } };
    }
    const ware = ({ id, price, sold }: { id: string; price: number; sold: boolean }, i: number, what: "cards" | "charms"): Item[] => (sold ? [] : [{
      key: `${what} ${id}`, ...(what === "cards" ? { card: id } : { charm: id }), tag: String(price), take: `Buy for ${price} stardust`, pick: () => actions.decide(i, what),
      blocked: what === "charms" && view.charms.includes(id) ? "You have that already" : me().dust < price ? `${price - me().dust} stardust short` : null,
    }]);
    const small = me().deck.length <= LEAST_CARDS;
    return { title: "The trader", note: `“Everything's fresh. Well. Everything's here.” ${reading() ? "They" : "You"} have ${me().dust} stardust.`, shelves: true, items: [
      ...task.cards.flatMap((one, i) => ware(one, i, "cards")), ...task.charms.flatMap((one, i) => ware(one, i, "charms")),
      ...(task.removed ? [] : [{ key: "remove", title: "Take a card out", text: "A smaller deck brings its best cards sooner.", tag: String(task.remove), sign: scissors, take: `Pick one, for ${task.remove} stardust`, blocked: small ? `A deck keeps at least ${LEAST_CARDS} cards` : me().dust < task.remove ? `${task.remove - me().dust} stardust short` : null, pick: () => { removing = true; arrange(); } }]),
    ], none: none("Go on"), again: again("Other goods"), main: { text: "Nothing left" } };
  }
  function scissors() {
    const node = new Container(), g = new Graphics();
    g.poly([-22, -30, 14, -30, 14, 26, -22, 26]).fill(0x463f68).stroke({ width: 3, color: 0xb9b0dc });
    g.circle(20, 18, 19).fill(COLORS.panel).circle(20, 18, 16).fill(COLORS.danger).roundRect(11, 15, 18, 6, 2).fill(0xffffff);
    node.addChild(g);
    return node;
  }

  /** What was special about a fight that was won. */
  function lastWords(last: RunView["last"]): string {
    const { clean = false, dare = "", kept = false } = last ?? {};
    return `${clean ? ` A clean win: ${CLEAN.dust} of it for giving up ${CLEAN.points} point at most.` : ""}${dare ? kept ? " You kept your dare!" : ` You didn't keep your dare: -${DARES[dare].fine} Light.` : ""}`;
  }

  /** What a spectator sees of what there's to decide, or the other of two. */
  function lookAt({ none: _none, main: _main, again: _again, ...offer }: Offer, task: Task): Offer {
    return { ...offer, ...(watching() ? {} : { none: { text: "See the map", press: () => { peek = "closed"; arrange(); } } }), look: `${theirName()} ${task.kind === "trader" ? "looks around" : "decides"}…` };
  }

  const dareWords = (dared: Dared) => dareText(dared, view.crew.length);
  /** Who waits, and what they can dare. Nothing of it is known on the map. */
  function dareOffer(id: string, dares: Dared[]): Offer {
    const { story: _story, main: _main, ...offer } = foeOffer(id), run = view as unknown as Run;
    // the fight begins right away: they've seen who it is
    const face = (pick: number) => { met = key(); actions.decide(pick); };
    return {
      ...offer, story: `Score ${goalOf(run, id)} points to win. Each point they score takes 1 of your ${view.light} Light. Dare to make it harder?${shared()}`,
      rows: [...offer.rows, ...dares.flatMap(({ rule }) => (rule ? [{ badge: () => charmBadge(rule, 44), title: `${CHARMS[rule].name}, if you dare`, text: plain(rule) }] : []))],
      choices: dares.map((dared, i) => ({ text: dareWords(dared), note: effectWords(DARES[dared.id].reward), blocked: null as string | null, pick: () => face(i) })),
      main: { text: "Fight without a dare", press: () => face(-1) },
    };
  }
  function foeOffer(id = view.foe): Offer {
    const foe = FOES[id], run = view as unknown as Run, goal = goalOf(run, id);
    return {
      title: foe.name, note: `“${foe.line}”`, picture: { make: () => foePortrait(art, foe.id, 74), height: 148 },
      rows: rulesOf(run, foe).map((id) => ({ badge: () => charmBadge(id, 44), title: CHARMS[id].name, text: plain(id) })),
      story: `Score ${goal} points to win. Each point they score takes 1 of your ${view.light} Light.${view.dare ? `\nYou dared: ${dareWords(view.dare)}.` : ""}`,
      main: { text: "Fight", press: () => { met = key(); arrange(); actions.begin(); } },
    };
  }
  function endOffer(): Offer {
    const { won, over, coins, day, score } = view, count = (n: number, one: string, many: string) => (n ? [`${n} ${n === 1 ? one : many}`] : []);
    const list = [...count(won.fight, "fight", "fights"), ...count(won.elite, "strong enemy", "strong enemies"), ...count(won.boss, "boss", "bosses")];
    const audience = watching();
    const beat = list.length ? `${audience ? theirName() : "You"} won ${list.length > 1 ? `${list.slice(0, -1).join(", ")} and ${list.at(-1)}` : list[0]}` : "Not a single fight won this time";
    return {
      title: over === "won" ? "It's morning" : `${audience ? "The" : "Your"} light went out`, picture: { make: () => { const g = new Graphics(); drawLight(g, over === "won" ? 1 : 0, 1, 0); g.scale.set(3); const node = new Container(); node.addChild(g); return node; }, height: 110 },
      note: over === "won" ? `The moons are back, and so ${audience ? `is ${theirName()}` : "are you"}.` : beaten && FOES[beaten] ? `${FOES[beaten].name} was the last one ${audience ? "they" : "you"} met.` : undefined,
      story: `${beat}${coins ? `, for ${coins} coins` : ""}.${day ? `\n${audience ? "The" : "Your"} score: ${score}` : ""}${(news?.bonus || bonus) && !audience ? `\n${(news?.bonus || bonus).trim()}` : ""}`,
      main: { text: "Back to the café", press: actions.leave }, none: { text: audience ? "The deck" : "Your deck", press: () => { looking = true; arrange(); } },
    };
  }
  const key = () => `${view.stop}/${view.way.join("")}/${view.restarts}`;

  function drawStrip() {
    if (!view) { return; }
    const tall = form === "tall", { width } = size, { dust: have, planets, deck: cards } = view.crew[view.who];
    stripBack.clear().rect(0, 0, width, tall ? TOP_TALL : TOP).fill({ color: COLORS.panel, alpha: 0.94 }).rect(0, (tall ? TOP_TALL : TOP) - 1.5, width, 1.5).fill(COLORS.line);
    drawLight(lantern, view.light, view.most, 92);
    lantern.position.set(34, 34);
    light.text = `${view.light} / ${view.most}`;
    light.style.fill = view.light / view.most > 0.3 ? COLORS.lamp : COLORS.danger;
    light.position.set(58, 11);
    lightSpot.position.set(12, 33);
    signs.clear();
    drawDust(signs, 180, 33, 10);
    dust.text = String(have);
    dust.position.set(198, 20);
    dustSpot.position.set(166, 33);
    planets.forEach((id, i) => drawPlanet(signs, id, (tall ? 30 : 272) + i * 34, tall ? 88 : 33, 11, 1.6));
    const from = (tall ? 30 : 272) + planets.length * 34 + 6;
    level.text = view.day ? "Daily run" : view.level ? `Level ${view.level}` : "";
    level.position.set(from - 8, tall ? 77 : 22);
    const start = from + (level.text ? level.width + 14 : 4), end = tall ? width - 12 : width - 262, step = Math.min(40, (end - start - 30) / Math.max(1, view.charms.length - 1));
    if (charmsShown !== view.charms.join()) {
      charmsShown = view.charms.join();
      for (const child of charms.removeChildren()) { child.destroy({ children: true }); }
      for (const id of view.charms) { const badge = charmBadge(id, 35); tooltip.attach(badge, () => charmTip(id), true); charms.addChild(badge); }
    }
    charms.children.forEach((badge, i) => badge.position.set(start + 16 + i * step, tall ? 88 : 33));
    deck.set(looking ? "Close" : `Deck ${cards.length}`);
    deck.position.set(width - 244, 12);
    crew.set(view, width, crewHeight());
    crew.root.y = tall ? TOP_TALL : TOP;
    sound.position.set(width - 142, 12);
    leave.position.set(width - 94, 12);
  }

  function arrange() {
    if (!view) { return; }
    root.visible = true;
    const intro = fighting && !!view.foe && met !== key() && !watching(), task = view.task, close = () => { looking = false; arrange(); if (fighting) { actions.begin(); } };
    const theirs = !fighting && !looking && peeking();
    seen = theirs ? 1 - view.seat : view.who;
    strip.visible = map.root.visible = !fighting;
    offers.layout(size.width, size.height, fighting ? 0 : top(), form);
    dark.visible = !fighting;
    if (!fighting) { drawStrip(); map.set(view); layMap(); }
    if (intro) { offers.show(foeOffer()); }
    else if (looking) { offers.show({ title: watching() ? `${theirName()}'s deck` : "Your deck", note: `${me().deck.length} cards${fighting ? `, ${inDeck} still to draw` : ""}`, shelves: true, items: deckItems("Close", close), none: undefined }); }
    else if (fighting) { offers.hide(); root.visible = false; }
    else if (view.over) { offers.show(endOffer()); }
    else if (task || theirs) {
      const shows = task ?? beside();
      if (reading()) { offers.mark(eyes[seen] ?? "", theirName()); }
      offers.show(reading() ? lookAt(offerFor(shows), shows) : offerFor(shows));
    }
    else { offers.hide(); }
  }
  /** Looks at what the other of two has before them. */
  function watch() { peek = "open"; arrange(); }
  function layMap() {
    map.root.position.y = top();
    map.layout(size.width, size.height - top(), form === "tall");
  }

  return {
    root,
    isOpen: () => root.visible,
    /** How the run stands. */
    set(next: RunView) {
      // what a fight brought is seen from what changed
      if (view && view.foe && !next.foe) { news = { title: `${FOES[view.foe].name.replace(/,.*/, "")} ${/^The .*s$/.test(FOES[view.foe].name) ? "are" : "is"} beaten`, note: `+${next.coins - view.coins} coins, +${Math.max(0, next.crew[next.who].dust - dustBefore)} stardust.${lastWords(next.last)}`, bonus }; bonus = ""; }
      else if (view && next.way.length !== view.way.length) { news = null; }
      if (next.foe) { beaten = next.foe; }
      dustBefore = next.crew[next.who].dust;
      if (view && JSON.stringify(view.task) !== JSON.stringify(next.task)) { looking = false; if (next.task?.kind !== "trader") { removing = false; } offers.forget(); }
      const changed = next.crew.map(({ doing }, who) => JSON.stringify(doing) !== JSON.stringify(view?.crew[who]?.doing));
      changed.forEach((is, who) => { if (is) { eyes[who] = ""; } });
      if (view && next.crew.length > 1 && next.seat !== -1) {
        const other = 1 - next.seat, before = view.crew[other]?.doing, after = next.crew[other].doing;
        // what's for both opens by itself, and all else only when asked to
        if (changed[other] && (!after || forBoth(after) || (before && forBoth(before)))) { peek = ""; }
        const won = next.charms.find((id) => !view.charms.includes(id));
        if (won && before && changed[other] && !changed[next.seat] && !next.task) { actions.tell(`${next.names[other]} took ${CHARMS[won].name}`); }
      }
      view = next;
      if (shown) { arrange(); }
    },
    view: () => view,
    watch,
    /** What someone else has picked on their screen. */
    eyes(who: number, key: string) { eyes[who] = key; if (view && shown && offers.isOpen() && !looking && who === seen && reading()) { offers.mark(key, theirName()); } },
    /** Seconds two have left to agree where to go. */
    countdown(seconds: number) { map.countdown(seconds); },
    /** Between fights, or in one. */
    show(inFight: boolean) { if (shown && fighting === inFight) { return; } shown = true; fighting = inFight; looking = removing = false; arrange(); },
    /** Looks through the deck during a fight, with so many cards still in it. */
    browse(left: number) { inDeck = left; looking = true; arrange(); },
    /** Coins came, with what's special about them. */
    paid(rewards: NightReward[], order = "") {
      const first = rewards.find(({ firstBoss }) => firstBoss)?.firstBoss;
      const boosters = rewards.reduce((sum, { boosters: n }) => sum + n, 0);
      const pack = boosters === 1 ? " A free booster waits at the cashier." : boosters > 1 ? ` ${boosters} free boosters wait at the cashier.` : "";
      const more = `${first ? ` +${first} coins for your first boss today.` : ""}${pack}${order ? ` ${order}.` : ""}`;
      // it's saved while the end of the fight is still shown
      if (!more) { return; }
      if (news) { news.bonus = more; } else { bonus = more; }
      if (shown && (news || view?.over)) { arrange(); }
    },
    clear() { view = null; news = null; met = ""; shown = fighting = looking = removing = false; bonus = peek = ""; eyes = []; seen = 0; charmsShown = "?"; root.visible = false; offers.hide(); },
    /** The main thing to do, for Space. */
    press() { if (offers.isOpen()) { offers.press(); } else { map.press(); } },
    /** Closes what's open over the map or the fight. Says whether there was something. */
    escape() {
      if (!looking && !removing) {
        if (!view || fighting || !peeking()) { return false; }
        peek = "closed";
        arrange();
        return true;
      }
      looking = removing = false;
      arrange();
      if (fighting) { actions.begin(); }
      return true;
    },
    layout(width: number, height: number, scale: number) {
      const zoom = touchZoom(width, height, scale);
      form = shapeOf(width, height, scale);
      size = { width: width / zoom, height: height / zoom };
      root.scale.set(zoom);
      dark.clear().rect(0, 0, size.width, size.height).fill({ color: COLORS.space, alpha: 0.93 });
      layMap();
      offers.layout(size.width, size.height, fighting ? 0 : top(), form);
      drawStrip();
    },
    tick(dt: number) {
      if (armed > 0) { armed -= dt; if (armed <= 0) { leave.set("Leave"); } }
      offers.tick(dt);
      if (!root.visible) { return; }
      map.tick(dt);
      crew.tick(dt);
    },
  };
}
