import * as THREE from 'three';

// Region dressing for the gallery hall, so each course feels like its own place rather than one grey lab:
//   QM "Interference Labs": violet dusk, double-slit fringes on the far wall, slowly turning orbitals
//   Solid State "Crystal Caverns": stone walls, glowing crystal clusters and stalactites, a honeycomb lattice on the far wall
//   Astro "Observatory Ship": hull panels, the far wall opens onto stars, a nebula and a ringed planet
// Each region also has its own sky gradient, fog, light colours and drifting motes. Both themes are drawn on purpose
// (light = a bright painted version, not the dark scene greyed out); materials carry userData.keep so lightworld.js leaves them alone.
// Cheap by design (old laptops): small canvas textures, instanced crystals, one Points cloud per effect.

const REGIONS = {
  qm: {
    dark: { skyTop: '#06031c', skyMid: '#22104f', skyLow: '#3b1a6e', fog: 0x1b0d3d, wall: '#1c1540', wall2: '#2a1f5c', floor: '#120e2e', floorLine: '#5cf0ff', trim: 0x5cf0ff, accent: 0xff5cd0, lamp: 0x9d8bff, hemiSky: 0x9d8bff, hemiGround: 0x1a0b2e, hemi: 1.1, mote: 0x9ff3ff },
    light: { skyTop: '#c9c0ff', skyMid: '#ead9ff', skyLow: '#ffe1f1', fog: 0xeedcf8, wall: '#ddd3fb', wall2: '#cbbdf5', floor: '#d6ccf4', floorLine: '#7a5cff', trim: 0x6d4dff, accent: 0xe0389e, lamp: 0xffffff, hemiSky: 0xffffff, hemiGround: 0xd8c8f2, hemi: 2.6, mote: 0x7a5cff },
  },
  'solid-state': {
    dark: { skyTop: '#010907', skyMid: '#042420', skyLow: '#0b3d36', fog: 0x06231f, wall: '#1d2524', wall2: '#2a3533', floor: '#151c1b', floorLine: '#3fffd2', trim: 0x3fffd2, accent: 0xb47bff, lamp: 0x7fffe0, hemiSky: 0x7fe8d6, hemiGround: 0x10100c, hemi: 1.0, mote: 0x8fffe6 },
    light: { skyTop: '#bfeee4', skyMid: '#e3f6ee', skyLow: '#f8efd9', fog: 0xe9f1e6, wall: '#d8cdb8', wall2: '#c4b79c', floor: '#cbbfa4', floorLine: '#0f9e86', trim: 0x0fae92, accent: 0x8a4dff, lamp: 0xfff6e8, hemiSky: 0xffffff, hemiGround: 0xcfc2a3, hemi: 2.6, mote: 0x0f9e86 },
  },
  astrophysics: {
    dark: { skyTop: '#000004', skyMid: '#050a24', skyLow: '#121a44', fog: 0x060a1e, wall: '#1a2030', wall2: '#262e44', floor: '#10141e', floorLine: '#ffb347', trim: 0xffb347, accent: 0x58b6ff, lamp: 0xffd7a0, hemiSky: 0x9fb8ff, hemiGround: 0x120c08, hemi: 1.0, mote: 0xffd7a0 },
    light: { skyTop: '#b9c8f2', skyMid: '#dfe6fa', skyLow: '#fbe7d2', fog: 0xe6e9f5, wall: '#dfe3ec', wall2: '#c9cfdc', floor: '#cdd3df', floorLine: '#e07b00', trim: 0xe58a00, accent: 0x2f7fd8, lamp: 0xffffff, hemiSky: 0xffffff, hemiGround: 0xd5cdc2, hemi: 2.6, mote: 0xe07b00 },
  },
};

const keep = (m) => { m.userData.keep = true; return m; };
const std = (color, extra = {}) => keep(new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.8, metalness: 0.1, ...extra }));
const emissive = (color, k = 1.4, extra = {}) => keep(new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: k, flatShading: true, roughness: 0.4, ...extra }));

