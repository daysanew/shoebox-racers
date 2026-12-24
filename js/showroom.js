// The garage: your car on a shoebox lid, slowly turning.
import { THREE, Kit, slab, box, cyl, torus, canvas, texture } from './kit.js';
import { buildCar } from './cars.js';
import { PROPS, bake, letterBlock } from './props.js';
import { Particles } from './fx.js';

export class Showroom {
  constructor(env) {
    const s = this.scene = new THREE.Scene(); s.environment = env; s.environmentIntensity = 0.5; s.background = new THREE.Color('#cf9f66'); s.fog = new THREE.Fog('#cf9f66', 26, 60);
    s.add(new THREE.HemisphereLight('#fff6e6', '#a87040', 0.8));
    const sun = new THREE.DirectionalLight('#ffeccc', 2.1); sun.position.set(-7, 13, 8); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.03;
    Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 40 }); s.add(sun);
    const wood = texture(canvas(512, 512, g => { for (let i = 0; i < 6; i++) { g.fillStyle = ['#d3a46b', '#cb9a60', '#d8aa72'][i % 3]; g.fillRect(0, i * 85.4, 512, 86); g.fillStyle = 'rgba(90,50,15,.22)'; g.fillRect(0, i * 85.4, 512, 2); for (let k = 0; k < 26; k++) { g.fillStyle = 'rgba(120,70,25,.09)'; g.fillRect(Math.random() * 512, i * 85.4 + Math.random() * 84, 60 + Math.random() * 160, 1.5); } } }), [7, 7]);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.MeshStandardMaterial({ map: wood, roughness: 0.75 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; s.add(floor);

    const card = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 }), solid = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 });
    const put = (kit, x, y, z, ry, sc) => { const g = bake(kit); for (const geo of Object.values(g)) { const m = new THREE.Mesh(geo, solid); m.position.set(x, y, z); m.rotation.y = ry; m.scale.setScalar(sc); m.castShadow = m.receiveShadow = true; s.add(m); } };
    // the lid, upside down, is the turntable
    const lid = new Kit(), red = card('#e3262e'), cream = card('#fff3da'); this.turn = new THREE.Group(); s.add(this.turn);
    lid.add(slab(5.6, 0.16, 6.6, 0.1), red, [0, 0.08, 0]); lid.add(box(5.2, 0.02, 6.2), cream, [0, 0.17, 0]);
    for (const x of [-2.75, 2.75]) lid.add(slab(0.12, 0.62, 6.6, 0.05), red, [x, 0.31, 0]); for (const z of [-3.25, 3.25]) lid.add(slab(5.6, 0.62, 0.12, 0.05), red, [0, 0.31, z]);
    const lg = lid.build(); lg.traverse(o => { o.receiveShadow = true; }); this.turn.add(lg);
    // the box itself, full of parts
    const label = texture(canvas(512, 256, g => { g.fillStyle = '#e3262e'; g.fillRect(0, 0, 512, 256); g.fillStyle = '#fff3da'; g.fillRect(56, 40, 400, 176); g.fillStyle = '#2b1d14'; g.textAlign = 'center'; g.font = '58px "Bowlby One", Impact, sans-serif'; g.fillText('SHOEBOX', 256, 118); g.fillText('RACERS', 256, 182); }));
    const bx = new THREE.Group(); bx.position.set(-4.4, 0, -6.6); bx.rotation.y = 0.42; s.add(bx);
    const wall = (w, h, d, x, y, z, m) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); q.position.set(x, y, z); q.castShadow = q.receiveShadow = true; bx.add(q); };
    wall(8, 3.8, 0.14, 0, 1.9, 2.4, new THREE.MeshStandardMaterial({ map: label, roughness: 0.8 })); wall(8, 3.8, 0.14, 0, 1.9, -2.4, red); wall(0.14, 3.8, 4.8, -4, 1.9, 0, red); wall(0.14, 3.8, 4.8, 4, 1.9, 0, red); wall(8, 0.1, 4.8, 0, 2.6, 0, card('#8d6238'));
    const loose = new Kit(), M = k => card(k), bits = [M('#26262b'), M('#ffc91f'), M('#1767d8'), M('#1f9d49'), M('#ff7fb0'), M('#dfe6ee')];
    for (let i = 0; i < 7; i++) loose.add(torus(0.55, 0.24, 10, 20), bits[(i * 2) % 6], [-3 + i, 3 + (i % 3) * 0.35, -0.9 + (i % 2) * 1.6], [i, i * 2, 0]); loose.add(new THREE.ConeGeometry(0.6, 1.6, 18), bits[4], [1.6, 3.9, 0.2], [0.2, 0, -0.3]); loose.add(slab(2.6, 0.14, 0.7, 0.06), bits[2], [-1.4, 3.8, 0.3], [0.5, 0.4, 0.3]); loose.add(cyl(0.3, 0.3, 1.8, 16), bits[5], [2.9, 3.5, 0.6], [0.4, 0, 0.9]); bx.add(loose.build());
    put(PROPS.crayon('#1767d8'), 6.2, 0, -5.5, 0, 0.3); put(PROPS.pencil(), 5.4, 0, 0.6, 2.7, 0.3); put(PROPS.brick('#1f9d49'), 7.4, 0, -2.6, 0.6, 0.32); put(PROPS.donut(), -6.2, 0, 1.4, 0, 0.3);
    const L = letterBlock(); for (const [x, y, z, r] of [[8.6, 0, -6.4, 0.3], [-7.6, 0, -1.6, 0.8]]) { const m = new THREE.Mesh(L.geo, L.mat); m.position.set(x, y, z); m.rotation.y = r; m.scale.setScalar(0.27); m.castShadow = true; s.add(m); }

    this.cam = new THREE.PerspectiveCamera(32, 1, 0.1, 100); this.angle = 0.7; this.vel = 0.35; this.car = null; this.pop = 0; this.show = 0;
    this.fx = new Particles(); s.add(this.fx.mesh);
  }
  setCar(cfg, celebrate) {
    if (this.car) { this.turn.remove(this.car.root); this.car.dispose(); }
    this.cfg = cfg; this.car = buildCar(cfg); this.car.root.position.y = 0.19; this.turn.add(this.car.root); this.pop = celebrate ? 1 : 0;
  }
  showTrail() { this.show = 1.3; }
  drag(dx) { this.angle += dx * 0.011; this.vel = dx * 0.5; }
  render(renderer, dt, t, rect, w, h) {
    this.vel += (0.35 - this.vel) * Math.min(1, dt * 1.5); this.angle += this.vel * dt; this.turn.rotation.y = this.angle;
    this.pop = Math.max(0, this.pop - dt * 3.2);
    this.car?.animate(t, dt, { v: this.show > 0 ? 14 : 0, steer: Math.sin(t * 0.8) * 0.5, squash: Math.sin(this.pop * 9) * this.pop });
    if (this.show > 0) { this.show -= dt; const a = this.angle, p = { x: Math.sin(a) * 2.4, y: 0.9, z: Math.cos(a) * 2.4 }; this.fx.trail(this.cfg.trail, p, { x: Math.sin(a) * 16, z: Math.cos(a) * 16 }, t); }
    this.fx.update(dt);
    // centre the car in whatever part of the screen the menu leaves free
    const aspect = w / h, want = Math.min(rect.width / 6.2, rect.height / 4.3), dist = h / (2 * Math.tan(16 * Math.PI / 180)) / Math.max(12, want);
    this.cam.aspect = aspect; this.cam.position.set(0, 1 + dist * 0.42, dist * 0.9); this.cam.lookAt(0, 1.15, 0);
    this.cam.setViewOffset(w, h, w / 2 - (rect.left + rect.width / 2), h / 2 - (rect.top + rect.height / 2), w, h);
    this.fx.mat.uniforms.scale.value = renderer.domElement.height / (2 * Math.tan(16 * Math.PI / 180));
    this.scene.fog.near = dist + 8; this.scene.fog.far = dist + 40;
    renderer.render(this.scene, this.cam);
  }
}
