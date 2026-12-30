import type { Furniture, Group, Seat } from "./furniture.js";

/** The collections of the furniture store. What they look like is in `src/client/furniture/`. */

export interface FurnitureSet { id: string; name: string; about: string; }
export type RoomUse = "Bedroom" | "Living room" | "Kitchen";

/** In the order of the way through the store. */
export const SETS: FurnitureSet[] = [
  { id: "cafe", name: "Café", about: "A little of the café for your own room." },
  { id: "legends", name: "Legends", about: "Showpieces that everyone stops to look at." },
  { id: "pop", name: "Retro Pop", about: "Round plastic in orange and cyan." },
  { id: "loft", name: "Steel Loft", about: "Chrome, glass and dark cushions." },
  { id: "cabin", name: "Mosshara Cabin", about: "Rough wood, barrels and moss." },
  { id: "frost", name: "Vitrix Frost", about: "Clean lines, ice blue and crystal." },
  { id: "manor", name: "Cindra Manor", about: "Dark wood, leather, brass and embers." },
  { id: "castle", name: "Nocthra Castle", about: "Stone arches, candles and velvet." },
];

const seats = (count: number, apart: number, z: number, height: number): Seat[] => Array.from({ length: count }, (_, i) => ({ x: (i - (count - 1) / 2) * apart, z, height }));

export type Role = "bed" | "nightstand" | "wardrobe" | "dresser" | "desk" | "sofa" | "armchair" | "coffee-table" | "shelf" | "lamp" | "rug" | "decor" | "fridge" | "stove" | "sink" | "counter" | "table" | "chair";
type Shape = { room: RoomUse; group: Group; price: number; size: [number, number]; seats?: Seat[]; flat?: boolean; lamp?: boolean };

/** What every themed set has, so each one alone furnishes a bedroom, a living room and a kitchen. */
export const ROLES: Record<Role, Shape> = {
  bed: { room: "Bedroom", group: "Seats", price: 200, size: [2, 2], seats: seats(2, 0.8, 0.3, 0.4) },
  nightstand: { room: "Bedroom", group: "Shelves", price: 40, size: [1, 1] },
  wardrobe: { room: "Bedroom", group: "Shelves", price: 140, size: [2, 1] },
  dresser: { room: "Bedroom", group: "Shelves", price: 90, size: [2, 1] },
  desk: { room: "Bedroom", group: "Tables", price: 100, size: [2, 1] },
  sofa: { room: "Living room", group: "Seats", price: 140, size: [2, 1], seats: seats(2, 0.72, 0.08, 0.34) },
  armchair: { room: "Living room", group: "Seats", price: 80, size: [1, 1], seats: seats(1, 0, 0.08, 0.32) },
  "coffee-table": { room: "Living room", group: "Tables", price: 60, size: [2, 1] },
  shelf: { room: "Living room", group: "Shelves", price: 90, size: [1, 1] },
  lamp: { room: "Living room", group: "Lamps", price: 60, size: [1, 1], lamp: true },
  rug: { room: "Living room", group: "Rugs", price: 70, size: [3, 2], flat: true },
  decor: { room: "Living room", group: "Plants", price: 70, size: [1, 1] },
  fridge: { room: "Kitchen", group: "Kitchen", price: 130, size: [1, 1] },
  stove: { room: "Kitchen", group: "Kitchen", price: 110, size: [1, 1] },
  sink: { room: "Kitchen", group: "Kitchen", price: 80, size: [1, 1] },
  counter: { room: "Kitchen", group: "Kitchen", price: 100, size: [2, 1] },
  table: { room: "Kitchen", group: "Tables", price: 90, size: [2, 1] },
  chair: { room: "Kitchen", group: "Seats", price: 30, size: [1, 1], seats: seats(1, 0, 0.06, 0.32) },
};

