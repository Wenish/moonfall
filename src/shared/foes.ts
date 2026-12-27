import type { PlanetId } from "./cards.js";

/** Who waits on the way through The Long Night. Their rules are charms on their side, see `charms.ts`. */
export interface Foe {
  id: string;
  name: string;
  /** One line in their own words, as the fight begins. */
  line: string;
  kind: "fight" | "elite" | "boss";
  /** Where they live, or null for the Far Moon. */
  planet: PlanetId | null;
  /** The monster in their portrait. */
  portrait: string;
  deck: string[];
  /** What comes into the deck from the second stop on. */
  later?: string[];
  charms: string[];
  /** The rule they get on top on a high level. */
  second?: string;
  /** A card of theirs that always comes in their fourth turn. */
  ace?: string;
}

const twice = (...ids: string[]) => ids.flatMap((id) => [id, id]);

const LIST: Foe[] = [
  // --- Cindra ---
  { id: "nest", name: "The Cinder Nest", line: "Peep. Peep peep. Fire.", kind: "fight", planet: "cindra", portrait: "cindra-m1", charms: [],
    deck: [...twice("cindra-m1", "cindra-hamster", "cindra-match"), "cindra-rain", "cindra-fry", "cafe-m2", "cindra-m4"], later: ["cindra-rooster", "cindra-toad", "cindra-crab"] },
  { id: "kitchen", name: "Night Kitchen", line: "Kitchen's closed. You're what's left on the menu.", kind: "fight", planet: "cindra", portrait: "cindra-m4", charms: [],
    deck: [...twice("cindra-gecko", "cindra-ferret"), "cindra-boar", "cindra-m4", "cindra-sauce", "cindra-t2", "cafe-m2", "cafe-m3"], later: ["cindra-lynx", "cindra-meteor", "cindra-hyena"] },
  { id: "drums", name: "The Drum Circle", line: "Can you hear it? It means run.", kind: "fight", planet: "cindra", portrait: "cindra-oni", charms: [],
    deck: [...twice("cindra-hamster", "cindra-macaque", "cindra-akita"), "cindra-shuriken", "cindra-heat", "cafe-m3", "cindra-oni"], later: ["cindra-oni", "cindra-ninja", "cindra-flash"] },
  { id: "ambushers", name: "The Ambushers", line: "You didn't see us. That was the idea.", kind: "elite", planet: "cindra", portrait: "cindra-ninja", charms: ["foe-ambush"], second: "foe-battery",
    deck: [...twice("cindra-ninja", "cindra-akita", "cindra-ferret", "cindra-hamster"), "cindra-m4", "cindra-t2", "cindra-shuriken"], later: ["cindra-lynx", "cindra-wyvern"] },
  { id: "siege", name: "The Siege Engine", line: "Bolts tight. Oil hot. Forward.", kind: "elite", planet: "cindra", portrait: "cindra-newt", charms: ["foe-plates"], second: "foe-spores",
    deck: [...twice("cindra-crab", "cindra-gecko", "cindra-match"), "cindra-boar", "cindra-newt", "cindra-stoat", "cindra-m1", "cindra-m1", "cindra-back"], later: ["cindra-bull", "cindra-newt"] },
  { id: "enkai", name: "Enkai, the Comet Ronin", line: "I've been falling for a hundred years. Fall with me.", kind: "boss", planet: "cindra", portrait: "cindra-ronin-alt", charms: ["foe-furnace"], second: "foe-ambush", ace: "cindra-ronin-alt",
    deck: [...twice("cindra-hamster", "cindra-akita", "cindra-macaque", "cindra-oni"), "cindra-m4", "cindra-t2", "cindra-heat", "cindra-duel"], later: ["cindra-ninja", "cindra-wyvern"] },

  // --- Vitrix ---
  { id: "tidepool", name: "The Tide Pool", line: "It looks shallow. It isn't.", kind: "fight", planet: "vitrix", portrait: "vitrix-minnow", charms: [],
    deck: [...twice("vitrix-minnow", "vitrix-seal", "vitrix-slime"), "vitrix-t2", "vitrix-koi", "cafe-m2", "vitrix-m4"], later: ["vitrix-squid", "vitrix-m2", "vitrix-eel"] },
  { id: "signal", name: "The Lost Signal", line: "…repeat… do not… land here… repeat…", kind: "fight", planet: "vitrix", portrait: "vitrix-kappa", charms: [],
    deck: [...twice("vitrix-kappa", "vitrix-m1", "vitrix-heron"), "vitrix-freeze", "vitrix-wrap", "vitrix-m4", "cafe-m3"], later: ["vitrix-puffin", "vitrix-turtle", "vitrix-hermit"] },
  { id: "paper", name: "The Paper Fleet", line: "Folded once for every ship that didn't come back.", kind: "fight", planet: "vitrix", portrait: "vitrix-crane", charms: [],
    deck: [...twice("vitrix-rabbit", "vitrix-koi", "vitrix-crane"), "vitrix-parry", "vitrix-t2", "cafe-m2", "cafe-m3"], later: ["vitrix-m2", "vitrix-ninja", "vitrix-ray"] },
  { id: "undertow", name: "The Undertow", line: "Let go of the moon. It's easier.", kind: "elite", planet: "vitrix", portrait: "vitrix-manta", charms: ["foe-tide"], second: "foe-walls",
    deck: [...twice("vitrix-minnow", "vitrix-squid", "vitrix-koi"), "vitrix-m2", "vitrix-m2", "vitrix-t2", "vitrix-manta", "vitrix-seal"], later: ["vitrix-m6", "vitrix-eel"] },
  { id: "archive", name: "The Drowned Archive", line: "You're overdue.", kind: "elite", planet: "vitrix", portrait: "vitrix-kraken", charms: ["foe-battery"], second: "foe-plates",
    deck: [...twice("vitrix-heron", "vitrix-shrimp", "vitrix-m1"), "vitrix-m4", "vitrix-kraken", "vitrix-wrap", "vitrix-freeze", "vitrix-squid", "vitrix-charts"], later: ["vitrix-narwhal", "vitrix-octopus"] },
  { id: "tsurumi", name: "Tsurumi, Crane Kunoichi", line: "Count to a thousand. I'll be behind you at nine.", kind: "boss", planet: "vitrix", portrait: "vitrix-kunoichi-alt", charms: ["foe-feathers"], second: "foe-tide", ace: "vitrix-kunoichi-alt",
    deck: [...twice("vitrix-rabbit", "vitrix-koi", "vitrix-ninja", "vitrix-m2"), "vitrix-m4", "vitrix-t2", "vitrix-parry", "vitrix-crane"], later: ["vitrix-ray", "vitrix-m6"] },

  // --- Mosshara ---
  { id: "thicket", name: "The Thorn Thicket", line: "The path was here yesterday.", kind: "fight", planet: "mosshara", portrait: "mosshara-m1", charms: [],
    deck: [...twice("mosshara-m1", "mosshara-cub", "mosshara-kodama"), "mosshara-tanuki", "mosshara-party", "cafe-m3", "mosshara-m4"], later: ["mosshara-marshal", "mosshara-badger", "mosshara-seeds"] },
  { id: "garden", name: "The Garden Club", line: "Mind the flower beds. They bite.", kind: "fight", planet: "mosshara", portrait: "mosshara-goose", charms: [],
    deck: [...twice("mosshara-wren", "mosshara-bee", "mosshara-goose"), "mosshara-t2", "mosshara-m2", "cafe-m2", "mosshara-m4"], later: ["mosshara-capybara", "mosshara-ram", "mosshara-pot"] },
  { id: "teaparty", name: "Tea at Midnight", line: "Sit. Drink. Stay a season or two.", kind: "fight", planet: "mosshara", portrait: "mosshara-panda", charms: [],
    deck: [...twice("mosshara-kodama", "mosshara-tanuki", "mosshara-m1"), "mosshara-panda", "mosshara-bamboo", "mosshara-walnut", "cafe-m2"], later: ["mosshara-m2", "mosshara-kitsune", "mosshara-petals"] },
  { id: "mushroom", name: "Mother Mushroom", line: "Every one of you was a seed once. Come back to me.", kind: "elite", planet: "mosshara", portrait: "mosshara-queen", charms: ["foe-spores"], second: "foe-feast",
    deck: [...twice("mosshara-m1", "mosshara-tanuki", "mosshara-squirrel"), "mosshara-cub", "mosshara-cub", "mosshara-party", "mosshara-slug", "mosshara-queen"], later: ["mosshara-queen", "mosshara-marshal"] },
  { id: "grove", name: "The Old Grove", line: "We were here before the moons.", kind: "elite", planet: "mosshara", portrait: "mosshara-bear", charms: ["foe-walls"], second: "foe-plates",
    deck: [...twice("mosshara-m1", "mosshara-newt", "mosshara-cub", "mosshara-slug"), "mosshara-ram", "mosshara-walnut", "mosshara-bear"], later: ["mosshara-m6", "mosshara-elk"] },
  { id: "midori", name: "Midori, the Dreaming Kirin", line: "Hush. The garden is sleeping, and I'm its dream.", kind: "boss", planet: "mosshara", portrait: "mosshara-ryu-alt", charms: ["foe-bloom"], second: "foe-plates", ace: "mosshara-ryu-alt",
    deck: [...twice("mosshara-m1", "mosshara-tanuki", "mosshara-cub", "mosshara-wren"), "mosshara-m2", "mosshara-t2", "mosshara-bamboo", "mosshara-kitsune"], later: ["mosshara-elk", "mosshara-m6"] },

  // --- Nocthra ---
  { id: "ratrun", name: "The Rat Run", line: "Something for something. Always.", kind: "fight", planet: "nocthra", portrait: "nocthra-rat", charms: [],
    deck: [...twice("nocthra-m1", "nocthra-slime", "nocthra-possum"), "nocthra-cat", "nocthra-t2", "cafe-m2", "nocthra-m4"], later: ["nocthra-raccoon", "nocthra-moose", "nocthra-dim"] },
  { id: "mourners", name: "The Mourners", line: "We kept a chair free for you.", kind: "fight", planet: "nocthra", portrait: "nocthra-moth", charms: [],
    deck: [...twice("nocthra-moth", "nocthra-cat", "nocthra-yokai"), "nocthra-bargain", "nocthra-m4", "nocthra-tengu", "cafe-m3"], later: ["nocthra-empress", "nocthra-raccoon", "nocthra-angler"] },
  { id: "kittens", name: "The Masked Kittens", line: "Mew. That was a threat.", kind: "fight", planet: "nocthra", portrait: "nocthra-kitten", charms: [],
    deck: [...twice("nocthra-kitten", "nocthra-hen", "nocthra-bat"), "nocthra-needle", "nocthra-fright", "nocthra-m2", "cafe-m3"], later: ["nocthra-shinobi", "nocthra-jackal", "nocthra-m2"] },
  { id: "eater", name: "The Moon Eater", line: "One bite. Then another. Then no more moon.", kind: "elite", planet: "nocthra", portrait: "nocthra-m6", charms: ["foe-bite"], second: "foe-walls",
    deck: [...twice("nocthra-slime", "nocthra-m1", "nocthra-hen"), "nocthra-m4", "nocthra-m2", "nocthra-t2", "nocthra-kitten", "nocthra-m6"], later: ["nocthra-sheep", "nocthra-m6"] },
  { id: "feast", name: "The Night Feast", line: "You're just in time for dinner.", kind: "elite", planet: "nocthra", portrait: "nocthra-vole", charms: ["foe-feast"], second: "foe-battery",
    deck: [...twice("nocthra-bat", "nocthra-tengu", "nocthra-moth"), "nocthra-vole", "nocthra-dim", "nocthra-kitten", "nocthra-m4", "nocthra-jackal"], later: ["nocthra-empress", "nocthra-spider"] },
  { id: "gasha", name: "Gasha, the Hollow Shogun", line: "My army is gone. My orders are not.", kind: "boss", planet: "nocthra", portrait: "nocthra-shogun-alt", charms: ["foe-curse"], second: "foe-feast", ace: "nocthra-shogun-alt",
    deck: [...twice("nocthra-kitten", "nocthra-tengu", "nocthra-yokai", "nocthra-m2"), "nocthra-m4", "nocthra-dim", "nocthra-needle", "nocthra-shinobi"], later: ["nocthra-empress", "nocthra-jackal"] },

  // --- the Far Moon ---
  { id: "wraiths", name: "The Wraiths", line: "…", kind: "fight", planet: null, portrait: "cafe-wraith", charms: [],
    deck: [...twice("cafe-wraith", "nocthra-kitten", "nocthra-bat", "nocthra-tengu"), "cafe-scout", "nocthra-m2", "nocthra-dim", "nocthra-shinobi", "nocthra-jackal"] },
  { id: "scrapyard", name: "The Scrapyard", line: "UNIT AWAKE. UNIT LONELY. UNIT ARMED.", kind: "fight", planet: null, portrait: "cafe-golem", charms: [],
    deck: [...twice("cindra-drone", "cafe-turret", "cindra-crab", "cindra-m4"), "cafe-golem", "cafe-golem", "cindra-stoat", "cindra-t2", "cindra-boar"] },
  { id: "travellers", name: "The Lost Travellers", line: "We were on our way home too.", kind: "fight", planet: null, portrait: "cafe-scout", charms: [],
    deck: [...twice("cafe-scout", "vitrix-rabbit", "vitrix-m2", "vitrix-ninja"), "cafe-barista", "vitrix-squid", "vitrix-m4", "vitrix-t2", "vitrix-parry"] },
  { id: "deathskull", name: "Deathskull in Space Wood", line: "The wood is hungry. The wood is always hungry.", kind: "boss", planet: null, portrait: "cindra-skull", charms: ["foe-swarm"], second: "foe-bite", ace: "cindra-skull",
    deck: [...twice("nocthra-slime", "cindra-hamster", "nocthra-tengu", "cindra-akita", "nocthra-bat"), "cindra-m4", "cindra-t2", "nocthra-dim", "cindra-wyvern", "nocthra-empress"] },
  { id: "afterhours", name: "Barista Bot, after hours", line: "We're closed. We have always been closed.", kind: "boss", planet: null, portrait: "barista", charms: ["foe-refill"], second: "foe-plates", ace: "cafe-golem",
    deck: [...twice("cafe-m2", "cafe-m3", "cafe-turret", "cafe-m5", "vitrix-kappa"), "cafe-m6", "cafe-barista", "cafe-wraith", "vitrix-freeze", "vitrix-t2"] },
];

export const FOES: Record<string, Foe> = Object.fromEntries(LIST.map((foe) => [foe.id, foe]));
/** Who can wait at a stop. The Far Moon has strong enemies from everywhere. */
export const foesOf = (kind: Foe["kind"], planet: PlanetId | null) => LIST.filter((foe) => foe.kind === kind && (foe.planet === planet || (kind === "elite" && !planet)));
