// Builds a toy car from a config. Front of the car points to -z, wheels touch y = 0.
import { THREE, Kit, side, slab, box, ball, cyl, cone, torus, lathe, tube, flat, crease } from './kit.js';
import { MAT as m, paintMat, trimMat, numberMat, wheelMats } from './paint.js';

const PI = Math.PI;

function driver(k, trim, x, y, z, s = 1) { // peg doll in a helmet
  k.add(lathe([[0, 0], [0.3, 0], [0.27, 0.3], [0.16, 0.42], [0, 0.45]], 14), trim, [x, y, z], [0, 0, 0], s);
  k.add(ball(0.27, 16, 12), m.wood, [x, y + 0.6 * s, z], [0, 0, 0], s);
  k.add(new THREE.SphereGeometry(0.31, 16, 10, 0, PI * 2, 0, PI * 0.52), trim, [x, y + 0.63 * s, z + 0.02], [0.12, 0, 0], s);
  k.both(ball(0.035, 6, 5), m.black, [x + 0.09 * s, y + 0.58 * s, z - 0.25 * s], [0, 0, 0], s);
}
const eyes = (k, x, y, z, r = 0.16) => { k.both(ball(r, 12, 10), m.white, [x, y, z]); k.both(ball(r * 0.55, 10, 8), m.black, [x + r * 0.35, y + r * 0.05, z - r * 0.68]); };
const lamps = (k, x, y, z, r = 0.14) => k.both(cyl(r, r, 0.1, 14), m.lamp, [x, y, z], [PI / 2, 0, 0]);
const tails = (k, x, y, z) => k.both(box(0.34, 0.14, 0.06), m.tail, [x, y, z]);

