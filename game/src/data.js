// ===================== GAME DATA =====================
// Everything content-related lives here so it's easy to tweak without touching engine code.

const ITEMS = {
  // planet 1 - Splashiest
  gulpfin_fillet: { name: 'Gulpfin Fillet', color: 0xff9a8a, kind: 'meat' },
  snapjaw_meat:   { name: 'Snapjaw Meat',   color: 0xc0504d, kind: 'meat' },
  bubbleberry:    { name: 'Bubbleberry',    color: 0x5ff2ff, kind: 'fruit' },
  kelpnut:        { name: 'Kelpnut',        color: 0x4caf50, kind: 'fruit' },
  // planet 2 - Flinglings
  hopplet_leg:    { name: 'Hopplet Leg',    color: 0xffb37a, kind: 'meat' },
  spikeback_rib:  { name: 'Spikeback Rib',  color: 0xa0522d, kind: 'meat' },
  zingfruit:      { name: 'Zingfruit',      color: 0xffeb3b, kind: 'fruit' },
  dune_melon:     { name: 'Dune Melon',     color: 0xff7043, kind: 'fruit' },
  // planet 3 - Robonians
  beetle_meat:    { name: 'Bolt Beetle Meat', color: 0x8bc34a, kind: 'meat' },
  scrap_steak:    { name: 'Scrap Steak',    color: 0x795548, kind: 'meat' },
  copper_cone:    { name: 'Copper Cone',    color: 0xd9822b, kind: 'fruit' },
  volt_grape:     { name: 'Volt Grape',     color: 0xfff176, kind: 'fruit' },
  // planet 4 - Camflons
  cubeling_cube:  { name: 'Cubeling Cube',  color: 0xf48fb1, kind: 'meat' },
  blocktor_slab:  { name: 'Blocktor Slab',  color: 0x6a1b9a, kind: 'meat' },
  squareberry:    { name: 'Squareberry',    color: 0x7c4dff, kind: 'fruit' },
  prism_pear:     { name: 'Prism Pear',     color: 0x80deea, kind: 'fruit' },
};

const DISHES = {
  puddle_pie:     { name: 'Puddle Pie',        needs: { gulpfin_fillet: 1, bubbleberry: 2 }, prep: { gulpfin_fillet: ['stove'], bubbleberry: ['wash', 'chop'] }, base: 24, color: 0x5ff2ff },
  snapjaw_chowder:{ name: 'Snapjaw Chowder',   needs: { snapjaw_meat: 1, kelpnut: 2 }, prep: { snapjaw_meat: ['stove'], kelpnut: ['wash', 'chop'] },       base: 32, color: 0x4caf50 },
  zing_tacos:     { name: 'Zing Tacos',        needs: { hopplet_leg: 1, zingfruit: 2 }, prep: { hopplet_leg: ['fry'], zingfruit: ['chop'] },      base: 30, color: 0xffeb3b },
  spike_skewers:  { name: 'Spikeback Skewers', needs: { spikeback_rib: 1, dune_melon: 2 }, prep: { spikeback_rib: ['stove'], dune_melon: ['chop'] },   base: 40, color: 0xff7043 },
  circuit_stew:   { name: 'Circuit Stew',      needs: { beetle_meat: 1, copper_cone: 2 }, prep: { beetle_meat: ['stove'], copper_cone: ['wash'] },    base: 38, color: 0xd9822b },
  battery_burger: { name: 'Battery Burger',    needs: { scrap_steak: 1, volt_grape: 2 }, prep: { scrap_steak: ['stove'], volt_grape: ['wash', 'fry'] },     base: 48, color: 0xfff176 },
  cube_curry:     { name: 'Cube Curry',        needs: { cubeling_cube: 1, squareberry: 2 }, prep: { cubeling_cube: ['fry'], squareberry: ['wash', 'chop'] },  base: 46, color: 0x7c4dff },
  layer_lasagna:  { name: 'Layer Lasagna',     needs: { blocktor_slab: 1, prism_pear: 2 }, prep: { blocktor_slab: ['stove'], prism_pear: ['chop', 'fry'] },   base: 58, color: 0x80deea },
};

