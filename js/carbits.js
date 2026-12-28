// Small pieces shared by all the car bodies.
import { THREE, lathe, ball, cyl, box } from './kit.js';
import { MAT as m } from './paint.js';
const PI = Math.PI;

export function driver(k, trim, x, y, z, s = 1) { // peg doll in a helmet
  k.add(lathe([[0, 0], [0.3, 0], [0.27, 0.3], [0.16, 0.42], [0, 0.45]], 14), trim, [x, y, z], [0, 0, 0], s);
  k.add(ball(0.27, 16, 12), m.wood, [x, y + 0.6 * s, z], [0, 0, 0], s);
  k.add(new THREE.SphereGeometry(0.31, 16, 10, 0, PI * 2, 0, PI * 0.52), trim, [x, y + 0.63 * s, z + 0.02], [0.12, 0, 0], s);
  k.both(ball(0.035, 6, 5), m.black, [x + 0.09 * s, y + 0.58 * s, z - 0.25 * s], [0, 0, 0], s);
}
export const eyes = (k, x, y, z, r = 0.16) => { k.both(ball(r, 12, 10), m.white, [x, y, z]); k.both(ball(r * 0.55, 10, 8), m.black, [x + r * 0.35, y + r * 0.05, z - r * 0.68]); };
export const lamps = (k, x, y, z, r = 0.14) => k.both(cyl(r, r, 0.1, 14), m.lamp, [x, y, z], [PI / 2, 0, 0]);
export const tails = (k, x, y, z) => k.both(box(0.34, 0.14, 0.06), m.tail, [x, y, z]);