// Each body returns where the extras bolt on.
const BODIES = {
  racer(k, P, T) {
    k.add(side([[-1.9, 0.3], [-1.88, 0.55, 0.15], [-0.95, 0.84, 0.3], [0.1, 0.92, 0.3], [1.5, 1.0, 0.2], [1.86, 0.9, 0.1], [1.86, 0.3]], 1.96, { bevel: 0.14 }), P);
    k.add(side([[-0.85, 0.8], [-0.1, 1.4, 0.25], [0.78, 1.42, 0.25], [1.5, 0.92]], 1.56, { bevel: 0.16 }), m.glass);
    k.add(side([[-0.12, 1.36, 0.04], [0.02, 1.46, 0.06], [0.7, 1.47, 0.06], [0.88, 1.36, 0.04]], 1.34, { bevel: 0.04 }), P);
    k.add(slab(2.02, 0.16, 0.36, 0.08), T, [0, 0.34, -1.78]); k.add(slab(2.02, 0.16, 0.3, 0.08), T, [0, 0.36, 1.76]);
    k.both(slab(0.12, 0.14, 1.3, 0.05), T, [0.98, 0.36, 0]);
    lamps(k, 0.66, 0.6, -1.84); tails(k, 0.62, 0.78, 1.87); k.both(cyl(0.08, 0.08, 0.2, 10), m.chrome, [0.4, 0.34, 1.95], [PI / 2, 0, 0]);
    return { top: [0, 1.47, 0.35], back: [0, 1.0, 1.55], nose: [0, 0.7, -1.4], zf: -1.16, zr: 1.14, x: 0.92, r: 0.43, num: [0.99, 0.66, 0.05, 0.5], roof: [0, 1.485, 0.36, 0.62] };
  },
  buggy(k, P, T) {
    k.add(side([[-1.7, 0.42], [-1.78, 0.72, 0.2], [-0.8, 0.98, 0.3], [-0.35, 0.96, 0.1], [-0.2, 0.7, 0.2], [0.75, 0.7, 0.2], [0.9, 1.05, 0.1], [1.55, 1.08, 0.2], [1.7, 0.42]], 1.5, { bevel: 0.14 }), P);
    k.both(slab(0.42, 0.12, 1.0, 0.06), T, [0.9, 1.0, -1.15], [0.12, 0, 0]); k.both(slab(0.46, 0.12, 1.1, 0.06), T, [0.92, 1.06, 1.1], [-0.1, 0, 0]);
    for (const x of [-0.62, 0.62]) k.add(tube([[x, 0.85, -0.55], [x * 0.95, 1.62, -0.15], [x * 0.95, 1.7, 0.6], [x, 1.0, 1.2]], 0.055, 18, 7), m.dark);
    k.add(tube([[-0.59, 1.66, -0.1], [0, 1.7, -0.1], [0.59, 1.66, -0.1]], 0.05, 4, 7), m.dark); k.add(tube([[-0.59, 1.7, 0.6], [0, 1.73, 0.6], [0.59, 1.7, 0.6]], 0.05, 4, 7), m.dark);
    k.add(slab(1.2, 0.07, 0.8, 0.05), P, [0, 1.76, 0.26]);
    driver(k, T, 0, 0.72, 0.28); lamps(k, 0.42, 0.98, -1.42, 0.17); lamps(k, 0.3, 1.86, -0.12, 0.1);
    k.add(torus(0.27, 0.12, 8, 18), m.rubber, [0, 0.95, 1.72]); k.add(cyl(0.18, 0.18, 0.12, 12), m.chrome, [0, 0.95, 1.72], [PI / 2, 0, 0]);
    return { top: [0, 1.8, 0.3], back: [0, 1.12, 1.4], nose: [0, 0.95, -1.2], zf: -1.18, zr: 1.12, x: 0.98, r: 0.5, num: [0.765, 0.7, 0.28, 0.36], roof: [0, 1.805, 0.26, 0.5] };
  },
  truck(k, P, T) {
    k.add(side([[-1.9, 0.72], [-1.92, 1.2, 0.15], [-0.85, 1.32, 0.1], [1.9, 1.32, 0.08], [1.9, 0.72]], 1.96, { bevel: 0.1 }), P);
    k.add(side([[-0.95, 1.25], [-0.5, 1.98, 0.18], [0.42, 2.0, 0.12], [0.5, 1.25]], 1.72, { bevel: 0.12 }), m.glass);
    k.add(slab(1.66, 0.14, 1.0, 0.1), P, [0, 2.0, -0.04]); k.add(box(1.6, 0.06, 1.22), m.dark, [0, 1.33, 1.18]);
    k.both(slab(0.12, 0.26, 1.35, 0.06), P, [0.92, 1.42, 1.18]); k.add(slab(1.9, 0.26, 0.12, 0.06), P, [0, 1.42, 1.84]);
    k.add(slab(2.04, 0.26, 0.3, 0.1), T, [0, 0.76, -1.88]); k.add(slab(2.04, 0.2, 0.26, 0.1), T, [0, 0.76, 1.88]); k.both(cyl(0.07, 0.07, 1.1, 10), m.chrome, [0.7, 1.85, 0.62]);
    k.add(slab(1.1, 0.3, 0.08, 0.05), m.dark, [0, 1.02, -1.93]); lamps(k, 0.74, 1.04, -1.95, 0.16); tails(k, 0.74, 1.1, 1.92); k.add(box(1.2, 0.3, 2.4), m.dark, [0, 0.62, 0]);
    return { top: [0, 2.08, -0.04], back: [0, 1.5, 1.6], nose: [0, 1.32, -1.35], zf: -1.18, zr: 1.18, x: 1.0, r: 0.62, num: [0.985, 1.02, 0, 0.42], roof: [0, 2.085, -0.04, 0.66] };
  },
  hotrod(k, P, T) {
    k.add(side([[-1.7, 0.42], [-1.72, 0.8, 0.08], [-0.2, 0.92, 0.1], [0.1, 0.92, 0.1], [1.3, 1.02, 0.3], [1.72, 0.7, 0.3], [1.6, 0.36]], 1.3, { bevel: 0.12 }), P);
    k.add(side([[-0.15, 0.85], [0.05, 1.4, 0.12], [1.05, 1.42, 0.3], [1.55, 0.85]], 1.36, { bevel: 0.14 }), P); k.add(side([[-0.18, 0.96, 0.03], [-0.02, 1.32, 0.03], [0.2, 1.32, 0.03], [0.2, 0.96, 0.03]], 1.14, { bevel: 0.02 }), m.glass);
    k.both(slab(0.06, 0.28, 0.58, 0.05), m.glass, [0.67, 1.16, 0.6]); k.add(slab(1.0, 0.24, 0.8, 0.05), m.dark, [0, 0.98, -0.85]);
    for (let i = 0; i < 4; i++) { k.both(tube([[0.35, 1.02, -1.18 + i * 0.22], [0.62, 1.06, -1.16 + i * 0.22], [0.74, 0.7, -1.06 + i * 0.22]], 0.055, 8, 7), m.chrome, [0, 0, 0]); }
    k.add(slab(0.5, 0.26, 0.6, 0.08), m.chrome, [0, 1.2, -0.85]); k.add(slab(0.44, 0.22, 0.3, 0.06), T, [0, 1.42, -0.9]);
    k.add(slab(0.8, 0.5, 0.1, 0.12), m.chrome, [0, 0.72, -1.74]); lamps(k, 0.62, 0.86, -1.62, 0.17); tails(k, 0.42, 0.72, 1.76);
    k.both(side([[0.5, 0.55], [0.75, 1.02, 0.2], [1.6, 1.0, 0.2], [1.85, 0.6, 0.1], [1.65, 0.62, 0.1], [1.15, 0.86, 0.3], [0.72, 0.6, 0.1]], 0.42, { bevel: 0.06 }), T, [0.88, 0.06, 0]);
    return { top: [0, 1.44, 0.6], back: [0, 1.16, 1.42], nose: [0, 0.9, -1.45], zf: -1.3, zr: 1.12, x: 0.94, r: 0.42, rr: 0.56, num: [0.675, 0.7, -0.1, 0.38], roof: [0, 1.445, 0.62, 0.56] };
  },
  van(k, P, T) {
    k.add(side([[-1.8, 0.36], [-1.82, 0.95, 0.15], [-1.3, 1.1, 0.15], [-0.95, 1.95, 0.2], [1.7, 1.98, 0.2], [1.76, 0.36]], 1.9, { bevel: 0.14 }), P);
    k.add(side([[-1.42, 1.14, 0.04], [-1.12, 1.78, 0.08], [-0.6, 1.78, 0.04], [-0.6, 1.14, 0.04]], 1.94, { bevel: 0.04 }), m.glass);
    k.add(slab(1.5, 0.58, 0.05, 0.08), m.glass, [0, 1.46, -1.2], [-0.4, 0, 0]);
    k.both(slab(0.06, 0.6, 1.2, 0.05), m.cream, [0.96, 1.4, 0.6]); k.both(slab(0.34, 0.06, 1.32, 0.04), T, [1.1, 1.78, 0.6], [0, 0, -0.3]); k.both(slab(0.14, 0.08, 1.3, 0.04), T, [1.0, 1.06, 0.6]);
    k.add(slab(1.98, 0.16, 0.2, 0.06), T, [0, 0.42, -1.82]); lamps(k, 0.66, 0.74, -1.84); tails(k, 0.66, 0.7, 1.78);
    k.add(cone(0.34, 0.8, 16), m.waffle, [0, 2.34, 0.95], [PI, 0, 0]); k.add(ball(0.38), m.pink, [0, 2.86, 0.95]); k.add(ball(0.3), m.cream, [0, 3.2, 0.95]); k.add(ball(0.11, 10, 8), m.red, [0, 3.52, 0.95]);
    return { top: [0, 1.98, -0.35], back: [0, 1.7, 1.72], nose: [0, 1.06, -1.55], zf: -1.1, zr: 1.12, x: 0.9, r: 0.42, num: [0.965, 0.74, -0.35, 0.42], rear: [0, 1.35, 1.775, 0.6] };
  },
  formula(k, P, T) {
    k.add(side([[-2.0, 0.34], [-2.0, 0.44, 0.05], [-0.6, 0.78, 0.4], [-0.25, 0.8, 0.1], [0.4, 0.62, 0.1], [0.55, 1.2, 0.12], [0.95, 1.16, 0.3], [1.85, 0.66, 0.2], [1.85, 0.34]], 0.84, { bevel: 0.16 }), P);
    k.both(side([[-0.35, 0.3], [-0.3, 0.68, 0.1], [0.5, 0.72, 0.4], [1.5, 0.44, 0.1], [1.5, 0.3]], 0.56, { bevel: 0.1 }), P, [0.62, 0, 0]);
    k.add(slab(2.0, 0.07, 0.42, 0.05), T, [0, 0.3, -1.88]); k.both(slab(0.07, 0.24, 0.46, 0.04), P, [1.0, 0.38, -1.88]);
    k.add(tube([[-0.3, 0.9, 0.42], [-0.28, 1.08, -0.05], [0, 1.1, -0.28], [0.28, 1.08, -0.05], [0.3, 0.9, 0.42]], 0.045, 20, 7), m.dark); k.add(cyl(0.035, 0.035, 0.32, 8), m.dark, [0, 0.94, -0.3], [0.3, 0, 0]);
    driver(k, T, 0, 0.42, 0.2, 0.86); for (const z of [-1.24, 1.26]) k.add(cyl(0.05, 0.05, 1.8, 8), m.dark, [0, 0.48, z], [0, 0, PI / 2]); k.add(box(0.26, 0.12, 0.05), m.tail, [0, 0.56, 1.87]);
    return { top: [0, 1.22, 0.62], back: [0, 0.98, 1.6], nose: [0, 0.62, -1.3], zf: -1.24, zr: 1.26, x: 0.98, r: 0.48, wide: 1.3, num: [0.905, 0.52, 0.35, 0.26], roof: [0, 0.665, -1.05, 0.3, 0.24] };
  },
  sneaker(k, P, T) {
    k.add(side([[-1.95, 0.24, 0.1], [-2.0, 0.55, 0.12], [1.85, 0.62, 0.12], [1.9, 0.24, 0.1]], 1.7, { bevel: 0.14 }), m.white);
    k.add(side([[-1.86, 0.5, 0.1], [-1.8, 0.86, 0.35], [-0.95, 1.12, 0.3], [0.25, 1.86, 0.12], [0.62, 1.62, 0.2], [1.3, 1.62, 0.2], [1.72, 1.98, 0.12], [1.74, 0.5, 0.1]], 1.5, { bevel: 0.24 }), P);
    k.add(side([[-1.98, 0.48, 0.1], [-1.9, 0.86, 0.36], [-1.3, 0.98, 0.1], [-1.24, 0.5, 0.05]], 1.6, { bevel: 0.24 }), m.white); k.add(side([[1.5, 0.5, 0.05], [1.5, 1.3, 0.1], [1.8, 1.4, 0.1], [1.82, 0.5, 0.05]], 1.54, { bevel: 0.1 }), T);
    k.add(slab(1.0, 0.1, 1.0, 0.05), m.black, [0, 1.62, 0.98]);
    for (let i = 0; i < 4; i++) k.add(slab(0.92, 0.1, 0.13, 0.05), T, [0, 1.22 + i * 0.17, -0.82 + i * 0.27], [0.55, 0, i % 2 ? 0.14 : -0.14]);
    k.both(tube([[0.05, 1.74, -0.02], [0.42, 1.98, -0.1], [0.5, 1.72, -0.05], [0.08, 1.74, 0]], 0.045, 14, 6), T, [0, 0, 0]);
    k.add(side([[-0.25, 1.4, 0.05], [0.0, 2.15, 0.12], [0.24, 2.12, 0.1], [0.1, 1.4, 0.05]], 0.8, { bevel: 0.08 }), P); lamps(k, 0.5, 0.66, -2.0, 0.12);
    return { top: [0, 1.86, 0.45], back: [0, 1.85, 1.62], nose: [0, 1.0, -1.35], zf: -1.2, zr: 1.12, x: 0.88, r: 0.42, num: [0.765, 1.02, 0.62, 0.5], rear: [0, 0.98, 1.835, 0.5] };
  },
  duck(k, P, T) {
    k.add(ball(1, 26, 18), P, [0, 0.95, 0.25], [0, 0, 0], [1.04, 0.72, 1.62]); k.add(cone(0.62, 1.0, 18), P, [0, 1.42, 1.6], [0.95, 0, 0], [1, 1, 0.55]);
    k.add(ball(0.72, 22, 16), P, [0, 1.95, -0.85]); k.add(ball(0.42, 16, 10), m.orange, [0, 1.8, -1.56], [0.1, 0, 0], [1.05, 0.3, 1]); k.add(ball(0.36, 14, 8), m.orange, [0, 1.66, -1.46], [-0.1, 0, 0], [0.9, 0.25, 0.9]);
    eyes(k, 0.36, 2.14, -1.38, 0.17); k.both(ball(0.6, 16, 12), P, [0.92, 1.1, 0.45], [0.2, 0, 0], [0.28, 0.6, 1.2]);
    k.add(slab(1.5, 0.3, 2.9, 0.12), T, [0, 0.42, 0.05]);
    return { top: [0, 2.64, -0.82], back: [0, 1.52, 1.0], nose: [0, 2.35, -1.3], zf: -1.12, zr: 1.2, x: 0.88, r: 0.42, num: [1.09, 1.12, 0.45, 0.42] };
  },
  dino(k, P, T) {
    k.add(ball(1, 24, 16), P, [0, 1.1, 0.4], [-0.18, 0, 0], [0.86, 0.78, 1.25]);
    k.add(tube([[0, 1.2, 1.0], [0, 1.15, 1.7], [0, 1.35, 2.3], [0, 1.75, 2.6]], 0.56, 20, 12, t => 1 - t * 0.9), P); k.add(tube([[0, 1.3, -0.1], [0, 1.9, -0.6], [0, 2.2, -0.85]], 0.52, 10, 14, t => 1 - t * 0.12), P);
    k.add(slab(1.0, 0.68, 1.25, 0.24), P, [0, 2.36, -1.2]); k.add(slab(0.84, 0.24, 1.0, 0.12), P, [0, 1.94, -1.2], [0.16, 0, 0]);
    for (let i = 0; i < 4; i++) k.both(cone(0.07, 0.17, 6), m.white, [0.38, 1.98, -1.68 + i * 0.22], [PI, 0, 0]);
    for (const x of [-0.18, 0.18]) k.add(cone(0.07, 0.17, 6), m.white, [x, 1.98, -1.76], [PI, 0, 0]);
    eyes(k, 0.42, 2.66, -1.2, 0.17); k.both(ball(0.05, 8, 6), m.black, [0.18, 2.52, -1.82]); k.both(tube([[0.6, 1.4, -0.55], [0.72, 1.2, -0.85], [0.6, 1.24, -1.08]], 0.11, 8, 8), P, [0, 0, 0]);
    k.add(ball(0.8, 16, 12), T, [0, 0.98, 0.0], [-0.3, 0, 0], [0.82, 0.76, 1.1]); for (let i = 0; i < 5; i++) k.add(cone(0.2 - i * 0.015, 0.42, 4), T, [0, 1.98 - i * 0.12 + (i > 3 ? -0.05 : 0), 0.1 + i * 0.42], [0.25 + i * 0.1, 0, 0], [0.4, 1, 1]);
    k.add(slab(1.5, 0.28, 2.9, 0.12), T, [0, 0.44, 0.05]);
    return { top: [0, 2.7, -1.0], back: [0, 1.72, 0.95], nose: [0, 2.7, -1.6], zf: -1.12, zr: 1.2, x: 0.88, r: 0.42, num: [0.885, 1.12, 0.45, 0.44] };
  },
  shark(k, P, T) {
    const hull = lathe([[0, -2.1], [0.2, -2.0], [0.52, -1.6], [0.8, -0.9], [0.9, -0.1], [0.78, 0.8], [0.45, 1.6], [0.2, 2.05], [0, 2.1]], 24);
    k.add(hull, P, [0, 1.05, 0], [PI / 2, 0, 0], [1.06, 1, 0.86]); k.add(hull, m.white, [0, 0.93, -0.03], [PI / 2, 0, 0], [0.99, 0.97, 0.8]);
    k.add(side([[-0.35, 1.6, 0.05], [0.42, 2.55, 0.12], [0.55, 1.6, 0.05]], 0.2, { bevel: 0.07 }), P); k.add(side([[1.6, 1.0, 0.05], [2.35, 2.0, 0.12], [2.2, 1.15, 0.2], [2.35, 0.55, 0.1], [1.7, 0.95, 0.05]], 0.18, { bevel: 0.06 }), P);
    k.both(flat([[0, 0], [0.75, -0.5], [0.78, -0.72], [0, -0.72]], 0.1), P, [0.82, 0.9, -0.55], [PI / 2 + 0.25, 0, 0]);
    k.add(ball(0.5, 18, 10), m.black, [0, 0.82, -1.42], [0.42, 0, 0], [1.08, 0.3, 0.9]);
    for (let i = -3; i <= 3; i++) k.add(cone(0.075, 0.18, 5), m.white, [i * 0.135, 0.93 - Math.abs(i) * 0.01, -1.84 + i * i * 0.045], [PI, 0, 0]);
    eyes(k, 0.55, 1.36, -1.16, 0.16); for (let i = 0; i < 3; i++) k.both(box(0.03, 0.36, 0.06), m.black, [0.9 - i * 0.006, 1.12, -0.62 + i * 0.17], [0, 0, 0.1]);
    k.add(slab(1.4, 0.24, 2.8, 0.1), T, [0, 0.4, 0]);
    return { top: [0, 1.88, -0.7], back: [0, 1.62, 1.0], nose: [0, 1.66, -1.35], zf: -1.12, zr: 1.12, x: 0.88, r: 0.42, num: [0.93, 1.16, 0.32, 0.36] };
  },
  banana(k, P, T) {
    k.add(tube([[0, 1.5, -2.05], [0, 0.95, -1.35], [0, 0.72, -0.3], [0, 0.78, 0.7], [0, 1.15, 1.6], [0, 1.75, 2.1]], 0.74, 30, 7, t => 0.24 + 0.76 * Math.sin(PI * Math.min(1, Math.max(0, t))) ** 0.6), P);
    k.add(cyl(0.13, 0.17, 0.4, 7), m.brown, [0, 1.95, 2.2], [0.6, 0, 0]); k.add(ball(0.19, 8, 6), m.brown, [0, 1.56, -2.1]);
    k.add(torus(0.5, 0.09, 8, 20), T, [0, 1.38, 0.15], [PI / 2, 0, 0]); k.add(cyl(0.5, 0.5, 0.06, 20), m.black, [0, 1.36, 0.15]); driver(k, T, 0, 1.08, 0.2);
    k.add(slab(1.4, 0.26, 2.8, 0.1), T, [0, 0.42, 0]); lamps(k, 0.3, 1.12, -1.74, 0.13);
    return { top: [0, 2.0, 0.2], back: [0, 1.5, 1.35], nose: [0, 1.62, -1.75], zf: -1.12, zr: 1.12, x: 0.88, r: 0.42, num: [0.745, 0.86, 0.1, 0.38], hat: 0.8 };
  },
  rocket(k, P, T) {
    k.add(lathe([[0.45, -1.75], [0.7, -1.6], [0.85, -0.8], [0.85, 0.3], [0.68, 1.1], [0.36, 1.8], [0, 2.2]], 26), P, [0, 1.12, 0], [-PI / 2, 0, 0]);
    k.add(lathe([[0.38, 1.76], [0.3, 1.92], [0, 2.26]], 20), T, [0, 1.12, 0], [-PI / 2, 0, 0], 1.03); k.add(cyl(0.5, 0.62, 0.4, 20), m.chrome, [0, 1.12, 1.85], [PI / 2, 0, 0]); k.add(cyl(0.42, 0.42, 0.05, 20), m.black, [0, 1.12, 2.05], [PI / 2, 0, 0]);
    const fin = side([[0.6, 0.0, 0.05], [1.5, 0.85, 0.1], [2.1, 0.9, 0.1], [1.75, 0.0, 0.05]], 0.14, { bevel: 0.05 });
    k.add(fin, T, [0, 1.8, 0]); k.add(fin, T, [0.62, 1.3, 0], [0, 0, -1.7]); k.add(fin, T, [-0.62, 1.3, 0], [0, 0, 1.7]);
    k.add(ball(0.55, 18, 12), m.glass, [0, 1.62, -0.55], [0, 0, 0], [0.9, 0.75, 1.3]); k.both(torus(0.24, 0.06, 8, 18), m.chrome, [0.84, 1.24, -0.15], [0, PI / 2, 0]); k.both(cyl(0.22, 0.22, 0.05, 16), m.glass, [0.84, 1.24, -0.15], [0, 0, PI / 2]);
    k.add(slab(1.4, 0.26, 2.8, 0.1), T, [0, 0.42, 0]);
    return { top: [0, 2.02, -0.5], back: [0, 1.7, 1.2], nose: [0, 1.66, -1.3], zf: -1.12, zr: 1.12, x: 0.88, r: 0.42, num: [0.875, 1.06, 0.55, 0.4] };
  },
};