// Animal templates. shape: body primitive. hostile animals chase and bite.
const ANIMALS = {
  gulpfin:   { name: 'Gulpfin',   shape: 'sphere', color: 0x4fc3f7, size: 1.1, hp: 30, speed: 5,  hostile: false, drop: 'gulpfin_fillet', tail: true },
  snapjaw:   { name: 'Snapjaw',   shape: 'box',    color: 0x1a3a8a, size: 1.5, hp: 70, speed: 7,  hostile: true,  dmg: 14, drop: 'snapjaw_meat', teeth: true, behavior: 'lurker' },
  hopplet:   { name: 'Hopplet',   shape: 'cone',   color: 0xffccbc, size: 1.0, hp: 30, speed: 6,  hostile: false, drop: 'hopplet_leg', hop: true, behavior: 'burrower' },
  spikeback: { name: 'Spikeback', shape: 'box',    color: 0x8d3b2f, size: 1.6, hp: 90, speed: 7.5, hostile: true, dmg: 16, drop: 'spikeback_rib', spikes: true, teeth: true },
  boltbeetle:{ name: 'Bolt Beetle', shape: 'sphere', color: 0x9ccc65, size: 1.0, hp: 40, speed: 5, hostile: false, drop: 'beetle_meat', behavior: 'flyer', wings: true },
  scrapjaw:  { name: 'Scrapjaw',  shape: 'box',    color: 0x5d4037, size: 1.8, hp: 110, speed: 7, hostile: true,  dmg: 18, drop: 'scrap_steak', teeth: true, antenna: true },
  cubeling:  { name: 'Cubeling',  shape: 'box',    color: 0xf8bbd0, size: 0.9, hp: 40, speed: 6,  hostile: false, drop: 'cubeling_cube', hop: true, behavior: 'mimic' },
  blocktor:  { name: 'Blocktor',  shape: 'box',    color: 0x4a148c, size: 2.2, hp: 140, speed: 6.5, hostile: true, dmg: 22, drop: 'blocktor_slab', teeth: true },
};

const PLANTS = {
  bubbleberry: { name: 'Bubbleberry Coral', fruit: 'bubbleberry', trunk: 0xff80ab, canopy: 'coral', leaf: 0xff4081 },
  kelpnut:     { name: 'Kelpnut Stalk',     fruit: 'kelpnut',     trunk: 0x2e7d32, canopy: 'tall',  leaf: 0x1b5e20 },
  zingfruit:   { name: 'Zing Cactus',       fruit: 'zingfruit',   trunk: 0x7cb342, canopy: 'cactus', leaf: 0x7cb342 },
  dune_melon:  { name: 'Melon Vine',        fruit: 'dune_melon',  trunk: 0x9e9d24, canopy: 'bush',  leaf: 0x827717 },
  copper_cone: { name: 'Copper Pylon',      fruit: 'copper_cone', trunk: 0x607d8b, canopy: 'pylon', leaf: 0x90a4ae },
  volt_grape:  { name: 'Volt Vine',         fruit: 'volt_grape',  trunk: 0x455a64, canopy: 'bush',  leaf: 0x37474f },
  squareberry: { name: 'Square Tree',       fruit: 'squareberry', trunk: 0x5d4037, canopy: 'cube',  leaf: 0xce93d8 },
  prism_pear:  { name: 'Prism Shrub',       fruit: 'prism_pear',  trunk: 0x8e24aa, canopy: 'pyramid', leaf: 0xb39ddb },
};

