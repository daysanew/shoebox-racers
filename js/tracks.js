// The six rooms. Medal times are bronze, silver, gold and platinum, in seconds,
// for a whole time trial. `kind` below 1 slows the rivals in a beginner room. Points are [x, height, z]; y is up. Lap order is list order.
export const TRACKS = [
  {
    id: 'playroom', laps: 3, kind: 0.97, medals: [50, 43, 39.5, 37.5], name: 'Playroom Rug', blurb: 'Wide and friendly. Mind the wind-up mouse.', seed: 4, width: 8.2,
    pts: [[0, 1, 90], [60, 1, 92], [112, 1, 70], [124, 2, 18], [92, 5, -16], [44, 8, -8], [6, 8, -34], [-30, 5, -82], [-88, 2, -86], [-120, 1, -40], [-104, 1, 14], [-112, 1, 62], [-64, 1, 92]],
    features: { ramps: 1, boxes: 3, pads: 3, sticky: 0, movers: 1, coins: 7 },
  },
  {
    id: 'kitchen', laps: 3, medals: [76, 63, 57.7, 54.7], name: 'Breakfast Table', blurb: 'One big loop, spilled milk, rolling oranges.', seed: 9, width: 7.6,
    pts: [[-20, 1, 96], [40, 1, 100], [100, 1, 96], [136, 1, 60], [110, 2, 22], [60, 4, 26], [28, 6, -6], [58, 6, -48], [112, 4, -52], [132, 2, -92], [84, 1, -118], [10, 1, -112], [-62, 1, -108], [-112, 1, -76], [-92, 1, -28], [-124, 1, 22], [-100, 1, 78]],
    loops: [{ at: 0.655, r: 13, side: 1 }],
    features: { ramps: 1, boxes: 3, pads: 3, sticky: 2, movers: 1, coins: 8 },
  },
  {
    id: 'garden', laps: 2, medals: [63, 55, 48.7, 46], name: 'Backyard Jungle', blurb: 'Up the big hill and through the mushrooms.', seed: 21, width: 7.2,
    pts: [[0, 1, 70], [56, 1, 84], [108, 1, 58], [104, 1, 6], [58, 2, -22], [10, 4, -4], [-28, 9, 34], [-72, 13, 62], [-124, 9, 40], [-126, 4, -14], [-84, 2, -40], [-90, 1, -92], [-30, 1, -116], [40, 1, -96], [88, 2, -74], [130, 5, -102], [156, 7, -50], [152, 5, 30], [130, 3, 96], [70, 2, 128], [0, 2, 122], [-52, 1, 108], [-46, 1, 78]],
    features: { ramps: 2, boxes: 4, pads: 3, sticky: 2, movers: 2, coins: 9 },
  },
  {
    id: 'sandbox', laps: 2, medals: [64, 53, 49.6, 47], name: 'Sandcastle Sprint', blurb: 'Two loops and a long drift round the castle.', seed: 33, width: 7,
    pts: [[-60, 1, 104], [0, 1, 108], [64, 1, 104], [118, 1, 84], [128, 1, 34], [88, 2, 8], [40, 4, 28], [-6, 5, 14], [4, 5, -30], [52, 4, -40], [104, 2, -38], [136, 1, -76], [100, 1, -118], [36, 1, -116], [-30, 1, -112], [-96, 1, -108], [-134, 1, -70], [-104, 2, -34], [-60, 3, -46], [-44, 3, -8], [-86, 2, 16], [-134, 1, 34], [-124, 1, 86]],
    loops: [{ at: 0.06, r: 12, side: 1 }, { at: 0.602, r: 14, side: -1 }],
    features: { ramps: 1, boxes: 4, pads: 3, sticky: 3, movers: 2, coins: 9 },
  },
  {
    id: 'tree', laps: 3, medals: [78, 60.5, 56.3, 53.3], name: 'Under the Tree', blurb: 'Christmas Eve, lights on, bends everywhere.', seed: 47, width: 6.8,
    pts: [[0, 1, 118], [54, 1, 122], [104, 2, 104], [118, 4, 58], [86, 7, 30], [92, 11, -16], [130, 13, -46], [118, 10, -98], [68, 6, -106], [40, 3, -72], [2, 1, -62], [-34, 1, -88], [-84, 1, -110], [-128, 2, -80], [-116, 4, -32], [-74, 6, -20], [-62, 7, 18], [-104, 6, 38], [-138, 4, 72], [-106, 2, 116], [-52, 1, 108]],
    features: { ramps: 2, boxes: 4, pads: 3, sticky: 2, movers: 2, coins: 10 },
  },
  {
    id: 'night', laps: 2, medals: [67, 58, 52, 49], name: 'Lights Out', blurb: 'Glow in the dark. Three loops. Good luck.', seed: 58, width: 6.4,
    pts: [[-10, 2, 112], [50, 2, 116], [112, 2, 110], [148, 4, 70], [120, 7, 34], [74, 9, 44], [36, 11, 16], [62, 13, -22], [118, 11, -20], [150, 7, -58], [122, 3, -104], [64, 2, -112], [0, 2, -114], [-64, 2, -108], [-104, 3, -80], [-74, 5, -46], [-24, 7, -52], [-6, 8, -18], [-46, 9, 2], [-100, 7, -14], [-144, 4, 12], [-140, 2, 72], [-84, 2, 104]],
    loops: [{ at: 0.065, r: 12, side: -1 }, { at: 0.49, r: 14, side: 1 }, { at: 0.555, r: 12, side: -1, shift: 12 }],
    features: { ramps: 1, boxes: 4, pads: 4, sticky: 2, movers: 3, coins: 9 },
  },
];

// skills: how good the five rivals are, 0 to 1
export const SPEEDS = [
  { id: 'easy', name: 'Easy', vmax: 36, pay: 1, skills: [0.1, 0.2, 0.3, 0.35, 0.45] },
  { id: 'medium', name: 'Medium', vmax: 43, pay: 1.3, skills: [0.35, 0.5, 0.6, 0.7, 0.8] },
  { id: 'hard', name: 'Hard', vmax: 50, pay: 1.7, skills: [0.75, 0.85, 0.9, 0.95, 1] },
];
export const TRIAL_VMAX = 46;