const TOPPERS = {
  flag(k, T) { k.add(cyl(0.03, 0.03, 1.1, 8), m.chrome, [0, 0.55, 0]); k.add(ball(0.06, 8, 6), m.gold, [0, 1.12, 0]); const sway = new Kit(); sway.add(flat([[0, 0], [0.75, -0.24], [0, -0.48]], 0.04, 0.03), T, [0, 0, 0], [0, -PI / 2, 0]); return { flap: [sway, [0, 1.06, 0]] }; },
  party(k, T) { k.add(cone(0.36, 0.85, 20), m.pink, [0, 0.42, 0]); for (let i = 0; i < 9; i++) { const a = i * 2.4, y = 0.12 + i * 0.07, r = 0.36 * (1 - y / 0.85); k.add(ball(0.05, 8, 6), i % 2 ? m.yellow : m.blue, [Math.cos(a) * r, y, Math.sin(a) * r]); } k.add(ball(0.11, 10, 8), T, [0, 0.88, 0]); },
  cone(k) { k.add(slab(0.8, 0.8, 0.08, 0.1), m.orange, [0, 0.04, 0], [PI / 2, 0, 0]); k.add(cyl(0.07, 0.3, 0.85, 20), m.orange, [0, 0.48, 0]); k.add(cyl(0.165, 0.225, 0.2, 20), m.white, [0, 0.5, 0], [0, 0, 0], 1.02); },
  propeller(k, T) { k.add(new THREE.SphereGeometry(0.42, 18, 10, 0, PI * 2, 0, PI / 2), T); k.add(slab(0.5, 0.05, 0.3, 0.05), m.red, [0, 0.03, -0.48]); k.add(cyl(0.03, 0.03, 0.3, 8), m.dark, [0, 0.52, 0]); const s = new Kit(); s.add(slab(1.0, 0.04, 0.16, 0.07), m.yellow, [0, 0, 0], [0.25, 0, 0]); s.add(slab(0.16, 0.04, 1.0, 0.07), m.red, [0, 0, 0], [0, 0, 0.25]); s.add(ball(0.07, 8, 6), m.blue); return { spin: [s, [0, 0.66, 0]] }; },
  santa(k) { k.add(torus(0.36, 0.1, 10, 24), m.white, [0, 0.08, 0], [PI / 2, 0, 0]); k.add(tube([[0, 0.05, 0], [0, 0.45, 0.02], [0, 0.72, 0.22], [0, 0.62, 0.55]], 0.36, 18, 14, t => 1 - t * 0.82), m.red); k.add(ball(0.14, 12, 10), m.white, [0, 0.58, 0.62]); },
  ears(k, T) { k.both(cone(0.24, 0.5, 4), T, [0.42, 0.2, 0], [0, 0.78, -0.18], [1, 1, 1]); k.both(cone(0.14, 0.32, 4), m.pink, [0.42, 0.17, -0.09], [0, 0.78, -0.18]); },
  cactus(k) { k.add(cyl(0.26, 0.2, 0.3, 16), m.orange, [0, 0.15, 0]); k.add(new THREE.CapsuleGeometry(0.17, 0.55, 4, 10), m.green, [0, 0.62, 0]); k.add(tube([[0.1, 0.55, 0], [0.36, 0.55, 0], [0.38, 0.82, 0]], 0.08, 10, 8), m.green); k.add(ball(0.08, 8, 6), m.green, [0.38, 0.84, 0]); k.add(tube([[-0.1, 0.68, 0], [-0.32, 0.68, 0], [-0.34, 0.92, 0]], 0.075, 10, 8), m.green); k.add(ball(0.075, 8, 6), m.green, [-0.34, 0.94, 0]); k.add(ball(0.09, 8, 6), m.pink, [0, 1.1, 0]); },
  siren(k) { k.add(slab(1.0, 0.1, 0.36, 0.05), m.dark, [0, 0.05, 0]); k.add(cyl(0.15, 0.17, 0.24, 14), m.siren, [0.28, 0.2, 0]); k.add(cyl(0.15, 0.17, 0.24, 14), m.tail, [-0.28, 0.2, 0]); return { blink: true }; },
  unicorn(k) { k.add(cone(0.15, 0.95, 14), m.white, [0, 0.42, 0], [-0.5, 0, 0]); for (let i = 0; i < 5; i++) { const t = 0.08 + i * 0.17, y = t * 0.95 - 0.475; k.add(torus(0.15 * (1 - t) + 0.008, 0.02, 6, 14), m.gold, [0, 0.42 + y * Math.cos(0.5), -y * Math.sin(0.5)], [PI / 2 - 0.5, 0, 0]); } k.both(ball(0.16, 10, 8), m.pink, [0.14, 0.02, 0.2]); k.add(ball(0.17, 10, 8), m.purple, [0, 0.08, 0.3]); },
  spikes(k, T) { for (let i = 0; i < 4; i++) k.add(cone(0.24 - i * 0.03, 0.55 - i * 0.07, 4), T, [0, 0.2 - i * 0.02, -0.45 + i * 0.36], [0.3, 0, 0], [0.4, 1, 1]); },
  viking(k) { k.add(new THREE.SphereGeometry(0.46, 20, 10, 0, PI * 2, 0, PI / 2), m.chrome); k.add(torus(0.46, 0.055, 8, 24), m.gold, [0, 0.03, 0], [PI / 2, 0, 0]); k.add(tube([[0, 0.46, -0.05], [0, 0.3, -0.42], [0, 0.0, -0.5]], 0.045, 10, 6), m.gold); k.both(tube([[0.4, 0.2, 0], [0.72, 0.28, 0], [0.82, 0.62, 0]], 0.13, 12, 10, t => 1 - t * 0.85), m.cream, [0, 0, 0]); },
  crown(k) { k.add(new THREE.CylinderGeometry(0.44, 0.38, 0.28, 20, 1, true), m.gold, [0, 0.16, 0]); k.add(cyl(0.38, 0.38, 0.2, 20), m.red, [0, 0.12, 0]); for (let i = 0; i < 7; i++) { const a = i * PI * 2 / 7, x = Math.cos(a) * 0.43, z = Math.sin(a) * 0.43; k.add(cone(0.12, 0.3, 4), m.gold, [x, 0.42, z], [0, -a, 0], [0.5, 1, 1]); k.add(ball(0.06, 8, 6), i % 2 ? m.blue : m.red, [x, 0.6, z]); } },
};