// Planets. race = which alien model the locals use.
const PLANETS = [
  {
    id: 'aquaria', name: 'Aquaria', race: 'splashiest', raceName: 'Splashiest',
    sky: 0x7fd3ff, fog: 0xa8e4ff, ground: [0x1e6f8c, 0x5fc4b0, 0xe3e3a1, 0x8fcf6b], water: 0x1565c0,
    hill: 14, freq: 0.012,
    animals: ['gulpfin', 'snapjaw'], plants: ['bubbleberry', 'kelpnut'],
    towns: [
      { id: 'drizzleton', name: 'Drizzleton', pos: [-150, -120], dish: 'puddle_pie',
        greeter: 'Mayor Plipp',
        pitch: "Blub blub, welcome to Drizzleton! We LIVE for Puddle Pie! Zap a Gulpfin for its fillet — they're harmless, they just waddle around the shallows. Then pick two Bubbleberries off the pink coral. Bake it in that flying saucer of yours and we'll line up to eat!",
        quest: { giver: 'Old Dribble', text: "My Bubbleberry patch got picked clean by kids. Bring me 4 Bubbleberries and I'll give you my lucky captain hat!", type: 'gather', target: 'bubbleberry', count: 4, reward: { money: 60, cosmetic: 'hat_captain' } } },
      { id: 'mistvale', name: 'Mistvale', pos: [170, 140], dish: 'snapjaw_chowder',
        greeter: 'Chef Sploosh',
        pitch: "Ooh, a visitor! Mistvale is famous for Snapjaw Chowder. Careful — Snapjaws lurk in deep water with just their eyes poking out, and they BITE. Blast one when it lunges and grab the meat, then pick two Kelpnuts from the tall green stalks. Simmer it nice and slow!",
        quest: { giver: 'Guard Drip', text: "Snapjaws keep chomping our fences. Take out 3 of them and I'll pay you well.", type: 'hunt', target: 'snapjaw', count: 3, reward: { money: 120, item: ['snapjaw_meat', 1] } } },
    ],
  },
  {
    id: 'flingor', name: 'Flingor', race: 'flingling', raceName: 'Flinglings',
    sky: 0xffc7a8, fog: 0xffd9c2, ground: [0xd9825b, 0xe8a87c, 0xf4c99a, 0xfff0d4], water: 0xc65d3b,
    hill: 22, freq: 0.01,
    animals: ['hopplet', 'spikeback'], plants: ['zingfruit', 'dune_melon'],
    towns: [
      { id: 'pointy_peak', name: 'Pointy Peak', pos: [-160, 130], dish: 'zing_tacos',
        greeter: 'Tri-Captain Zee',
        pitch: "Halt! ...Oh, a customer. In Pointy Peak we eat Zing Tacos. Hopplets hide in burrows in the dunes — drop some fruit by a hole as bait and blast one when it pops out to snack. Then twist two Zingfruits off a cactus. Spicy, sharp, triangular. Perfect.",
        quest: { giver: 'Little Vex', text: "I want to race Hopplets but they keep running off. Catch... er, zap 3 of them for my collection?", type: 'hunt', target: 'hopplet', count: 3, reward: { money: 90, cosmetic: 'hat_cone' } } },
      { id: 'trianglia', name: 'Trianglia', pos: [170, -150], dish: 'spike_skewers',
        greeter: 'Grillmaster Pyra',
        pitch: "Trianglia's pride is Spikeback Skewers! Spikebacks are mean and charge on sight, so keep your distance and keep firing. Grab their ribs and two Dune Melons from the vines.",
        quest: { giver: 'Merchant Obtus', text: "Bring me 3 Dune Melons. My caravan pays in cash!", type: 'gather', target: 'dune_melon', count: 3, reward: { money: 150 } } },
    ],
  },
  {
    id: 'mechanon', name: 'Mechanon', race: 'robonian', raceName: 'Robonians',
    sky: 0xb0bec5, fog: 0xcfd8dc, ground: [0x546e7a, 0x78909c, 0x90a4ae, 0xcfd8dc], water: 0x37474f,
    hill: 18, freq: 0.014,
    animals: ['boltbeetle', 'scrapjaw'], plants: ['copper_cone', 'volt_grape'],
    towns: [
      { id: 'gearburg', name: 'Gearburg', pos: [140, 150], dish: 'circuit_stew',
        greeter: 'Unit 7-B',
        pitch: "GREETINGS ORGANIC. GEARBURG REQUIRES CIRCUIT STEW. HARVEST: ONE BOLT BEETLE. NOTE: BOLT BEETLES FLY. AIM UP. BRING RANGE. HARVEST: TWO COPPER CONES FROM PYLONS. PROCESS IN COOKING UNIT. BEEP. ...That means 'please', by the way.",
        quest: { giver: 'Rusty', text: "BEEP. My circuits crave Copper Cones. Bring 4. Reward: shiny antenna-hat.", type: 'gather', target: 'copper_cone', count: 4, reward: { money: 80, cosmetic: 'hat_antenna' } } },
      { id: 'voltopolis', name: 'Voltopolis', pos: [-170, -130], dish: 'battery_burger',
        greeter: 'Sparkplug',
        pitch: "Welcome to Voltopolis, home of the Battery Burger! Scrapjaws are rogue junk-bots — very bitey. Take one down for a Scrap Steak, then pluck two Volt Grapes. Bun optional, voltage mandatory.",
        quest: { giver: 'Sheriff Ohm', text: "Scrapjaws are short-circuiting our power lines. Decommission 3.", type: 'hunt', target: 'scrapjaw', count: 3, reward: { money: 200, item: ['scrap_steak', 1] } } },
    ],
  },
  {
    id: 'cubix', name: 'Cubix', race: 'camflon', raceName: 'Camflons',
    sky: 0xd1b3ff, fog: 0xe3d0ff, ground: [0x5e35b1, 0x7e57c2, 0xb39ddb, 0xede7f6], water: 0x311b92,
    hill: 26, freq: 0.009,
    animals: ['cubeling', 'blocktor'], plants: ['squareberry', 'prism_pear'],
    towns: [
      { id: 'boxford', name: 'Boxford', pos: [-150, 150], dish: 'cube_curry',
        greeter: 'Elder Squarington',
        pitch: "Salutations. In Boxford, all food is cubic. Our finest is Cube Curry. Cubelings disguise themselves as little stone cubes and bolt when you get close — one of those, plus two Squareberries from the square trees. Do keep your corners sharp.",
        quest: { giver: 'Cornelius', text: "Fetch me 4 Squareberries for my cube garden and I shall gift you a crown. A square one, naturally.", type: 'gather', target: 'squareberry', count: 4, reward: { money: 100, cosmetic: 'hat_crown' } } },
      { id: 'stackton', name: 'Stackton', pos: [160, -150], dish: 'layer_lasagna',
        greeter: 'Stackmother Ply',
        pitch: "Welcome to Stackton, where we stack everything — especially Layer Lasagna! Blocktors are huge and grumpy. Bring down one for a slab, plus two Prism Pears. Layer, layer, layer!",
        quest: { giver: 'Captain Tetra', text: "Blocktors flattened my house. Twice. Topple 3 of them!", type: 'hunt', target: 'blocktor', count: 3, reward: { money: 250 } } },
    ],
  },
];