export function canvasTex(w, h, draw, { repeat, srgb = true } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  // these textures have their own light palette: skip the light-mode colour remap of theme.js (raw setters it keeps as __fill / __stroke)
  const proto = CanvasRenderingContext2D.prototype;
  for (const [prop, rawKey] of [['fillStyle', '__fill'], ['strokeStyle', '__stroke']]) { const d = Object.getOwnPropertyDescriptor(proto, rawKey); if (d) Object.defineProperty(g, prop, { configurable: true, get() { return d.get.call(this); }, set(v) { d.set.call(this, v); } }); }
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  t.anisotropy = 4; return t;
}
const skyTex = (p) => canvasTex(4, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, p.skyTop); gr.addColorStop(0.55, p.skyMid); gr.addColorStop(1, p.skyLow); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
// wall panels: two tones, seams and a lit top edge, so a wall reads as built, not as a grey box
const panelTex = (p, rows = 2, cols = 4) => canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = p.wall; g.fillRect(0, 0, w, h);
  const pw = w / cols, ph = h / rows;
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    g.fillStyle = (i + j) % 2 ? p.wall2 : p.wall; g.fillRect(i * pw + 4, j * ph + 4, pw - 8, ph - 8);
    g.fillStyle = 'rgba(255,255,255,0.10)'; g.fillRect(i * pw + 4, j * ph + 4, pw - 8, 3);
    g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(i * pw + 4, j * ph + ph - 7, pw - 8, 3);
  }
}, { repeat: [8, 2] });
// stone: irregular blocks with a little noise (the caverns)
const stoneTex = (p) => canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = p.wall; g.fillRect(0, 0, w, h); let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let row = 0; row < 6; row++) { let x = -r() * 40; const y = row * h / 6;
    while (x < w) { const bw = 40 + r() * 50; g.fillStyle = r() > 0.5 ? p.wall2 : p.wall; g.fillRect(x + 3, y + 3, bw - 6, h / 6 - 6); g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(x + 3, y + h / 6 - 6, bw - 6, 3); x += bw; } }
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${r() > 0.5 ? '255,255,255' : '0,0,0'},${0.05 + 0.05 * r()})`; g.fillRect(r() * w, r() * h, 2, 2); }
}, { repeat: [6, 2] });
const floorTex = (p) => canvasTex(128, 128, (g, w, h) => {
  g.fillStyle = p.floor; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(255,255,255,0.05)'; g.fillRect(0, 0, w / 2, h / 2); g.fillRect(w / 2, h / 2, w / 2, h / 2);
  g.strokeStyle = p.floorLine; g.globalAlpha = 0.45; g.lineWidth = 2; g.strokeRect(1, 1, w - 2, h - 2); g.globalAlpha = 1;
}, { repeat: [17, 3] });

// far walls
// QM: double-slit pattern I(x) ∝ cos²(π d x / λL) · sinc²(π a x / λL), here with slit separation d = 4a (so the 4th fringe is missing)
const fringeTex = (p, light) => canvasTex(512, 128, (g, w, h) => {
  g.fillStyle = light ? '#f4eeff' : '#07031a'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < w; i++) { const u = (i - w / 2 + 0.5) / (w / 2) * 2.4, beta = Math.PI * u; // u = a sinθ / λ, β = π a sinθ / λ
    const I = Math.cos(4 * beta) ** 2 * (Math.sin(beta) / beta) ** 2; // cos²(π d sinθ/λ) with d = 4a, times the single-slit envelope (sin β / β)²
    g.fillStyle = light ? `rgba(110,60,255,${I})` : `rgba(${120 + 135 * I},${90 + 160 * I},255,${0.15 + 0.85 * I})`; g.fillRect(i, 0, 1, h); }
});
// Solid state: a honeycomb (graphene) lattice: two atoms per hexagonal unit cell
const honeyTex = (p, light) => canvasTex(512, 256, (g, w, h) => {
  g.fillStyle = light ? '#efe8d8' : '#071a17'; g.fillRect(0, 0, w, h);
  const a = 22, col = light ? '#0f9e86' : '#3fffd2'; g.strokeStyle = col; g.lineWidth = 2; g.globalAlpha = light ? 0.8 : 0.6;
  const s3 = Math.sqrt(3);
  for (let r = -1; r < h / (1.5 * a) + 1; r++) for (let q = -1; q < w / (s3 * a) + 1; q++) {
    const cx = q * s3 * a + (r % 2 ? s3 * a / 2 : 0), cy = r * 1.5 * a; g.beginPath();
    for (let k = 0; k <= 6; k++) { const t = Math.PI / 6 + k * Math.PI / 3; const x = cx + a * Math.cos(t), y = cy + a * Math.sin(t); k ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
  g.globalAlpha = 1; g.fillStyle = light ? '#8a4dff' : '#b47bff';
  for (let r = -1; r < h / (1.5 * a) + 1; r++) for (let q = -1; q < w / (s3 * a) + 1; q++) { const cx = q * s3 * a + (r % 2 ? s3 * a / 2 : 0), cy = r * 1.5 * a;
    for (const t of [Math.PI / 6, Math.PI / 2]) { g.beginPath(); g.arc(cx + a * Math.cos(t), cy + a * Math.sin(t), 3, 0, 7); g.fill(); } }
});
const glowSpriteTex = (rgb) => canvasTex(128, 128, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, `rgba(${rgb},1)`); gr.addColorStop(0.35, `rgba(${rgb},0.45)`); gr.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = gr; g.fillRect(0, 0, w, h); });

function motes(group, color, light, n = 160, box = [32, 7, 18], center = [0, 3.5, 1]) {
  const pos = new Float32Array(n * 3), seed = new Float32Array(n);
  for (let i = 0; i < n; i++) { pos[i * 3] = center[0] + (Math.random() - 0.5) * box[0]; pos[i * 3 + 1] = center[1] + (Math.random() - 0.5) * box[1]; pos[i * 3 + 2] = center[2] + (Math.random() - 0.5) * box[2]; seed[i] = Math.random() * 6.28; }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = keep(new THREE.PointsMaterial({ color, size: light ? 0.07 : 0.09, transparent: true, opacity: light ? 0.55 : 0.85, depthWrite: false, blending: light ? THREE.NormalBlending : THREE.AdditiveBlending }));
  const pts = new THREE.Points(geo, m); pts.frustumCulled = false; group.add(pts);
  const base = pos.slice();
  return (t) => { for (let i = 0; i < n; i++) { const s = seed[i]; pos[i * 3] = base[i * 3] + 0.4 * Math.sin(t * 0.21 + s); pos[i * 3 + 1] = base[i * 3 + 1] + 0.5 * Math.sin(t * 0.33 + 2 * s); pos[i * 3 + 2] = base[i * 3 + 2] + 0.3 * Math.cos(t * 0.17 + s); } geo.attributes.position.needsUpdate = true; };
}

// pillars along the side walls and the back wall, with a glowing cap and foot
function pillars(group, p, wallMat, light) {
  const shaft = new THREE.BoxGeometry(0.9, 7.4, 0.9), cap = new THREE.BoxGeometry(1.2, 0.18, 1.2), capM = emissive(p.trim, light ? 0.5 : 1.6);
  const spots = [];
  for (const z of [-6.5, -2, 2.5]) for (const sx of [-1, 1]) spots.push([sx * 16.5, z]);
  for (const x of [-9, -3, 3, 9]) spots.push([x, 9.9]);
  for (const [x, z] of spots) {
    const s = new THREE.Mesh(shaft, wallMat); s.position.set(x, 3.7, z); group.add(s);
    for (const y of [0.15, 7.2]) { const c = new THREE.Mesh(cap, capM); c.position.set(x, y, z); group.add(c); }
  }
}

const BUILD = {
  qm(group, p, light, anim, world) {
    // fringe screen on the far wall, framed
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(30, 7.5), keep(new THREE.MeshBasicMaterial({ map: fringeTex(p, light), fog: false })));
    scr.position.set(0, 3.6, -7.75); group.add(scr);
    const frame = emissive(p.trim, light ? 0.6 : 1.5);
    for (const y of [-0.15, 7.35]) { const b = new THREE.Mesh(new THREE.BoxGeometry(30.4, 0.12, 0.12), frame); b.position.set(0, y, -7.7); group.add(b); }
    // atom emblems: three orbits around a nucleus, high in both front corners
    for (const sx of [-1, 1]) {
      const atom = new THREE.Group(); atom.position.set(sx * 12.5, 5.6, -4);
      const nuc = new THREE.Mesh(new THREE.IcosahedronGeometry(0.35, 1), emissive(p.accent, light ? 0.8 : 2.2)); atom.add(nuc);
      const rings = [0, 1, 2].map((i) => { const r = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.04, 6, 48), emissive(p.trim, light ? 0.6 : 1.8)); r.rotation.set(Math.PI / 2, i * Math.PI / 3, 0); atom.add(r); return r; });
      const es = rings.map(() => { const e = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), emissive(0xffffff, light ? 0.6 : 2)); atom.add(e); return e; });
      group.add(atom);
      anim.push((t) => { atom.rotation.y = t * 0.25 * sx; nuc.rotation.x = t;
        es.forEach((e, i) => { const a = t * (1.6 + i * 0.3) + i * 2; const v = new THREE.Vector3(1.3 * Math.cos(a), 1.3 * Math.sin(a), 0).applyEuler(rings[i].rotation); e.position.copy(v); }); });
    }
    // soft probability clouds hanging over the chasm
    const tex = glowSpriteTex(light ? '150,90,255' : '160,120,255');
    const clouds = [];
    for (let i = 0; i < 6; i++) { const s = new THREE.Sprite(keep(new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: light ? 0.25 : 0.35, depthWrite: false, blending: light ? THREE.NormalBlending : THREE.AdditiveBlending }))); s.scale.setScalar(3 + i % 3); s.position.set(-12 + i * 4.8, 5.5 + (i % 2), -5.5); group.add(s); clouds.push(s); }
    anim.push((t) => clouds.forEach((s, i) => { s.material.opacity = (light ? 0.18 : 0.25) + 0.12 * Math.sin(t * 0.7 + i); }));
  },
  'solid-state'(group, p, light, anim) {
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(30, 7.5), keep(new THREE.MeshBasicMaterial({ map: honeyTex(p, light), fog: false })));
    scr.position.set(0, 3.6, -7.75); group.add(scr);
    // crystal clusters: hexagonal prisms with a pointed tip (quartz habit), instanced; floor clusters and stalactites
    const geo = new THREE.CylinderGeometry(0.22, 0.22, 1, 6); geo.translate(0, 0.5, 0);
    const tip = new THREE.ConeGeometry(0.22, 0.45, 6); tip.translate(0, 1.225, 0);
    const merged = mergeGeo([geo, tip]);
    const place = [];
    let s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const cluster = (x, y, z, down, n) => { for (let i = 0; i < n; i++) place.push({ x: x + (r() - 0.5) * 1.4, y, z: z + (r() - 0.5) * 1.4, h: 0.6 + r() * 1.8, tx: (r() - 0.5) * 0.7, tz: (r() - 0.5) * 0.7, down, c: r() > 0.4 ? 0 : 1 }); };
    for (const [x, z] of [[-15.6, 4.6], [15.6, -3.8], [-15.6, -5.5], [-11, -7], [11.5, -7], [6, -7.3], [-5, -7.3]]) cluster(x, 0, z, false, 7);
    for (const [x, z] of [[-10, 3], [-4, -2], [4, 1], [10, -4], [0, -6], [13, 4]]) cluster(x, 7.45, z, true, 5);
    for (const [ci, col] of [[0, p.trim], [1, p.accent]]) {
      const list = place.filter((q) => q.c === ci);
      const im = new THREE.InstancedMesh(merged, emissive(col, light ? 0.35 : 1.1, { transparent: true, opacity: 0.92, roughness: 0.2, metalness: 0.3 }), list.length);
      const o = new THREE.Object3D();
      list.forEach((q, i) => { o.position.set(q.x, q.y, q.z); o.rotation.set(q.down ? Math.PI + q.tx : q.tx, r() * 6, q.tz); o.scale.set(1 + q.h * 0.3, q.h, 1 + q.h * 0.3); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
      group.add(im);
    }
    // boulders
    const rock = std(light ? 0xb9ab8e : 0x2c3433);
    for (const [x, z, sc] of [[-14.8, -1, 1.2], [14.6, 1.5, 0.9], [-13.5, -7, 1.4], [13.8, -6.5, 1.1]]) { const b = new THREE.Mesh(new THREE.DodecahedronGeometry(sc, 0), rock); b.position.set(x, sc * 0.6, z); b.rotation.set(r(), r(), r()); group.add(b); }
    // crystal glow lights (two, cheap)
    for (const [x, col] of [[-12, p.trim], [12, p.accent]]) { const l = new THREE.PointLight(col, light ? 3 : 10, 12, 1.8); l.position.set(x, 1.5, -5); group.add(l); anim.push((t) => { l.intensity = (light ? 3 : 10) * (0.85 + 0.15 * Math.sin(t * 1.3 + x)); }); }
  },
  astrophysics(group, p, light, anim, world) {
    // the far wall becomes a window onto space (stays dark in both themes: it is space)
    world.hallParts.far.visible = false;
    const space = new THREE.Group(); group.add(space);
    const bg = new THREE.Mesh(new THREE.PlaneGeometry(120, 60), keep(new THREE.MeshBasicMaterial({ color: 0x02030c, fog: false }))); bg.position.set(0, 2, -40); space.add(bg);
    const n = 1400, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), c = new THREE.Color();
    for (let i = 0; i < n; i++) { pos[i * 3] = (Math.random() - 0.5) * 110; pos[i * 3 + 1] = (Math.random() - 0.5) * 55 + 2; pos[i * 3 + 2] = -39 + Math.random() * 6;
      // star colours from hot (blue-white) to cool (orange-red), cool stars far more common
      const T = Math.random() ** 2; c.setHSL(T < 0.15 ? 0.6 : T < 0.5 ? 0.13 : 0.06, 0.6, 0.75 + 0.2 * Math.random()); col.set([c.r, c.g, c.b], i * 3); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); sg.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const stars = new THREE.Points(sg, keep(new THREE.PointsMaterial({ size: 0.22, vertexColors: true, fog: false, transparent: true, depthWrite: false })));
    space.add(stars);
    // nebula: overlapping soft blobs
    for (const [x, y, s, rgb] of [[-14, 8, 26, '140,80,255'], [-6, 4, 20, '255,90,170'], [-20, 0, 18, '80,160,255']]) { const sp = new THREE.Sprite(keep(new THREE.SpriteMaterial({ map: glowSpriteTex(rgb), transparent: true, opacity: 0.35, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }))); sp.scale.setScalar(s); sp.position.set(x, y, -36); space.add(sp); }
    // ringed planet
    const planet = new THREE.Group(); planet.position.set(15, 9, -30);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(4, 32, 20), keep(new THREE.MeshStandardMaterial({ color: 0xd99a5b, roughness: 0.9, fog: false, emissive: 0x3a1a08, emissiveIntensity: 0.4 })));
    const ring = new THREE.Mesh(new THREE.RingGeometry(5, 8, 64), keep(new THREE.MeshBasicMaterial({ color: 0xf3d6a4, side: THREE.DoubleSide, transparent: true, opacity: 0.55, fog: false })));
    ring.rotation.x = Math.PI / 2.4; planet.add(ball, ring); planet.rotation.z = 0.3; space.add(planet);
    const sun = new THREE.DirectionalLight(0xfff0d8, 2.2); sun.position.set(-20, 10, -10); sun.target = ball; group.add(sun);
    // window frame with struts
    const frameM = std(light ? 0xc9cfdc : 0x262e44, { metalness: 0.5, roughness: 0.5 }), trimM = emissive(p.trim, light ? 0.6 : 1.4);
    for (const [w, h, x, y] of [[34, 1.2, 0, 7.2], [34, 1.6, 0, -0.2]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.6), frameM); b.position.set(x, y, -8); group.add(b); }
    for (const x of [-11, -5.5, 0, 5.5, 11]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.35, 7.5, 0.5), frameM); b.position.set(x, 3.5, -8); group.add(b); }
    for (const y of [0.62, 6.58]) { const b = new THREE.Mesh(new THREE.BoxGeometry(34, 0.07, 0.07), trimM); b.position.set(0, y, -7.65); group.add(b); }
    anim.push((t) => { ball.rotation.y = t * 0.05; stars.rotation.z = Math.sin(t * 0.02) * 0.01; });
  },
};

function mergeGeo(geos) { // small merge (no BufferGeometryUtils import): non-indexed position + normal
  const parts = geos.map((g) => g.toNonIndexed()); let n = 0; parts.forEach((g) => (n += g.attributes.position.count));
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3); let o = 0;
  for (const g of parts) { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); o += g.attributes.position.count; }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); return out;
}

export const regionPalette = (id, light) => REGIONS[id]?.[light ? 'light' : 'dark'] || null;

// Dress the hall for a course. Returns { update(dt, t), dispose() }; world keeps one at a time.
export function buildDecor(world, id, light) {
  const p = regionPalette(id, light); if (!p) return null;
  const group = new THREE.Group(), anim = [], made = [];
  const hp = world.hallParts;
  // sky, fog, lights
  const was = { hemi: world.hemi.color.getHex(), ground: world.hemi.groundColor.getHex(), lamps: world.hallLights.map((l) => l.color.getHex()) };
  const sky = skyTex(p); made.push(sky);
  world.scene.background = sky; world.scene.fog.color.set(p.fog); world.baseFog = new THREE.Color(p.fog);
  world.hemi.color.set(p.hemiSky); world.hemi.groundColor.set(p.hemiGround); world.hemi.intensity = p.hemi; world.baseHemi = p.hemi;
  for (const l of world.hallLights) l.color.set(p.lamp);
  world.baseLamp = new THREE.Color(p.lamp);
  // walls, floor, ceiling
  const wallTex = id === 'solid-state' ? stoneTex(p) : panelTex(p); made.push(wallTex);
  const wallMat = std(0xffffff, { map: wallTex }), ceilMat = std(new THREE.Color(p.wall2).multiplyScalar(light ? 1 : 0.7)), fTex = floorTex(p), floorMat = std(0xffffff, { map: fTex, roughness: 0.55, metalness: 0.2 });
  made.push(fTex, wallMat, ceilMat, floorMat);
  hp.saved ??= { wall: hp.back.material, floor: hp.floor.material, ceil: hp.ceil.material, far: hp.far.material, chasm: hp.chasm.material.color.getHex() };
  for (const m of [hp.back, ...hp.sides, hp.far]) m.material = wallMat; hp.ceil.material = ceilMat; hp.floor.material = floorMat;
  hp.far.visible = true; hp.chasm.material.color.set(p.trim);
  pillars(group, p, wallMat, light);
  anim.push(motes(group, p.mote, light));
  BUILD[id]?.(group, p, light, anim, world);
  world.scene.add(group);
  return {
    group,
    update(dt, t) { for (const f of anim) f(t); },
    dispose() {
      world.scene.remove(group);
      group.traverse((o) => { if (o.geometry) o.geometry.dispose(); const m = o.material; if (m) { m.map?.dispose?.(); m.dispose?.(); } });
      for (const x of made) x.dispose?.();
      const s = hp.saved; for (const m of [hp.back, ...hp.sides]) m.material = s.wall; hp.far.material = s.far; hp.ceil.material = s.ceil; hp.floor.material = s.floor; hp.far.visible = true; hp.chasm.material.color.setHex(s.chasm);
      world.hemi.color.setHex(was.hemi); world.hemi.groundColor.setHex(was.ground); world.hallLights.forEach((l, i) => l.color.setHex(was.lamps[i]));
      world.baseFog = null; world.baseHemi = null; world.baseLamp = null;
    },
  };
}
