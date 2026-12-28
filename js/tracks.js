// The rooms. Medal times are bronze, silver, gold and platinum, in seconds, for a
// whole time trial; `backMedals` are for the same room driven backwards. `need` is how
// many rooms want a top-three finish before this one opens. `kind` below 1 slows the rivals in a beginner room. Points are [x, height, z]; y is up. Lap order is list order.
export const TRACKS = [
  {
    id: 'playroom', laps: 3, need: 0, kind: 0.97, medals: [50, 43, 39.5, 37.5], backMedals: [51, 42, 41.5, 37.5], name: 'Playroom Rug', blurb: 'Wide and friendly. Mind the wind-up mouse.', seed: 4, width: 8.2,
    pts: [[0, 1, 90], [60, 1, 92], [112, 1, 70], [124, 2, 18], [92, 5, -16], [44, 8, -8], [6, 8, -34], [-30, 5, -82], [-88, 2, -86], [-120, 1, -40], [-104, 1, 14], [-112, 1, 62], [-64, 1, 92]],
    features: { ramps: 1, boxes: 3, pads: 3, sticky: 0, movers: 1, coins: 7 },
  },
  {
    id: 'kitchen', laps: 3, need: 0, medals: [76, 63, 57.7, 54.7], backMedals: [72.5, 59, 57, 54.5], name: 'Breakfast Table', blurb: 'One big loop, spilled milk, rolling oranges.', seed: 9, width: 7.6,
    pts: [[-20, 1, 96], [40, 1, 100], [100, 1, 96], [136, 1, 60], [110, 2, 22], [60, 4, 26], [28, 6, -6], [58, 6, -48], [112, 4, -52], [132, 2, -92], [84, 1, -118], [10, 1, -112], [-62, 1, -108], [-112, 1, -76], [-92, 1, -28], [-124, 1, 22], [-100, 1, 78]],
    loops: [{ at: 0.655, r: 13, side: 1 }],
    features: { ramps: 1, boxes: 3, pads: 3, sticky: 2, movers: 1, coins: 8 },
  },
  {
    id: 'garden', laps: 2, need: 1, medals: [63, 55, 48.7, 46], backMedals: [61.5, 52, 48.5, 46.5], name: 'Backyard Jungle', blurb: 'Up the big hill and through the mushrooms.', seed: 21, width: 7.2,
    pts: [[0, 1, 70], [56, 1, 84], [108, 1, 58], [104, 1, 6], [58, 2, -22], [10, 4, -4], [-28, 9, 34], [-72, 13, 62], [-124, 9, 40], [-126, 4, -14], [-84, 2, -40], [-90, 1, -92], [-30, 1, -116], [40, 1, -96], [88, 2, -74], [130, 5, -102], [156, 7, -50], [152, 5, 30], [130, 3, 96], [70, 2, 128], [0, 2, 122], [-52, 1, 108], [-46, 1, 78]],
    features: { ramps: 2, boxes: 4, pads: 3, sticky: 2, movers: 2, coins: 9 },
  },
  {
    id: 'sandbox', laps: 2, need: 2, medals: [64, 53, 49.6, 47], backMedals: [64.5, 51, 49, 47], name: 'Sandcastle Sprint', blurb: 'Two loops and a long drift round the castle.', seed: 33, width: 7,
    pts: [[-60, 1, 104], [0, 1, 108], [64, 1, 104], [118, 1, 84], [128, 1, 34], [88, 2, 8], [40, 4, 28], [-6, 5, 14], [4, 5, -30], [52, 4, -40], [104, 2, -38], [136, 1, -76], [100, 1, -118], [36, 1, -116], [-30, 1, -112], [-96, 1, -108], [-134, 1, -70], [-104, 2, -34], [-60, 3, -46], [-44, 3, -8], [-86, 2, 16], [-134, 1, 34], [-124, 1, 86]],
    loops: [{ at: 0.06, r: 12, side: 1 }, { at: 0.602, r: 14, side: -1 }],
    features: { ramps: 1, boxes: 4, pads: 3, sticky: 3, movers: 2, coins: 9 },
  },
  {
    id: 'tree', laps: 3, need: 3, medals: [78, 60.5, 56.3, 53.3], backMedals: [73.5, 58.5, 54.5, 52], name: 'Under the Tree', blurb: 'Christmas Eve, lights on, bends everywhere.', seed: 47, width: 6.8,
    pts: [[0, 1, 118], [54, 1, 122], [104, 2, 104], [118, 4, 58], [86, 7, 30], [92, 11, -16], [130, 13, -46], [118, 10, -98], [68, 6, -106], [40, 3, -72], [2, 1, -62], [-34, 1, -88], [-84, 1, -110], [-128, 2, -80], [-116, 4, -32], [-74, 6, -20], [-62, 7, 18], [-104, 6, 38], [-138, 4, 72], [-106, 2, 116], [-52, 1, 108]],
    features: { ramps: 2, boxes: 4, pads: 3, sticky: 2, movers: 2, coins: 10 },
  },
  {
    id: 'night', laps: 2, need: 4, medals: [67, 58, 52, 49], backMedals: [68.5, 55.5, 52.5, 50.5], name: 'Lights Out', blurb: 'Glow in the dark. Three loops. Good luck.', seed: 58, width: 6.4,
    pts: [[-10, 2, 112], [50, 2, 116], [112, 2, 110], [148, 4, 70], [120, 7, 34], [74, 9, 44], [36, 11, 16], [62, 13, -22], [118, 11, -20], [150, 7, -58], [122, 3, -104], [64, 2, -112], [0, 2, -114], [-64, 2, -108], [-104, 3, -80], [-74, 5, -46], [-24, 7, -52], [-6, 8, -18], [-46, 9, 2], [-100, 7, -14], [-144, 4, 12], [-140, 2, 72], [-84, 2, 104]],
    loops: [{ at: 0.065, r: 12, side: -1 }, { at: 0.49, r: 14, side: 1 }, { at: 0.555, r: 12, side: -1, shift: 12 }],
    features: { ramps: 0, boxes: 4, pads: 4, sticky: 2, movers: 3, coins: 9 }, // three loops leave no room for a jump
  },
  {
    id: 'bath', laps: 3, need: 2, kind: 0.98, medals: [70, 59, 54, 51.5], backMedals: [71, 60, 52, 49.5], name: 'Bath Time', blurb: 'Wide and splashy, but the soap is slippery.', seed: 71, width: 8,
    pts: [[-10, 1, 104], [52, 1, 106], [108, 2, 88], [132, 4, 40], [106, 7, -4], [56, 9, -14], [18, 8, -46], [40, 5, -92], [2, 2, -116], [-58, 1, -110], [-112, 1, -88], [-128, 1, -34], [-90, 1, -10], [-34, 1, -4], [-2, 1, 28], [-34, 1, 58], [-84, 1, 56], [-124, 1, 80], [-78, 1, 108]],
    features: { ramps: 1, boxes: 4, pads: 3, sticky: 1, movers: 2, coins: 9, ice: 2 },
  },
  {
    id: 'snow', laps: 2, need: 3, medals: [62.5, 49.5, 47, 45], backMedals: [61.5, 49.5, 49, 45.5], name: 'Snow Day', blurb: 'Icy bends charge your drift faster. Watch for penguins.', seed: 83, width: 7.4,
    pts: [[10, 1, 116], [72, 1, 114], [128, 1, 92], [142, 3, 38], [108, 7, 4], [62, 10, 24], [18, 12, 48], [-24, 11, 22], [-8, 8, -26], [44, 5, -40], [98, 3, -52], [136, 1, -88], [92, 1, -120], [28, 1, -112], [-34, 1, -118], [-94, 1, -112], [-138, 1, -74], [-112, 2, -26], [-76, 3, 4], [-116, 3, 38], [-138, 2, 84], [-92, 1, 118], [-42, 1, 112]],
    loops: [{ at: 0.56, r: 12, side: -1 }],
    features: { ramps: 1, boxes: 4, pads: 3, sticky: 0, movers: 2, coins: 9, ice: 4 },
  },
  {
    id: 'desk', laps: 3, need: 4, medals: [74, 60, 56.5, 54], backMedals: [71, 60.5, 58, 55.5], name: 'Homework Desk', blurb: 'Bouncy rubbers and paper planes. Better than homework.', seed: 97, width: 7.2,
    pts: [[-40, 1, 98], [20, 1, 102], [84, 1, 100], [130, 1, 70], [112, 1, 28], [62, 1, 30], [40, 2, -4], [76, 4, -34], [128, 6, -52], [120, 6, -102], [62, 5, -116], [4, 4, -98], [-28, 3, -58], [-70, 1, -40], [-122, 1, -58], [-146, 1, -14], [-108, 1, 22], [-134, 1, 66], [-96, 1, 100]],
    loops: [{ at: 0.085, r: 13, side: 1 }],
    features: { ramps: 1, boxes: 4, pads: 3, sticky: 2, movers: 2, coins: 9, bounces: 2 },
  },
  {
    id: 'attic', laps: 2, need: 5, medals: [67.5, 52.5, 51, 49], backMedals: [67.5, 55.5, 51.5, 49.5], name: 'Spooky Attic', blurb: 'Two loops, green slime and one friendly ghost. Maybe two.', seed: 113, width: 6.9,
    pts: [[-30, 1, 112], [28, 1, 116], [90, 1, 112], [138, 2, 82], [128, 4, 32], [82, 6, 18], [44, 8, 50], [2, 10, 62], [-24, 11, 22], [10, 11, -14], [64, 9, -26], [116, 7, -36], [142, 4, -80], [106, 2, -118], [44, 1, -114], [-18, 1, -118], [-84, 1, -114], [-136, 1, -84], [-122, 2, -34], [-76, 3, -14], [-88, 3, 34], [-136, 2, 60], [-122, 1, 108], [-78, 1, 114]],
    loops: [{ at: 0.057, r: 12, side: -1 }, { at: 0.605, r: 14, side: 1 }],
    features: { ramps: 1, boxes: 4, pads: 3, sticky: 3, movers: 3, coins: 9 },
  },
  {
    id: 'work', laps: 3, need: 6, medals: [81, 65, 62, 59.5], backMedals: [81, 62.5, 60, 57.5], name: 'Fix-It Workshop', blurb: 'Tight corners, big springs, runaway tyres.', seed: 131, width: 6.8,
    pts: [[0, 1, 104], [58, 1, 106], [106, 1, 86], [112, 1, 40], [72, 1, 18], [34, 1, 42], [-4, 1, 36], [-8, 2, -4], [40, 4, -24], [94, 6, -20], [134, 7, -50], [116, 6, -96], [66, 4, -92], [24, 3, -66], [-20, 2, -86], [-50, 1, -122], [-102, 1, -110], [-128, 1, -62], [-92, 1, -28], [-62, 1, 6], [-98, 1, 40], [-114, 1, 86], [-62, 1, 104]],
    features: { ramps: 1, boxes: 4, pads: 3, sticky: 2, movers: 2, coins: 10, bounces: 2 },
  },
  {
    id: 'space', laps: 2, need: 7, gravity: 15, medals: [65.5, 55.5, 54, 51.5], backMedals: [64.5, 55.5, 52.5, 50], name: 'Moon Base', blurb: 'Hardly any gravity. Jumps go on for ever.', seed: 151, width: 6.6,
    pts: [[-50, 2, 116], [10, 2, 120], [74, 2, 116], [132, 3, 96], [150, 5, 46], [114, 8, 14], [66, 10, 34], [24, 12, 60], [-18, 14, 34], [2, 14, -8], [52, 12, -28], [108, 9, -40], [150, 6, -76], [116, 3, -116], [56, 2, -118], [-6, 2, -120], [-72, 2, -114], [-130, 2, -92], [-138, 4, -40], [-90, 6, -28], [-54, 7, 2], [-84, 6, 38], [-138, 4, 58], [-130, 2, 106], [-90, 2, 116]],
    loops: [{ at: 0.09, r: 15, side: 1 }],
    features: { ramps: 3, jump: 66, boxes: 4, pads: 3, sticky: 1, movers: 2, coins: 10, bounces: 1 },
  },
];