const HOME = {
  id: 'shefus', name: 'Shefus Prime', race: 'shefusian', raceName: 'Shefusians',
  sky: 0xb9f6ca, fog: 0xd7ffe4, ground: [0x2e7d32, 0x43a047, 0x81c784, 0xe8f5e9], water: 0x1b5e20,
  hill: 10, freq: 0.012, animals: [], plants: [], towns: [], home: true,
};

// Upgrade lines. Town shops sell them; each planet caps the tier you can buy (planet 1 → Lv1 ... planet 4 → Lv4).
// stock: which town (0 or 1) on each planet sells this line.
const UPGRADE_LINES = [
  { id: 'grill',  cat: 'Kitchen',  stock: 0, desc: 'Wider sweet spots when cooking.',
    tiers: [['Pro Grill', 120], ['Turbo Grill', 280], ['Plasma Grill', 520], ['Quantum Grill', 900]] },
  { id: 'sign',   cat: 'Kitchen',  stock: 0, desc: 'More customers per day and bigger tips.',
    tiers: [['Neon Sign', 160], ['Hologram Sign', 420], ['Billboard Beam', 800], ['Galactic Jingle', 1200]] },
  { id: 'boots',  cat: 'Vehicles', stock: 0, desc: 'Run faster and jump higher.',
    tiers: [['Spring Boots', 140], ['Jet Boots', 320], ['Rocket Boots', 600], ['Warp Sneakers', 1000]] },
  { id: 'thrust', cat: 'Vehicles', stock: 0, desc: 'Your UFO flies faster.',
    tiers: [['Turbo Thrusters', 180], ['Hyper Thrusters', 400], ['Ion Drive', 700], ['Warp Core', 1100]] },
  { id: 'gun',    cat: 'Weapons',  stock: 1, weapon: 'raygun', desc: 'More damage, longer range, slower to overheat.',
    tiers: [['Ray Gun Mk II', 150], ['Ray Gun Mk III', 340], ['Ray Gun Mk IV', 650], ['Ray Gun Omega', 1100]] },
  { id: 'blunder', cat: 'Weapons', stock: 1, weapon: 'blunder', desc: 'Blunderbuss: more damage and a faster reload.',
    tiers: [['Blunderbuss Mk II', 220], ['Blunderbuss Mk III', 450], ['Blunderbuss Mk IV', 800]] },
  { id: 'machete', cat: 'Weapons', stock: 1, weapon: 'machete', desc: 'Machete: sharper edge, faster swings.',
    tiers: [['Honed Machete', 260], ['Plasma Edge', 520], ['Star-Forged Machete', 900]] },
  { id: 'sniper', cat: 'Weapons', stock: 1, weapon: 'sniper', desc: 'Ray Sniper: more damage and a faster reload.',
    tiers: [['Sniper Mk II', 380], ['Sniper Mk III', 700], ['Sniper Omega', 1100]] },
  { id: 'armor',  cat: 'Armor',    stock: 1, desc: 'More max health.',
    tiers: [['Tin-Foil Suit', 140], ['Chrome Suit', 320], ['Titanium Suit', 620], ['Neutronium Suit', 1000]] },
  { id: 'radar',  cat: 'Gadgets',  stock: 1, anyPlanet: true, desc: 'Alerts you when a Money Muncher appears on ANY planet and shows it on the map.',
    tiers: [['Money Munch Radar', 900]] },
];
const GUN_DMG = [12, 19, 28, 40, 56];
const GUN_RANGE = [40, 46, 53, 62, 73];      // metres
const GUN_HEAT = [0.2, 0.17, 0.14, 0.12, 0.1]; // heat per shot (1.0 = overheated)
const GUN_COOL = [0.45, 0.55, 0.65, 0.8, 1.0]; // heat shed per second
const ARMOR_HP = [0, 30, 60, 100, 150];
const GUN_COLORS = [0x26c6da, 0x66bb6a, 0xffc107, 0xff4081, 0xe040fb];