const BACKS = {
  wing(k, T) { k.both(slab(0.08, 0.36, 0.22, 0.04), T, [0.55, 0.14, 0]); k.add(slab(1.8, 0.08, 0.44, 0.05), T, [0, 0.36, 0.05], [0.14, 0, 0]); },
  bigwing(k, T, P) { k.both(slab(0.09, 0.95, 0.24, 0.04), T, [0.6, 0.42, 0]); k.add(slab(2.4, 0.1, 0.55, 0.06), P, [0, 0.95, 0.05], [0.16, 0, 0]); k.add(slab(2.0, 0.07, 0.34, 0.05), T, [0, 0.6, 0.1], [0.16, 0, 0]); k.both(slab(0.08, 0.5, 0.72, 0.08), T, [1.2, 0.92, 0.05]); },
  key(k) { k.add(cyl(0.08, 0.08, 0.6, 10), m.gold, [0, 0.05, 0.4], [PI / 2, 0, 0]); const s = new Kit(); s.both(torus(0.26, 0.085, 8, 20), m.gold, [0.32, 0, 0]); s.add(slab(0.3, 0.26, 0.12, 0.05), m.gold); return { turn: [s, [0, 0.05, 0.78]] }; },
  balloons(k) { const s = new Kit(); [[m.red, -0.38, 1.7, 0.1], [m.yellow, 0.1, 2.05, 0.2], [m.blue, 0.5, 1.62, 0.02]].forEach(([c, x, y, z]) => { s.add(ball(0.36, 16, 12), c, [x, y, z], [0, 0, 0], [1, 1.18, 1]); s.add(cone(0.07, 0.1, 8), c, [x, y - 0.45, z]); s.add(tube([[0, 0, 0], [x * 0.4, y * 0.4, z], [x, y - 0.45, z]], 0.014, 8, 4), m.white); }); return { bob: [s, [0, 0, 0]] }; },
  butterfly(k, T) { const s = new Kit(), w = flat([[0, 0.05], [0.5, 0.95], [1.15, 0.95], [1.1, 0.3], [0.7, 0.1], [0.95, -0.35], [0.55, -0.6], [0, -0.1]], 0.05, 0.22); s.add(w, T); s.add(flat([[0.3, 0.25], [0.55, 0.75], [0.95, 0.75], [0.9, 0.38]], 0.07, 0.14), m.yellow); s.add(cyl(0.11, 0.11, 0.08, 14), m.pink, [0.62, -0.22, 0], [PI / 2, 0, 0]); return { wings: [s, [0, 0.5, 0]] }; },
  bat(k) { const s = new Kit(); s.add(flat([[0, 0.1, 0.02], [0.35, 0.8, 0.05], [1.35, 0.95, 0.02], [1.2, 0.25, 0.25], [0.85, 0.32, 0.02], [0.72, -0.1, 0.25], [0.42, 0.05, 0.02], [0, -0.3, 0.05]], 0.06, 0.05), m.black); s.add(tube([[0, 0.05, 0], [0.35, 0.8, 0], [1.3, 0.95, 0]], 0.04, 12, 6), m.purple); return { wings: [s, [0, 0.45, 0]] }; },
  jets(k, T) { for (const x of [-0.42, 0.42]) { k.add(lathe([[0.18, -0.7], [0.3, -0.5], [0.32, 0.2], [0.24, 0.6], [0, 0.72]], 18), T, [x, 0.28, 0.05], [-PI / 2, 0, 0]); k.add(cyl(0.24, 0.3, 0.2, 18), m.chrome, [x, 0.28, 0.82], [PI / 2, 0, 0]); } k.add(slab(0.7, 0.12, 0.6, 0.05), m.dark, [0, 0.2, 0.05]); return { flames: [[-0.42, 0.28, 0.95], [0.42, 0.28, 0.95]] }; },
};