// A track number below 128 is a room; add 128 for the same room backwards. The number goes
// into shared links, so rooms must stay in this order and new ones go at the end.
export const BACK = 128;
const defs = new Map();
export function trackDef(i) {
  if (!defs.has(i)) {
    const t = TRACKS[i % BACK], back = i >= BACK;
    defs.set(i, t && { ...t, i, back, theme: t.id, id: back ? t.id + '-back' : t.id, name: back ? t.name + ' Backwards' : t.name, short: t.name, medals: back ? t.backMedals : t.medals });
  }
  return defs.get(i);
}

// A few races, one table. The last cup is only for people who have won the others.
export const CUPS = [
  { id: 'toybox', name: 'Toybox Cup', rooms: [0, 1, 2], c: '#e3262e' },
  { id: 'sparkle', name: 'Sparkle Cup', rooms: [3, 4, 5], c: '#1f9d49' },
  { id: 'chilly', name: 'Splash Cup', rooms: [6, 7, 8], c: '#1767d8' },
  { id: 'cosmic', name: 'Cosmic Cup', rooms: [9, 10, 11], c: '#7a35c9' },
  { id: 'backwards', name: 'Backwards Cup', rooms: [128, 135, 133, 139], c: '#23242b', last: true },
];
export const CUP_POINTS = [10, 8, 6, 4, 3, 2];

// skills: how good the five rivals are, 0 to 1
export const SPEEDS = [
  { id: 'easy', name: 'Easy', vmax: 36, pay: 1, skills: [0.1, 0.2, 0.3, 0.35, 0.45] },
  { id: 'medium', name: 'Medium', vmax: 43, pay: 1.3, skills: [0.35, 0.5, 0.6, 0.7, 0.8] },
  { id: 'hard', name: 'Hard', vmax: 50, pay: 1.7, skills: [0.75, 0.85, 0.9, 0.95, 1] },
];
export const TRIAL_VMAX = 46;