// Dungeon enemies — the same crew on every planet (scaled up a bit on later planets).
const ENEMIES = {
  flii:   { name: 'Flii',   hp: 35,  speed: 6,   dmg: 8,  gold: [6, 12] },
  scowl:  { name: 'Scowl',  hp: 150, speed: 2.8, dmg: 24, gold: [25, 40] },
  bewmer: { name: 'Bewmer', hp: 55,  speed: 2.5, dmg: 12, gold: [10, 18] },
};
const MUNCHER = { hp: 320, fleeSpeed: 18, calmSpeed: 3, chancePerRoll: 0.15, rollEvery: 45, lifetime: 240 };

// price > 0: sold in shops on planet `planet`. -1: quest reward. -2: chest loot only.
const COSMETICS = [
  { id: 'hat_none',    name: 'No Hat',          price: 0,   slot: 'hat' },
  { id: 'hat_chef',    name: 'Chef Hat',        price: 50,  slot: 'hat', planet: 0 },
  { id: 'hat_propeller', name: 'Propeller Cap', price: 120, slot: 'hat', planet: 1 },
  { id: 'hat_cowboy',  name: 'Space Cowboy',    price: 160, slot: 'hat', planet: 2 },
  { id: 'hat_captain', name: 'Captain Hat',     price: -1,  slot: 'hat' },
  { id: 'hat_cone',    name: 'Traffic Cone',    price: -1,  slot: 'hat' },
  { id: 'hat_antenna', name: 'Antenna Beanie',  price: -1,  slot: 'hat' },
  { id: 'hat_crown',   name: 'Square Crown',    price: -1,  slot: 'hat' },
  { id: 'hat_pirate',  name: 'Pirate Hat',      price: -2,  slot: 'hat' },
  { id: 'hat_halo',    name: 'Halo',            price: -2,  slot: 'hat' },
  { id: 'hat_viking',  name: 'Viking Helmet',   price: -2,  slot: 'hat' },
  { id: 'ufo_silver',  name: 'Silver Saucer',   price: 0,   slot: 'ufo', color: 0xb0bec5 },
  { id: 'ufo_red',     name: 'Hot Rod Red',     price: 100, slot: 'ufo', color: 0xe53935, planet: 0 },
  { id: 'ufo_mint',    name: 'Mint Diner',      price: 120, slot: 'ufo', color: 0x80cbc4, planet: 1 },
  { id: 'ufo_purple',  name: 'Grape Soda',      price: 120, slot: 'ufo', color: 0x9c27b0, planet: 2 },
  { id: 'ufo_gold',    name: 'Gold Plated',     price: 300, slot: 'ufo', color: 0xffc107, planet: 3 },
  { id: 'ufo_camo',    name: 'Space Camo',      price: -2,  slot: 'ufo', color: 0x556b2f },
  { id: 'ufo_galaxy',  name: 'Deep Galaxy',     price: -2,  slot: 'ufo', color: 0x283593 },
];

