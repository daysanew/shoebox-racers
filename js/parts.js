// Every bolt-on part in the game. List order is baked into shared ghost links,
// so add new parts at the END of a list and never reorder.
const P = (id, name, cost = 0, extra) => ({ id, name, cost, ...extra });

export const PARTS = {
  body: [
    P('racer', 'Racer'), P('buggy', 'Dune Buggy'), P('truck', 'Big Truck', 60), P('hotrod', 'Hot Rod', 80),
    P('van', 'Ice Cream Van', 90), P('formula', 'Formula', 110), P('sneaker', 'Sneaker', 100), P('duck', 'Bath Duck', 120),
    P('dino', 'Dino', 140), P('shark', 'Shark', 140), P('banana', 'Banana', 130),
    P('rocket', 'Rocket', 0, { goal: 'hardAll', how: 'Win the first six rooms on Hard' }),
    P('bus', 'School Bus', 100), P('tub', 'Bathtub', 120), P('cheese', 'Cheese', 110), P('cupcake', 'Cupcake', 120), P('saucer', 'Flying Saucer', 150),
    P('pirate', 'Pirate Ship', 160), P('bee', 'Bumblebee', 130), P('snail', 'Snail', 130),
    P('shoebox', 'The Shoebox', 0, { goal: 'stick16', how: 'Get 16 stickers' }), P('dragon', 'Dragon', 0, { goal: 'cupHard', how: 'Win a cup on Hard' }),
  ],
  paint: [
    P('red', 'Red', 0, { c: '#e3262e' }), P('blue', 'Blue', 0, { c: '#1767d8' }), P('green', 'Green', 0, { c: '#1f9d49' }),
    P('yellow', 'Yellow', 0, { c: '#ffc91f' }), P('orange', 'Orange', 0, { c: '#ff6a13' }), P('purple', 'Purple', 0, { c: '#7a35c9' }),
    P('pink', 'Pink', 0, { c: '#ff5fa2' }), P('teal', 'Teal', 0, { c: '#0fa3a3' }), P('black', 'Black', 0, { c: '#23242b' }), P('white', 'White', 0, { c: '#f4f3ee' }),
    P('lime', 'Lime', 30, { c: '#9be015' }), P('mint', 'Mint', 30, { c: '#8fe3c0' }), P('navy', 'Midnight', 30, { c: '#1b2a63' }), P('plum', 'Plum', 30, { c: '#8c1c56' }),
    P('glow', 'Glow Slime', 120, { c: '#5dff3b', glow: true }),
    P('chrome', 'Chrome', 0, { c: '#dfe6ee', metal: true, goal: 'hardOne', how: 'Win a race on Hard' }),
    P('rainbow', 'Rainbow', 0, { c: '#ff5fa2', rainbow: true, goal: 'winAll', how: 'Win the first six rooms, any speed' }),
    P('gold', 'Solid Gold', 0, { c: '#ffb52e', metal: true, goal: 'gold3', how: 'Get 3 gold medals in Time Trial' }),
    P('sky', 'Sky', 30, { c: '#6ec8ff' }), P('coral', 'Coral', 30, { c: '#ff8a70' }), P('lilac', 'Lilac', 30, { c: '#b99cf0' }), P('choc', 'Chocolate', 30, { c: '#6b3f26' }), P('grey', 'Moon Grey', 30, { c: '#9aa3ad' }),
    P('laser', 'Laser Pink', 120, { c: '#ff3bd0', glow: true }), P('ice', 'Ice Glow', 120, { c: '#4be8ff', glow: true }),
    P('ruby', 'Ruby', 0, { c: '#e0143c', metal: true, goal: 'gold8', how: 'Get 8 gold medals in Time Trial' }),
    P('galaxy', 'Galaxy', 0, { c: '#2a1a66', galaxy: true, goal: 'rooms12', how: 'Win all twelve rooms' }),
  ],
  trim: ['white', 'black', 'yellow', 'red', 'blue', 'green', 'orange', 'purple', 'pink', 'teal'].map(id => P(id, id[0].toUpperCase() + id.slice(1))),
  pattern: [
    P('none', 'Plain'), P('stripes', 'Stripes'), P('spots', 'Spots', 30), P('checks', 'Checkers', 40), P('stars', 'Stars', 40),
    P('bolt', 'Lightning', 50), P('flames', 'Flames', 50), P('camo', 'Camo', 40), P('tiger', 'Tiger', 60), P('splat', 'Paint Splat', 50),
    P('zebra', 'Zebra', 60), P('hearts', 'Hearts', 40), P('waves', 'Waves', 50), P('pixels', 'Pixels', 50), P('paws', 'Paw Prints', 50), P('snow', 'Snowflakes', 50), P('bones', 'Bones', 60),
  ],
  wheels: [
    P('classic', 'Classic'), P('retro', 'Whitewall'), P('button', 'Buttons', 30), P('cookie', 'Cookies', 40), P('smiley', 'Smileys', 40),
    P('melon', 'Watermelon', 40), P('pizza', 'Pizzas', 50), P('record', 'Records', 50), P('ball', 'Soccer', 50), P('donut', 'Donuts', 70), P('monster', 'Monster', 90),
    P('lolly', 'Lollipops', 50), P('eye', 'Eyeballs', 60), P('citrus', 'Oranges', 40), P('gear', 'Cogs', 60), P('flake', 'Snowflakes', 50), P('target', 'Targets', 40),
    P('swirl', 'Dizzy Swirls', 0, { goal: 'back6', how: 'Win 6 rooms backwards' }),
  ],
  topper: [
    P('none', 'Nothing'), P('flag', 'Flag'), P('party', 'Party Hat', 30), P('cone', 'Traffic Cone', 30), P('propeller', 'Propeller', 50),
    P('santa', 'Santa Hat', 50), P('ears', 'Cat Ears', 50), P('cactus', 'Cactus', 50), P('siren', 'Siren', 60), P('unicorn', 'Unicorn Horn', 60),
    P('spikes', 'Dino Spikes', 60), P('viking', 'Viking Helmet', 70), P('crown', 'Crown', 0, { goal: 'wins10', how: 'Win 10 races' }),
    P('wizard', 'Wizard Hat', 60), P('tricorn', 'Pirate Hat', 60), P('bow', 'Big Bow', 40), P('antenna', 'Alien Feelers', 50), P('pumpkin', 'Pumpkin', 50), P('snowman', 'Snowman', 60), P('chef', 'Chef Hat', 50), P('burger', 'Burger', 60),
    P('halo', 'Halo', 0, { goal: 'stick8', how: 'Get 8 stickers' }), P('trophy', 'Trophy', 0, { goal: 'cupOne', how: 'Win a cup' }),
  ],
  back: [
    P('none', 'Nothing'), P('wing', 'Spoiler'), P('bigwing', 'Mega Spoiler', 50), P('key', 'Wind-up Key', 60), P('balloons', 'Balloons', 70),
    P('butterfly', 'Butterfly', 70), P('bat', 'Bat Wings', 80), P('jets', 'Jet Engines', 90),
    P('cape', 'Super Cape', 70), P('tail', 'Fox Tail', 60), P('board', 'Surfboard', 60), P('windmill', 'Windmill', 70), P('dish', 'Space Dish', 80), P('pencils', 'Pencil Rockets', 80),
    P('dragonwings', 'Dragon Wings', 0, { goal: 'cupAll', how: 'Win all five cups' }),
  ],
  trail: [
    P('smoke', 'Smoke'), P('stars', 'Stars', 40), P('bubbles', 'Bubbles', 40), P('hearts', 'Hearts', 40), P('confetti', 'Confetti', 50),
    P('fire', 'Fire', 70), P('rainbow', 'Rainbow', 90),
    P('snow', 'Snow', 50), P('notes', 'Music', 50), P('slime', 'Slime', 50), P('bolts', 'Lightning', 70), P('coins', 'Gold Coins', 0, { goal: 'stickAll', how: 'Fill the sticker book' }),
  ],
  horn: [
    P('beep', 'Beep Beep'), P('honk', 'Big Honk', 30), P('boing', 'Boing', 30), P('quack', 'Quack', 40), P('moo', 'Moo', 40),
    P('fart', 'Fart', 50), P('fanfare', 'Fanfare', 60), P('roar', 'Dino Roar', 60),
    P('meow', 'Meow', 40), P('train', 'Train', 50), P('alien', 'Alien', 50), P('sheep', 'Sheep', 40), P('ding', 'Doorbell', 30), P('ghost', 'Spooky Wail', 50),
  ],
};
export const SLOTS = Object.keys(PARTS);