type Words = Record<Role, [name: string, about: string]>;
const WORDS: Record<string, { scale: number; words: Words }> = {
  pop: { scale: 0.9, words: {
    bed: ["Bubble bed", "Soft as a soap bubble, and it lasts longer."],
    nightstand: ["Gumdrop nightstand", "Round on every side."],
    wardrobe: ["Capsule wardrobe", "Holds all your brightest shirts."],
    dresser: ["Jellybean dresser", "Drawers in three flavors."],
    desk: ["Tulip desk", "Stands on two tulip feet."],
    sofa: ["Lounge sofa", "Made for a party that never ends."],
    armchair: ["Pod chair", "Sit inside your own little planet."],
    "coffee-table": ["Pebble table", "Smooth and shiny."],
    shelf: ["Hoop shelf", "Round holes for round things."],
    lamp: ["Lava lamp", "The blobs are always on their way up."],
    rug: ["Swirl rug", "Look at it long enough and it turns."],
    decor: ["Balloon plant", "Nobody knows what it grows on."],
    fridge: ["Pop fridge", "Cold soda in a warm color."],
    stove: ["Pop stove", "Four rings and one big button."],
    sink: ["Pop sink", "Washing up was never this cheerful."],
    counter: ["Pop counter", "Room for the snacks."],
    table: ["Saucer table", "Landed here for dinner."],
    chair: ["Tulip chair", "One foot is enough."],
  } },
  loft: { scale: 1, words: {
    bed: ["Steel bed", "A frame of pipes and a dark blanket."],
    nightstand: ["Crate nightstand", "Industrial, but tidy."],
    wardrobe: ["Locker wardrobe", "Two tall doors of brushed steel."],
    dresser: ["Workbench dresser", "Drawers that slide without a sound."],
    desk: ["Studio desk", "Glass on top, cables underneath."],
    sofa: ["Loft sofa", "Low, long and very cool."],
    armchair: ["Sling chair", "Hangs in a frame of chrome."],
    "coffee-table": ["Glass table", "You can see your feet through it."],
    shelf: ["Pipe shelf", "Open on all sides."],
    lamp: ["Arc lamp", "Bends over to see what you read."],
    rug: ["Stripe rug", "Lines that keep the room in order."],
    decor: ["Cactus in concrete", "Tough, like the rest of the loft."],
    fridge: ["Steel fridge", "Shiny enough to comb your hair in."],
    stove: ["Range stove", "Cooks for a whole crew."],
    sink: ["Steel sink", "A tall tap and a deep basin."],
    counter: ["Concrete counter", "Heavy and honest."],
    table: ["Workshop table", "Dinner on a steel frame."],
    chair: ["Pipe chair", "Bent from one long tube."],
  } },
  cabin: { scale: 1, words: {
    bed: ["Log bed", "Built from the trees of Mosshara."],
    nightstand: ["Stump nightstand", "Count the rings before you sleep."],
    wardrobe: ["Barn wardrobe", "Doors that creak in a friendly way."],
    dresser: ["Plank dresser", "Moss grows on it if you let it."],
    desk: ["Ranger desk", "For maps of the deep woods."],
    sofa: ["Timber sofa", "A plaid blanket comes with it."],
    armchair: ["Rocking chair", "It only rocks when you sit."],
    "coffee-table": ["Log table", "Half a tree, lying down."],
    shelf: ["Ladder shelf", "Jars, books and a little moss."],
    lamp: ["Lantern post", "Keeps the dark woods away."],
    rug: ["Moss rug", "Soft as the forest floor."],
    decor: ["Mushroom stump", "A stump with new tenants."],
    fridge: ["Ice box", "Keeps the berries cold."],
    stove: ["Wood stove", "Warm enough for the whole cabin."],
    sink: ["Pump sink", "Fresh water from the spring."],
    counter: ["Pantry counter", "Jars of jam on every board."],
    table: ["Farm table", "Everyone fits around it."],
    chair: ["Barrel stool", "A barrel with a cushion."],
  } },
  frost: { scale: 1.1, words: {
    bed: ["Glacier bed", "Cool to look at, warm to sleep in."],
    nightstand: ["Ice cube nightstand", "It never melts."],
    wardrobe: ["Frost wardrobe", "Smooth doors with a line of light."],
    dresser: ["Snowdrift dresser", "Low and white as fresh snow."],
    desk: ["Crystal desk", "Clear thoughts only."],
    sofa: ["Frost sofa", "Clean lines and soft cushions."],
    armchair: ["Egg chair", "Curl up inside."],
    "coffee-table": ["Floe table", "A slab of ice that stays dry."],
    shelf: ["Cube shelf", "One thing in each cube."],
    lamp: ["Crystal lamp", "A shard of Vitrix that glows."],
    rug: ["Snowflake rug", "No two flakes are the same."],
    decor: ["Crystal cluster", "Grows a little every winter."],
    fridge: ["Frost fridge", "The coldest thing in the room."],
    stove: ["Frost stove", "Even ice needs a warm meal."],
    sink: ["Frost sink", "Water clear as glass."],
    counter: ["Frost counter", "Nothing on it but what you need."],
    table: ["Icicle table", "A long table of pale glass."],
    chair: ["Shell chair", "One smooth curve."],
  } },
  manor: { scale: 1.3, words: {
    bed: ["Manor bed", "For the head of the house."],
    nightstand: ["Brass nightstand", "A drawer for your secrets."],
    wardrobe: ["Mahogany wardrobe", "Tall doors with brass handles."],
    dresser: ["Manor dresser", "Polished every morning."],
    desk: ["Executive desk", "Where the big decisions are made."],
    sofa: ["Leather sofa", "Deep red and buttoned."],
    armchair: ["Wingback chair", "For long talks by the fire."],
    "coffee-table": ["Marble table", "Dark stone with veins of ember."],
    shelf: ["Library shelf", "Books bound in leather."],
    lamp: ["Ember lamp", "A coal from Cindra that never cools."],
    rug: ["Manor rug", "Woven for a grand hall."],
    decor: ["Ember hearth", "A fireplace with a warm glow."],
    fridge: ["Pantry fridge", "Hidden behind fine wood."],
    stove: ["Brass range", "The cook's pride."],
    sink: ["Marble sink", "A brass tap over dark stone."],
    counter: ["Butler's counter", "Glasses ready for guests."],
    table: ["Banquet table", "Dinner is served."],
    chair: ["Dining chair", "Sit up straight."],
  } },
  castle: { scale: 1.3, words: {
    bed: ["Canopy bed", "Velvet curtains for royal dreams."],
    nightstand: ["Gothic nightstand", "A candle waits on top."],
    wardrobe: ["Cathedral wardrobe", "Pointed arches on both doors."],
    dresser: ["Crypt dresser", "Heavy and a little mysterious."],
    desk: ["Scribe's desk", "For letters sealed with wax."],
    sofa: ["Velvet sofa", "Fit for a midnight court."],
    armchair: ["Gothic chair", "A tall back with a pointed top."],
    "coffee-table": ["Altar table", "Stone, with candles on it."],
    shelf: ["Archive shelf", "Old scrolls and older books."],
    lamp: ["Candelabra", "Five flames for the long night."],
    rug: ["Rose window rug", "Like light through stained glass."],
    decor: ["Gargoyle", "Watches over your room."],
    fridge: ["Cold vault", "Keeps the feast fresh."],
    stove: ["Cauldron stove", "Something is always bubbling."],
    sink: ["Stone basin", "Carved from one block."],
    counter: ["Castle counter", "Bread and goblets on stone."],
    table: ["Feast table", "Long enough for the whole court."],
    chair: ["Court chair", "High backed and proud."],
  } },
};