const SKIN_COLORS = [0x9ccc65, 0x66bb6a, 0x26a69a, 0x7e57c2, 0xffa726, 0xef5350, 0x42a5f5, 0xbdbdbd];
const EYE_STYLES = ['oval', 'round', 'sleepy', 'cyclops'];

const LOCAL_NAMES = {
  splashiest: ['Blip', 'Spritz', 'Drop', 'Puddles', 'Marina', 'Wade', 'Tide', 'Ripple'],
  flingling: ['Tri', 'Angle', 'Point', 'Wedge', 'Scal', 'Iso', 'Vertex', 'Delta'],
  robonian: ['Bolt', 'Gizmo', 'Unit-4', 'Sprocket', 'Coil', 'Diode', 'Rivet', 'Byte'],
  camflon: ['Cubert', 'Boxy', 'Stack', 'Tess', 'Block', 'Edge', 'Quad', 'Hex'],
};

// ===================== REVISION 3: WEAPONS =====================
// planet: which planet's weapon store first sells it (0 = Aquaria). Tier arrays are indexed by upgrade level.
const WEAPONS = {
  raygun:  { name: 'Ray Gun',          planet: -1, price: 0,   desc: 'Reliable all-rounder. Overheats if you hold the trigger.' },
  bomb:    { name: 'Space Bomb',       planet: 0,  price: 40,  desc: 'Single use. Huge blast radius, clears rubble. Leaves a scorch mark.', consumable: true },
  blunder: { name: 'Ray Blunderbuss',  planet: 1,  price: 420, desc: 'Devastating up close, weak at range. Overheats after every shot.' },
  machete: { name: 'Space Machete',    planet: 2,  price: 460, desc: 'Melee. Never overheats, hits a bit harder than the ray gun, and cuts vines.' },
  sniper:  { name: 'Ray Sniper',       planet: 3,  price: 720, desc: 'Hitscan, no damage drop-off, scope in to zoom. Overheats after every shot.' },
};
const BLUNDER = { dmg: [70, 95, 125, 160], range: 14, full: 5, pellets: 7, spread: 0.11, reload: [3.0, 2.5, 2.1, 1.7] };
const SNIPER  = { dmg: [80, 115, 155, 210], range: 450, reload: [2.6, 2.2, 1.8, 1.4], fov: 20 };
const MACHETE = { dmg: [16, 24, 35, 50], reach: 3.4, swing: [0.42, 0.38, 0.34, 0.3] };
const BOMB    = { dmg: 160, radius: 8, fuse: 1.3, max: 9, packPrice: 110 };
// Weapon skins: id → colours. Bought at weapon stores (planet = first planet that sells it).
const WEAPON_SKINS = [
  { id: 'classic',   name: 'Classic',    body: 0x37474f, accent: 0xb0bec5, price: 0 },
  { id: 'gold',      name: 'Gold Rush',  body: 0xffc107, accent: 0x6d4c41, price: 160 },
  { id: 'bubblegum', name: 'Bubblegum',  body: 0xf48fb1, accent: 0xffffff, price: 120 },
  { id: 'camo',      name: 'Space Camo', body: 0x556b2f, accent: 0x8d6e63, price: 120 },
  { id: 'void',      name: 'Void',       body: 0x16121f, accent: 0x7c4dff, price: 220 },
];
const SKINNABLE = ['raygun', 'blunder', 'machete', 'sniper'];
// Critic: satisfied customers needed before the critic shows up (half again after a failed review)
const CRITIC_NEED = 8;
const NPC_OUCH = ['Ouch!', 'Dude, stop!', 'Hey! Watch it!', 'What was that for?!', 'Rude!', 'OW!', 'Not cool!', 'I\'m telling the mayor!'];
const MEDIC_NAMES = { splashiest: 'Nurse Drizzle', flingling: 'Dr. Acute', robonian: 'MediBot 3000', camflon: 'Dr. Cubeworth' };