function wheel(style, r, wide) {
  const k = new Kit(), w = (style === 'monster' ? 0.52 : 0.34) * wide;
  if (style === 'donut') {
    k.add(torus(r * 0.66, r * 0.34, 12, 24), m.waffle, [0, 0, 0], [0, PI / 2, 0]);
    for (const s of [1, -1]) k.add(torus(r * 0.66, r * 0.31, 12, 24), m.pink, [s * 0.055, 0, 0], [0, PI / 2, 0]);
    for (let i = 0; i < 14; i++) { const a = i * 0.449, q = r * (0.56 + (i % 3) * 0.1); for (const s of [1, -1]) k.add(box(0.05, 0.03, 0.11), [m.white, m.blue, m.yellow, m.green][i % 4], [s * (0.05 + r * 0.31), Math.cos(a) * q, Math.sin(a) * q], [a * 3, 0, 0]); }
    return k;
  }
  const M = wheelMats(style);
  k.add(crease(new THREE.CylinderGeometry(r, r, w, 24, 1, true)), M.rim, [0, 0, 0], [0, 0, PI / 2]);
  for (const s of [1, -1]) k.add(new THREE.CircleGeometry(r * 0.995, 24), M.face, [s * (w / 2 + 0.002), 0, 0], [0, s * PI / 2, 0]);
  if (style === 'monster') for (let i = 0; i < 12; i++) { const a = i * PI / 6; k.add(box(w * 1.02, 0.1, 0.13), m.rubber, [0, Math.cos(a) * r, Math.sin(a) * r], [a, 0, 0]); }
  return k;
}