export const part = (slot, id) => PARTS[slot].find(p => p.id === id) || PARTS[slot][0];
export const isFree = p => !p.cost && !p.goal;

export const STARTER = { body: 'racer', paint: 'red', trim: 'white', pattern: 'stripes', wheels: 'classic', topper: 'none', back: 'wing', trail: 'smoke', horn: 'beep', num: 7 };

// Force anything (old saves, shared links) into a legal car.
export function cleanCar(c) {
  const out = {};
  for (const s of SLOTS) out[s] = part(s, c && c[s]).id;
  const n = c && c.num !== undefined && c.num !== null ? Number(c.num) : -1;
  out.num = Number.isInteger(n) && n >= 0 && n <= 99 ? n : -1;
  return out;
}

const car = (body, paint, trim, pattern, wheels, topper, back, trail, num) => ({ body, paint, trim, pattern, wheels, topper, back, trail, horn: 'beep', num });
export const RIVALS = [
  { name: 'Noodle', config: car('buggy', 'yellow', 'red', 'spots', 'pizza', 'propeller', 'none', 'stars', 3) },
  { name: 'Big Carl', config: car('truck', 'green', 'yellow', 'camo', 'monster', 'siren', 'none', 'smoke', 88) },
  { name: 'Zip', config: car('formula', 'blue', 'white', 'bolt', 'classic', 'none', 'bigwing', 'fire', 1) },
  { name: 'Marmalade', config: car('hotrod', 'orange', 'black', 'tiger', 'retro', 'ears', 'none', 'confetti', 9) },
  { name: 'Sir Quack', config: car('duck', 'yellow', 'orange', 'none', 'button', 'viking', 'none', 'bubbles', -1) },
  { name: 'Pickle', config: car('dino', 'lime', 'purple', 'spots', 'ball', 'none', 'key', 'smoke', 12) },
  { name: 'Dot', config: car('van', 'pink', 'white', 'spots', 'donut', 'none', 'balloons', 'hearts', 22) },
  { name: 'Finn', config: car('shark', 'teal', 'white', 'none', 'record', 'party', 'jets', 'bubbles', 40) },
  { name: 'Captain Crumb', config: car('pirate', 'choc', 'red', 'none', 'cookie', 'none', 'none', 'smoke', 13) },
  { name: 'Queen Bea', config: car('bee', 'yellow', 'black', 'none', 'smiley', 'none', 'none', 'stars', 64) },
  { name: 'Zorp', config: car('saucer', 'lime', 'purple', 'none', 'eye', 'antenna', 'none', 'slime', -1) },
  { name: 'Shelly', config: car('snail', 'coral', 'purple', 'none', 'lolly', 'bow', 'none', 'hearts', 2) },
];