const legend = (id: string, name: string, about: string, price: number, size: [number, number], more: Partial<Furniture> = {}): Furniture => ({ id, name, about, price, size, set: "legends", ...more });
const LEGENDS: Furniture[] = [
  legend("moon-throne", "Moon throne", "Whoever sits here rules the room.", 800, [1, 1], { seats: seats(1, 0, 0.08, 0.36) }),
  legend("dragon-lamp", "Dragon lamp", "A small dragon that breathes light.", 700, [1, 1], { lamp: true }),
  legend("dragon-egg", "Dragon egg", "Warm to the touch. Something moves inside.", 450, [1, 1], { lamp: true }),
  legend("ice-cream", "Ice cream machine", "Three flavors of stardust.", 500, [1, 1]),
  legend("soda-machine", "Soda machine", "Moon fizz, ice cold.", 350, [1, 1]),
  legend("parasol", "Parasol bench", "Shade from the starlight.", 300, [2, 1], { seats: seats(2, 0.8, 0.1, 0.3) }),
  legend("fountain", "Crystal fountain", "Water that glows as it falls.", 600, [2, 2]),
  legend("elephant", "Golden elephant", "Brings luck to every match.", 550, [1, 1]),
  legend("trophy", "Champion's trophy", "For the best player in the house.", 400, [1, 1]),
  legend("amber-lamp", "Amber lamp", "Old light caught in amber.", 250, [1, 1], { lamp: true }),
  legend("dj-desk", "DJ desk", "Two decks and a light show.", 500, [2, 1], { lamp: true }),
  legend("typewriter", "Typewriter", "Click, clack, ding.", 450, [1, 1]),
  legend("hammock", "Star hammock", "Swing between two palms.", 300, [2, 1], { seats: seats(1, 0, 0.05, 0.36) }),
  legend("laser-gate", "Laser gate", "Nobody gets past while the lasers shine.", 400, [2, 1], { lamp: true, gate: "laser" }),
  legend("fan", "Breeze fan", "A cool wind from the outer moons.", 250, [1, 1], { lamp: true }),
];

