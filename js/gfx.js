// Renderer, reflections and the garage photo booth.
import { THREE, canvas, texture } from './kit.js';

export function makeRenderer(el) {
  const r = new THREE.WebGLRenderer({ canvas: el, antialias: true, powerPreference: 'high-performance' });
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 0.92;
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
  return r;
}

// A tiny pretend room with soft windows, baked into reflections so plastic looks like plastic.
export function makeEnvironment(renderer, { sky = '#dfefff', ground = '#b98d5f', lamp = 14 } = {}) {
  const s = new THREE.Scene();
  const bg = texture(canvas(8, 128, (g, w, h) => { const k = g.createLinearGradient(0, 0, 0, h); k.addColorStop(0, sky); k.addColorStop(0.5, '#f7efe2'); k.addColorStop(0.54, ground); k.addColorStop(1, ground); g.fillStyle = k; g.fillRect(0, 0, w, h); }));
  s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 16, 12), new THREE.MeshBasicMaterial({ map: bg, side: THREE.BackSide })));
  const panel = (w, h, x, y, z, power) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(power, power, power) })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  panel(9, 5, 0, 13, 0, lamp); panel(4, 7, -13, 6, 4, lamp * 0.55); panel(4, 7, 13, 5, -5, lamp * 0.35);
  const pm = new THREE.PMREMGenerator(renderer), rt = pm.fromScene(s, 0.03);
  pm.dispose(); bg.dispose();
  return rt.texture;
}

// Small pictures of parts for the garage buttons, taken with the real renderer.
export class Booth {
  constructor(renderer, env) {
    this.r = renderer; this.scene = new THREE.Scene(); this.scene.environment = env; this.scene.environmentIntensity = 0.85;
    const sun = new THREE.DirectionalLight('#fff4e0', 1.9); sun.position.set(-4, 8, -5); this.scene.add(sun);
    this.cam = new THREE.PerspectiveCamera(24, 1, 0.1, 60); this.shots = new Map();
  }
  // draws `obj` framed by its own size, returns an image address
  shoot(key, make, { size = 176, dir = [-0.8, 0.5, -1], focus, span } = {}) {
    if (this.shots.has(key)) return this.shots.get(key);
    const { root, dispose } = make(), r = this.r, el = r.domElement;
    this.scene.add(root); root.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(root), c = focus ? new THREE.Vector3(...focus) : bb.getCenter(new THREE.Vector3());
    const rad = span || bb.getSize(new THREE.Vector3()).length() * 0.4;
    this.cam.position.copy(c).add(new THREE.Vector3(...dir).normalize().multiplyScalar(rad / Math.sin(12 * Math.PI / 180))); this.cam.lookAt(c);
    const w = el.width, h = el.height, pr = r.getPixelRatio(), shadows = r.shadowMap.enabled, old = r.getClearColor(new THREE.Color()), oa = r.getClearAlpha();
    const rt = new THREE.WebGLRenderTarget(size, size, { samples: 4, colorSpace: THREE.SRGBColorSpace }), px = new Uint8Array(size * size * 4);
    r.shadowMap.enabled = false; r.setRenderTarget(rt); r.setClearColor('#000000', 0); r.clear(); r.render(this.scene, this.cam);
    r.readRenderTargetPixels(rt, 0, 0, size, size, px); r.setRenderTarget(null); r.setClearColor(old, oa); r.shadowMap.enabled = shadows; rt.dispose();
    if (el.width !== w || el.height !== h) r.setPixelRatio(pr);
    this.scene.remove(root); dispose?.();
    const url = canvas(size, size, g => {
      const img = g.createImageData(size, size);
      for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
        const a = ((size - 1 - y) * size + x) * 4, b = (y * size + x) * 4, al = px[a + 3] / 255 || 1;
        // render targets skip tone mapping, so lift the picture by hand
        for (let k = 0; k < 3; k++) img.data[b + k] = Math.min(255, 255 * Math.pow(Math.min(1, px[a + k] / 255 / al), 0.92));
        img.data[b + 3] = px[a + 3];
      }
      g.putImageData(img, 0, 0);
    }).toDataURL('image/png');
    this.shots.set(key, url);
    return url;
  }
}