// One loose part on its own, for the garage buttons.
export function partModel(slot, id, cfg) {
  if (slot === 'body') { const c = buildCar({ ...cfg, body: id, topper: 'none', back: 'none', num: -1 }, { shadow: false }); return { root: c.root, dispose: c.dispose }; }
  const P = paintMat(cfg), T = trimMat(cfg.trim), k = slot === 'wheels' ? wheel(id, 0.5, 1) : new Kit(), root = new THREE.Group();
  const extra = slot === 'topper' ? TOPPERS[id](k, T, P) : slot === 'back' ? BACKS[id](k, T, P) : null;
  root.add(k.build(false));
  for (const [name, val] of Object.entries(extra || {})) if (Array.isArray(val) && val[0] instanceof Kit) {
    const g = val[0].build(false); g.position.set(...val[1]); root.add(g);
    if (name === 'wings') { g.rotation.y = -0.35; const o = g.clone(); o.scale.x = -1; o.rotation.y = 0.35; root.add(o); }
  }
  return { root, dispose() { root.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); } };
}

const decal = (n, r) => new THREE.Mesh(new THREE.CircleGeometry(r, 24), numberMat(n));

export function buildCar(cfg, { shadow = true } = {}) {
  const root = new THREE.Group(), body = new THREE.Group(), P = paintMat(cfg), T = trimMat(cfg.trim);
  root.add(body);
  const k = new Kit(), a = BODIES[cfg.body](k, P, T), moving = {};
  const lift = cfg.wheels === 'monster' ? 0.24 : 0, grow = cfg.wheels === 'monster' ? 1.34 : 1;
  const attach = (set, anchor, s, tag) => {
    if (!set) return;
    const q = new Kit(), extra = set(q, T, P) || {}, g = q.build(shadow);
    g.position.set(...anchor); g.scale.setScalar(s); body.add(g);
    for (const [name, val] of Object.entries(extra)) {
      if (!Array.isArray(val) || !(val[0] instanceof Kit)) { moving[name] = Array.isArray(val) ? { at: val, g } : true; continue; }
      const mv = val[0].build(shadow); mv.position.set(...val[1]); g.add(mv); moving[name] = mv;
      if (name === 'wings') { const other = mv.clone(); other.scale.x = -1; g.add(other); moving.wings2 = other; }
    }
  };
  body.add(k.build(shadow));
  attach(TOPPERS[cfg.topper], cfg.topper === 'unicorn' ? a.nose : a.top, (a.hat || 1) * 1.15);
  attach(BACKS[cfg.back], a.back, 1);
  if (cfg.num >= 0) {
    const [x, y, z, r] = a.num;
    for (const s of [1, -1]) { const d = decal(cfg.num, r / 2); d.position.set(s * (x + 0.012), y, z); d.rotation.y = s * PI / 2; body.add(d); }
    if (a.roof && (cfg.topper === 'none' || a.roof[2] < -0.9)) { const d = decal(cfg.num, a.roof[3] / 2); d.position.set(a.roof[0], a.roof[1] + 0.01, a.roof[2]); d.rotation.x = -PI / 2 + (a.roof[4] || 0); body.add(d); }
    if (a.rear) { const d = decal(cfg.num, a.rear[3] / 2); d.position.set(a.rear[0], a.rear[1], a.rear[2] + 0.012); body.add(d); }
  }
  body.position.y = lift;

  const wheels = [];
  for (const [front, z] of [[true, a.zf], [false, a.zr]]) for (const s of [-1, 1]) {
    const r = (front ? a.r : a.rr || a.r) * grow, pivot = new THREE.Group(), spin = wheel(cfg.wheels, r, a.wide || 1).build(shadow);
    pivot.position.set(s * (a.x + (cfg.wheels === 'monster' ? 0.1 : 0.04)), r, z); pivot.add(spin); root.add(pivot);
    wheels.push({ pivot, spin, front, r });
  }

  let roll = 0;
  return {
    root, body, anchors: a, height: a.top[1] + lift,
    // t: seconds, v: speed, steer: -1..1, lean: sideways tilt, squash: landing bounce
    animate(t, dt, { v = 0, steer = 0, lean = 0, squash = 0, boosting = false } = {}) {
      roll += v * dt;
      for (const w of wheels) { w.spin.rotation.x = -roll / w.r; if (w.front) w.pivot.rotation.y = -steer * 0.42; }
      body.rotation.z = lean; body.rotation.x = boosting ? 0.05 : 0;
      const wob = v > 2 ? Math.sin(t * 31) * 0.012 : 0;
      body.position.y = lift + wob - squash * 0.12; body.scale.set(1 + squash * 0.12, 1 - squash * 0.2, 1 + squash * 0.08);
      if (moving.flap) moving.flap.rotation.y = Math.sin(t * 9) * 0.25;
      if (moving.spin) moving.spin.rotation.y = t * (5 + v * 0.6);
      if (moving.turn) moving.turn.rotation.z = -t * (1.5 + v * 0.1);
      if (moving.bob) { moving.bob.rotation.x = 0.12 + Math.min(0.7, v * 0.013) + Math.sin(t * 2.3) * 0.05; moving.bob.rotation.z = Math.sin(t * 1.7) * 0.07; }
      if (moving.wings) { const f = 0.25 + Math.sin(t * (v > 2 ? 13 : 4)) * 0.45; moving.wings.rotation.y = -f; moving.wings2.rotation.y = f; }
      if (P.userData.cycle) P.map.offset.x = (t * 0.25) % 1;
      if (moving.blink) { m.siren.emissiveIntensity = Math.sin(t * 12) > 0 ? 2.2 : 0.2; }
    },
    jets: moving.flames ? moving.flames.at.map(q => [q[0] + a.back[0], q[1] + a.back[1] + lift, q[2] + a.back[2]]) : null,
    dispose() { root.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); },
  };
}