/** A divider and a gate for every set. */
const WALLS: Record<string, { price: number; divider: [string, string]; gate: [string, string] }> = {
  cafe: { price: 30, divider: ["Café railing", "Keeps the queue in line."], gate: ["Café gate", "Open for guests, closed after hours."] },
  legends: { price: 250, divider: ["Velvet rope", "Only for the very important."], gate: ["Royal gate", "Golden doors for a grand entrance."] },
  pop: { price: 30, divider: ["Bubble divider", "Round windows in bright plastic."], gate: ["Pop gate", "Swings open with a smile."] },
  loft: { price: 30, divider: ["Glass partition", "Splits the room and keeps the view."], gate: ["Steel gate", "Pipes on sturdy hinges."] },
  cabin: { price: 30, divider: ["Log fence", "A fence from the woods of Mosshara."], gate: ["Garden gate", "Leads into the mossy garden."] },
  frost: { price: 30, divider: ["Ice screen", "A pane of frost that never melts."], gate: ["Crystal gate", "Two doors of pale ice."] },
  manor: { price: 40, divider: ["Manor balustrade", "Polished wood and brass."], gate: ["Manor gate", "The butler opens it for you."] },
  castle: { price: 40, divider: ["Castle wall", "Stone that has stood for ages."], gate: ["Castle gate", "Iron doors under a pointed arch."] },
};
const walls = Object.entries(WALLS).flatMap(([set, { price, divider, gate }]): [Group, Furniture][] => [
  ["Dividers", { id: `${set}-divider`, name: divider[0], about: divider[1], price, size: [1, 1], divider: true, set }],
  ["Dividers", { id: `${set}-gate`, name: gate[0], about: gate[1], price: set === "legends" ? 350 : price * 2, size: [1, 1], gate: true, set }],
]);

/** The low walls of the furniture store: one in each set's colors, and the plain one between them. */
const barrier = (id: string, name: string, set: string): [Group, Furniture] =>
  ["Dividers", { id, name, about: "A low wall from the furniture store, with a line of light.", price: set === "legends" ? 250 : 30, size: [1, 1], divider: true, barrier: true, set }];
const flap = (id: string, name: string, set: string): [Group, Furniture] =>
  ["Dividers", { id, name, about: "Lift the top to let guests through.", price: set === "legends" ? 350 : 60, size: [1, 1], barrier: true, gate: "flap", set }];
const barriers = [
  ...SETS.flatMap(({ id, name }) => [barrier(`${id}-barrier`, `${name} barrier`, id), flap(`${id}-barrier-gate`, `${name} barrier gate`, id)]),
  barrier("store-barrier", "Store barrier", "cafe"), flap("store-barrier-gate", "Store barrier gate", "cafe"),
];

/** The new pieces, each with the group it belongs to. */
export const NEW_FURNITURE: [Group, Furniture][] = [
  ...LEGENDS.map((piece): [Group, Furniture] => [piece.lamp ? "Lamps" : piece.seats ? "Seats" : "Extras", piece]),
  ...Object.entries(WORDS).flatMap(([set, { scale, words }]) => (Object.keys(ROLES) as Role[]).map((role): [Group, Furniture] => {
    const { group, price, ...shape } = ROLES[role], [name, about] = words[role];
    return [group, { id: `${set}-${role}`, name, about, price: Math.round((price * scale) / 10) * 10, ...shape, set }];
  })),
  ...walls,
  ...barriers,
];