// ===================== REVISION 4 =====================
const BOMB_SELF_DMG = 45;          // max damage to yourself at the centre of your own blast
const BEHAVIOR_INFO = {
  lurker:   'Lurks in deep water with only its eyes showing, then lunges',
  burrower: 'Hides in burrows — place fruit as bait by a hole to lure it out',
  flyer:    'Flies overhead — aim up; it falls when downed',
  mimic:    'Disguises itself as a stone cube, bolts when you get close',
};
const RESIDENT_LINES = {
  splashiest: ['Blub! You just walked into my house. Bold.', 'Snapjaws hide in deep water — watch for floating eyeballs!', 'I keep my valuables in a chest somewhere around town. Not telling you which house.', 'Please wipe your feet. Actually, never mind, everything here is wet anyway.'],
  flingling: ['Mind the furniture, it\'s pointy.', 'Hopplets can\'t resist fruit. Drop some by a burrow and wait.', 'You\'re still very round. I\'ve made my peace with it.', 'Spikebacks charge in straight lines. Step aside at the last second!'],
  robonian: ['INTRUDER DETECTED. ...OH, IT IS THE CHEF. WELCOME.', 'BOLT BEETLES FLY. A SNIPER MODULE IS RECOMMENDED.', 'MY CHARGING STATION IS NOT A CHAIR. PLEASE STAND UP.', 'SOME CHESTS ARE BURIED UNDER RUBBLE. EXPLOSIVES: ENCOURAGED.'],
  camflon: ['Welcome to my perfectly square home.', 'If a rock has corners AND eyes, it\'s a Cubeling.', 'Please don\'t sit on the cube. That\'s my grandmother.', 'Stackton\'s Blocktors are grumpy, but they make a lovely lasagna.'],
};
