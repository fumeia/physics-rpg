// The tower floor as a 3D crypt corridor (dungeon E): stone walls, arches, torches, one sealed door per card on the side walls,
// signboards for the theory cards (a torch beside each one lights up once it is read), echo ghosts of due cards, side portals to
// linked floors of other towers and the stairs back up at the far end. Built on the existing three.js world (world.setMode('hub')
// hides the gallery hall); every material carries userData.keep so the light theme does not restyle it (decor.js draws both themes).
// spec: { light, accent, boss, doors: [{id, sort, icon, color, name, title, state, bounty, optional}], signs: [{id, title, lit}],
//         echoes: [{id, title, sprite}], portals: [{floor, label, title}], exitLabel, shrine }
import * as THREE from 'three';
import { canvasTex } from '../decor.js';
import { drawIcon } from '../icons.js';

const keep = (m) => { m.userData.keep = true; return m; };
// Lambert, not PBR: the crypt is matte stone and wood, and the GGX shader per pixel and per light was most of the frame time on
// weaker GPUs (Phase 5 performance pass)
const std = (o) => { const { roughness, metalness, ...r } = o; return keep(new THREE.MeshLambertMaterial(r)); };
// merge static meshes that share a material into one draw call (arches, door frames, torch brackets, stairs); r170 has no
// BufferGeometryUtils in vendor/, so this handles the indexed position/normal/uv geometries the crypt uses
function mergeStatic(group, list, material) {
  if (list.length < 2) return; group.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(group.matrixWorld).invert(), parts = list.map((m) => { const c = m.geometry.clone(); c.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld)); return c; });
  let nv = 0, ni = 0; for (const g of parts) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), idx = new Uint32Array(ni); let ov = 0, oi = 0;
  for (const g of parts) { const c = g.attributes.position.count; pos.set(g.attributes.position.array, ov * 3); if (g.attributes.normal) nor.set(g.attributes.normal.array, ov * 3); if (g.attributes.uv) uv.set(g.attributes.uv.array, ov * 2);
    if (g.index) { for (let i = 0; i < g.index.count; i++) idx[oi + i] = g.index.array[i] + ov; oi += g.index.count; } else { for (let i = 0; i < c; i++) idx[oi + i] = ov + i; oi += c; } ov += c; g.dispose(); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(new THREE.BufferAttribute(idx, 1)); geo.computeBoundingSphere();
  for (const m of list) { m.parent?.remove(m); m.geometry.dispose(); }
  group.add(new THREE.Mesh(geo, material));
}
const basic = (o) => keep(new THREE.MeshBasicMaterial(o));
const W = 4.6, H = 3.7, STEP = 3.1, START = 2.6;
const PAL = {
  dark: { fog: 0x0a0705, fogD: 0.04, stone: '#3d332b', stone2: '#4b3e33', mortar: '#1a1410', floor: '#2a221b', floor2: '#382d24', rib: 0x4a3b30, wood: '#4a2c16', wood2: '#5c3a1e', iron: '#1b1b1b', plaque: '#6b4b20', plaqueInk: '#f3e9d2', parchment: '#e9dcbc', ink: '#2a1d0e', hemi: [0x9a8670, 0x1a120c, 0.9] },
  light: { fog: 0xd9ccb0, fogD: 0.035, stone: '#b9aa8e', stone2: '#c9bb9f', mortar: '#8f8168', floor: '#a8987c', floor2: '#b8a98c', rib: 0x8d7b5e, wood: '#6b4422', wood2: '#7d5230', iron: '#2b2b2b', plaque: '#7a5524', plaqueInk: '#f8f0dc', parchment: '#f3e9d2', ink: '#2a1d0e', hemi: [0xfff3dc, 0x8a7a60, 1.25] },
};

function seeded(seed) { let s = seed >>> 0 || 7; return () => (s = (Math.imul(s, 16807) % 2147483647 + 2147483647) % 2147483647) / 2147483647; }
function wrap(g, text, maxW, maxLines) {
  const words = String(text).split(/\s+/), lines = []; let cur = '';
  for (const w of words) { const t = cur ? `${cur} ${w}` : w; if (g.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }
  if (cur) lines.push(cur);
  if (lines.length > maxLines) { lines.length = maxLines; let l = lines[maxLines - 1]; while (g.measureText(l + '…').width > maxW && l.length > 3) l = l.slice(0, -1); lines[maxLines - 1] = l + '…'; }
  return lines;
}
const plain = (s) => String(s || '').replace(/<[^>]+>/g, '').replace(/\$([^$]*)\$/g, (m, x) => x.replace(/\\[a-zA-Z]+/g, '').replace(/[{}^_]/g, '')).replace(/&#8217;/g, '’').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

export function buildCrypt(world, spec) {
  const P = spec.light ? PAL.light : PAL.dark, group = new THREE.Group(); group.name = 'crypt';
  const textures = [], meshes = [], its = [], anim = [];
  const T = (t) => { textures.push(t); return t; };
  const accent = new THREE.Color(spec.accent || '#c9a227'), bossTint = spec.boss ? new THREE.Color(0x9b2335) : null;
  const R = seeded(spec.seed || 11);
  const low = !!world.lowGfx, statics = { rib: [], frame: [], stick: [], cup: [], stair: [] }; // low graphics: one light, no dust

  // ---- textures: stone blocks, floor slabs, wood
  const stoneT = T(canvasTex(256, 256, (g, w, h) => { g.fillStyle = P.mortar; g.fillRect(0, 0, w, h);
    for (let row = 0; row < 8; row++) { let x = -R() * 40; const y = row * 32; while (x < w) { const bw = 40 + R() * 40; g.fillStyle = R() > 0.5 ? P.stone : P.stone2; g.fillRect(x + 2, y + 2, bw - 4, 28);
      for (let k = 0; k < 14; k++) { g.fillStyle = `rgba(0,0,0,${R() * 0.18})`; g.fillRect(x + R() * bw, y + R() * 28, 3, 3); } x += bw; } } }, { repeat: [3, 1.5] }));
  const floorT = T(canvasTex(256, 256, (g, w, h) => { g.fillStyle = P.mortar; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? P.floor : P.floor2; g.fillRect(i * 64 + 2, j * 64 + 2, 60, 60); } }, { repeat: [2, 8] }));
  const L = START + Math.ceil((spec.doors.length + spec.signs.length) / 2) * STEP + 9; // corridor length
  floorT.repeat.set(W / 2, L / 2); const wallT = stoneT.clone(); wallT.needsUpdate = true; wallT.repeat.set(L / 3, H / 2.4); T(wallT);
  const wallM = std({ map: wallT }), floorM = std({ map: floorT }), ceilM = std({ map: stoneT, color: 0x9a8f86 }), ribM = std({ color: bossTint ? 0x4a1c22 : P.rib, flatShading: true });
  const z0 = START, zEnd = START - L;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, L), floorM); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, (z0 + zEnd) / 2); group.add(floor);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, L), ceilM); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, H, (z0 + zEnd) / 2); group.add(ceil);
  for (const sx of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(L, H), wallM); w.rotation.y = -sx * Math.PI / 2; w.position.set(sx * W / 2, H / 2, (z0 + zEnd) / 2); group.add(w); }
  const back = new THREE.Mesh(new THREE.PlaneGeometry(W, H), wallM); back.position.set(0, H / 2, z0); back.rotation.y = Math.PI; group.add(back);
  const endW = new THREE.Mesh(new THREE.PlaneGeometry(W, H), wallM); endW.position.set(0, H / 2, zEnd); group.add(endW);
  // a thin inlaid line down the middle of the floor in the course colour (the boss floor: crimson)
  const lineM = basic({ color: bossTint || accent, transparent: true, opacity: spec.light ? 0.55 : 0.45 });
  const line = new THREE.Mesh(new THREE.PlaneGeometry(0.06, L - 1), lineM); line.rotation.x = -Math.PI / 2; line.position.set(0, 0.005, (z0 + zEnd) / 2); group.add(line);
  // arches every STEP metres
  for (let z = z0 - 0.4; z > zEnd + 0.5; z -= STEP) {
    for (const sx of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.34, H, 0.42), ribM); p.position.set(sx * (W / 2 - 0.17), H / 2, z); group.add(p); statics.rib.push(p); }
    const b = new THREE.Mesh(new THREE.BoxGeometry(W, 0.34, 0.42), ribM); b.position.set(0, H - 0.17, z); group.add(b); statics.rib.push(b);
  }
  const hemi = new THREE.HemisphereLight(P.hemi[0], P.hemi[1], P.hemi[2]); group.add(hemi);

  // ---- torches: an iron bracket and a flame; a few point lights follow the player to the nearest lit torches
  const flameGeo = new THREE.ConeGeometry(0.09, 0.3, 7), flameM = basic({ color: 0xffb347 }), flameCore = basic({ color: 0xfff1b0 });
  const glowT = T(canvasTex(64, 64, (g, w, h) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,190,90,1)'); gr.addColorStop(0.4, 'rgba(255,140,40,.35)'); gr.addColorStop(1, 'rgba(255,120,30,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }));
  const torches = [], stickM = std({ color: 0x2a1a0e }), cupM = std({ color: 0x1b1b1b });
  function torch(x, z, lit = true, side = Math.sign(x)) {
    const g = new THREE.Group(); g.position.set(x - side * 0.12, 2.15, z);
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.5, 6), stickM); stick.rotation.z = side * 0.45; g.add(stick); statics.stick.push(stick);
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.06, 0.12, 8), cupM); cup.position.set(-side * 0.11, 0.24, 0); g.add(cup); statics.cup.push(cup);
    const f = new THREE.Group(); f.position.set(-side * 0.11, 0.42, 0); g.add(f);
    const outer = new THREE.Mesh(flameGeo, flameM); f.add(outer); const inner = new THREE.Mesh(flameGeo, flameCore); inner.scale.setScalar(0.55); inner.position.y = -0.04; f.add(inner);
    const halo = new THREE.Sprite(keep(new THREE.SpriteMaterial({ map: glowT, transparent: true, depthWrite: false, blending: spec.light ? THREE.NormalBlending : THREE.AdditiveBlending, opacity: spec.light ? 0.5 : 0.9 }))); halo.scale.setScalar(1.1); f.add(halo);
    f.visible = lit; group.add(g);
    const t = { g, f, lit, pos: new THREE.Vector3(x - side * 0.35, 2.5, z), seed: R() * 10 }; torches.push(t); return t;
  }
  const lights = (low ? [0] : [0, 1, 2]).map(() => { const l = new THREE.PointLight(bossTint ? 0xff6a50 : 0xffa040, 0, 9, 1.6); group.add(l); return l; });

  // ---- plaque texture: sort name, title, state stamp
  const PW = 512, PH = 200;
  function plaqueTex(d) {
    return T(canvasTex(PW, PH, (g, w, h) => {
      g.fillStyle = P.plaque; g.fillRect(0, 0, w, h); g.strokeStyle = '#e2c27a'; g.lineWidth = 6; g.strokeRect(10, 10, w - 20, h - 20); g.lineWidth = 2; g.strokeRect(20, 20, w - 40, h - 40);
      drawIcon(g, d.icon, 34, 36, 54, d.color, 3.2);
      // the sort name shrinks to stay clear of the stamp; the title wraps to two lines, or three smaller ones, before it is ever cut
      const stamp = d.state === 'open' || d.state === 'due' || d.state === 'echo' || d.state === 'ajar' || d.bounty, nameW = w - 100 - (stamp ? 150 : 36);
      let fs = 40; g.font = `700 ${fs}px Cinzel, Georgia, serif`; while (fs > 22 && g.measureText(d.name.toUpperCase()).width > nameW) g.font = `700 ${--fs}px Cinzel, Georgia, serif`;
      g.fillStyle = d.color; g.textAlign = 'left'; g.fillText(d.name.toUpperCase(), 100, 76);
      g.fillStyle = P.plaqueInk; const t = plain(d.title);
      g.font = '28px "Libre Caslon Text", Georgia, serif'; let lines = wrap(g, t, w - 70, 9), lh = 34, y0 = 124;
      if (lines.length > 2) { g.font = '22px "Libre Caslon Text", Georgia, serif'; lines = wrap(g, t, w - 64, 3); lh = 25; y0 = 114; }
      lines.forEach((l, i) => g.fillText(l, 34, y0 + i * lh));
      if (d.state === 'open') { g.save(); g.translate(w - 84, 64); g.rotate(-0.25); g.fillStyle = '#2f6b3a'; g.beginPath(); g.arc(0, 0, 44, 0, 7); g.fill(); g.fillStyle = '#f3e9d2'; g.font = '700 20px Cinzel, Georgia, serif'; g.textAlign = 'center'; g.fillText('CLEARED', 0, 7); g.restore(); }
      else if (d.state === 'due' || d.state === 'echo') { g.save(); g.translate(w - 84, 64); g.rotate(-0.25); g.fillStyle = '#9b2335'; g.beginPath(); g.arc(0, 0, 44, 0, 7); g.fill(); g.fillStyle = '#f3e9d2'; g.font = '700 20px Cinzel, Georgia, serif'; g.textAlign = 'center'; g.fillText(d.state === 'echo' ? 'ECHO' : 'DUE', 0, 7); g.restore(); }
      else if (d.state === 'ajar') { g.save(); g.translate(w - 84, 64); g.rotate(-0.25); g.strokeStyle = '#2f6b3a'; g.lineWidth = 6; g.beginPath(); g.arc(0, 0, 40, 0, 7); g.stroke(); g.fillStyle = '#2f6b3a'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 40, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(0.95, Math.max(0.15, d.frac || 0.5))); g.closePath(); g.fill(); g.fillStyle = '#1e1a16'; g.font = '700 17px Cinzel, Georgia, serif'; g.textAlign = 'center'; g.fillText(d.part || 'BEGUN', 0, 62); g.restore(); }
      else if (d.bounty) { g.save(); g.translate(w - 84, 64); g.rotate(-0.2); g.fillStyle = '#c9a227'; g.fillRect(-52, -22, 104, 44); g.fillStyle = '#1b1b1b'; g.font = '700 22px Cinzel, Georgia, serif'; g.textAlign = 'center'; g.fillText(`+${d.bounty} XP`, 0, 8); g.restore(); }
    }));
  }
  // the door leaf: planks, iron bands and the seal of its sort
  function leafTex(d) {
    return T(canvasTex(256, 512, (g, w, h) => {
      for (let i = 0; i < 5; i++) { g.fillStyle = i % 2 ? P.wood : P.wood2; g.fillRect(i * w / 5, 0, w / 5 - 3, h); }
      g.fillStyle = P.iron; for (const y of [60, h - 80]) g.fillRect(0, y, w, 18);
      if (d.state !== 'open') { g.fillStyle = d.color; g.beginPath(); g.arc(w / 2, h * 0.48, 70, 0, 7); g.fill(); g.strokeStyle = '#1b1b1b'; g.lineWidth = 5; g.stroke(); drawIcon(g, d.icon, w / 2 - 44, h * 0.48 - 44, 88, '#f3e9d2', 5); }
    }));
  }
  // the doorway behind the leaf: a lit room with the door's card waiting on a stand (flat colour bands, no gradients)
  function innerTex(d) {
    return T(canvasTex(256, 480, (g, w, h) => {
      const lit = spec.light ? '#fff1cf' : '#f2b85a', far = spec.light ? '#f6dca4' : '#d9923e', floor = spec.light ? '#d9b27a' : '#8a5426';
      g.fillStyle = lit; g.fillRect(0, 0, w, h); g.fillStyle = far; g.fillRect(w * 0.22, h * 0.1, w * 0.56, h * 0.52);
      g.fillStyle = floor; g.beginPath(); g.moveTo(0, h); g.lineTo(w * 0.22, h * 0.62); g.lineTo(w * 0.78, h * 0.62); g.lineTo(w, h); g.fill();
      g.strokeStyle = spec.light ? '#b8905a' : '#6a3e1a'; g.lineWidth = 3; for (const f of [0.3, 0.5, 0.7]) { g.beginPath(); g.moveTo(w * f, h); g.lineTo(w * (0.22 + 0.56 * f), h * 0.62); g.stroke(); }
      g.fillStyle = d.color; g.fillRect(0, 0, w, 26); // the sort's colour on the inner lintel
      const cw = w * 0.5, ch = cw * 1.55, cx = (w - cw) / 2, cy = h * 0.2; // the card
      g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(cx + 8, cy + 8, cw, ch);
      g.fillStyle = '#f3e9d2'; g.fillRect(cx, cy, cw, ch); g.strokeStyle = '#c9a227'; g.lineWidth = 4; g.strokeRect(cx + 6, cy + 6, cw - 12, ch - 12); g.lineWidth = 2; g.strokeRect(cx + 13, cy + 13, cw - 26, ch - 26);
      drawIcon(g, d.icon, cx + cw / 2 - 30, cy + ch / 2 - 34, 60, d.color, 4);
      g.fillStyle = '#5a4a2e'; g.fillRect(w / 2 - 6, cy + ch, 12, h * 0.62 - cy - ch + 30); g.fillRect(w / 2 - 34, h * 0.62 + 26, 68, 10); // the stand
    }));
  }
  // ---- slots along both walls: signboards first (read before the fights), then the doors; torches between them
  const slots = [...spec.signs.map((s) => ({ kind: 'sign', d: s })), ...spec.doors.map((d) => ({ kind: 'door', d }))];
  const doorMap = new Map(), signMap = new Map();
  const leafGeo = new THREE.BoxGeometry(1.25, 2.35, 0.1), frameM = std({ color: bossTint ? 0x3a1a1e : 0x2c2520, flatShading: true });
  slots.forEach((s, k) => {
    // doors face each other in pairs, centred between two arches (1.55 m clear each side), so frames and plaques never run into a pillar
    const side = k % 2 ? 1 : -1, z = z0 - 0.4 - STEP * 1.5 - Math.floor(k / 2) * STEP, x = side * (W / 2);
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = -side * Math.PI / 2; group.add(g); // local +z faces into the corridor
    if (s.kind === 'door') {
      const d = s.d;
      for (const px of [-0.78, 0.78]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.7, 0.22), frameM); p.position.set(px, 1.35, 0.05); g.add(p); statics.frame.push(p); }
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.26, 0.24), frameM); lintel.position.set(0, 2.72, 0.05); g.add(lintel); statics.frame.push(lintel);
      const inner = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 2.4), basic({ map: innerTex(d) })); inner.position.set(0, 1.2, 0.005); g.add(inner);
      const pool = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.5), basic({ color: spec.light ? 0xffe7a8 : 0xffb24a, transparent: true, opacity: 0, depthWrite: false })); // light spilling out once open
      pool.rotation.x = -Math.PI / 2; pool.position.set(0, 0.012, 0.8); g.add(pool);
      const hinge = new THREE.Group(); hinge.position.set(-0.62, 1.2, 0.07); g.add(hinge);
      const leafM = std({ map: leafTex(d) }), leaf = new THREE.Mesh(leafGeo, leafM); leaf.position.set(0.62, 0, 0); hinge.add(leaf);
      const seal = new THREE.Mesh(new THREE.CircleGeometry(0.33, 24), basic({ color: d.color, transparent: true, opacity: 0 })); seal.position.set(0.62, 0.06, 0.06); hinge.add(seal); // the glow that pulses on due doors
      const plM = basic({ map: plaqueTex(d) }), pl = new THREE.Mesh(new THREE.PlaneGeometry(1.62, 0.63), plM); pl.position.set(0, 3.2, 0.03); g.add(pl);
      const it = { id: `${d.stop ? 'tw-stop' : 'tw-door'}:${d.id}`, type: d.stop ? 'tw-stop' : 'tw-door', ref: d, pos: new THREE.Vector3(x - side * 0.4, 0, z), radius: 0.9 };
      for (const m of [leaf, pl, inner]) { m.userData.it = it; meshes.push(m); }
      its.push(it); doorMap.set(d.id, { d, hinge, leaf, leafM, pl, plM, seal, pool, open: d.state === 'open' ? 1 : d.state === 'ajar' ? 0.22 : 0, target: d.state === 'open' ? 1 : d.state === 'ajar' ? 0.22 : 0 });
    } else {
      const d = s.d, bd = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.05, 0.08), std({ color: 0x4a2c16 })); bd.position.set(0, 1.75, 0.04); g.add(bd);
      const tex = T(canvasTex(512, 360, (gg, w, h) => { gg.fillStyle = P.parchment; gg.fillRect(0, 0, w, h); gg.strokeStyle = '#6b4b2a'; gg.lineWidth = 8; gg.strokeRect(6, 6, w - 12, h - 12);
        drawIcon(gg, 'scroll', 26, 22, 58, '#7c1a12', 3); gg.fillStyle = '#7c1a12'; gg.font = '700 34px Cinzel, Georgia, serif'; gg.fillText('SIGNBOARD', 98, 64);
        gg.fillStyle = P.ink; gg.font = '32px "Libre Caslon Text", Georgia, serif'; wrap(gg, plain(d.title), w - 60, 5).forEach((l, i) => gg.fillText(l, 30, 128 + i * 42)); }));
      const face = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.98), basic({ map: tex })); face.position.set(0, 1.75, 0.085); g.add(face);
      const it = { id: `tw-sign:${d.id}`, type: 'tw-sign', ref: d, pos: new THREE.Vector3(x - side * 0.4, 0, z), radius: 0.9 };
      face.userData.it = it; bd.userData.it = it; meshes.push(face, bd); its.push(it);
      const tc = torch(x, z + 1.0 * (side > 0 ? 1 : 1), d.lit, side); signMap.set(d.id, { d, torch: tc });
    }
    if (k % 2 === 0) torch(side * (W / 2 - 0.34), z - STEP / 2, true, side); // on the face of the arch pillar between two doors
  });
  // a few torches on the opposite walls near the entrance so the start is never dark
  torch(-W / 2, z0 - 0.6, true, -1); torch(W / 2, z0 - 0.6, true, 1);

  // ---- the far end: the stairs back up (exit), side portals to linked floors, the rune shrine (lazy day)
  const exitG = new THREE.Group(); exitG.position.set(0, 0, zEnd + 0.02); group.add(exitG);
  const stairM = std({ color: 0x5a4a3a, flatShading: true }); for (let i = 0; i < 6; i++) { const st = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.2, 0.36), stairM); st.position.set(0, 0.1 + i * 0.2, 0.2 + (5 - i) * 0.34); exitG.add(st); statics.stair.push(st); }
  const arch = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 2.6), basic({ color: spec.light ? 0xfff2cf : 0xffd27a })); arch.position.set(0, 1.3, 0.01); exitG.add(arch);
  const exitTex = T(canvasTex(512, 128, (g, w, h) => { g.fillStyle = P.plaque; g.fillRect(0, 0, w, h); g.strokeStyle = '#e2c27a'; g.lineWidth = 5; g.strokeRect(8, 8, w - 16, h - 16); drawIcon(g, 'stairs', 22, 30, 68, '#e2c27a', 4); g.fillStyle = P.plaqueInk; g.font = '700 38px Cinzel, Georgia, serif'; g.fillText(spec.exitLabel || 'UP THE STAIRS', 104, 78); }));
  const exitPl = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.6), basic({ map: exitTex })); exitPl.position.set(0, 3.0, 0.02); exitG.add(exitPl);
  const exitIt = { id: 'tw-exit', type: 'tw-exit', pos: new THREE.Vector3(0, 0, zEnd + 1.1), radius: 1.1 }; arch.userData.it = exitIt; exitPl.userData.it = exitIt; meshes.push(arch, exitPl); its.push(exitIt);
  const rings = [];
  (spec.portals || []).slice(0, 2).forEach((p, i) => {
    const sx = i ? 1 : -1, g = new THREE.Group(); g.position.set(sx * (W / 2 - 0.02), 1.5, zEnd + 2.2); g.rotation.y = -sx * Math.PI / 2; group.add(g);
    const col = new THREE.Color(p.color || '#7d4fc4');
    const disc = new THREE.Mesh(new THREE.CircleGeometry(0.82, 32), basic({ color: col.clone().multiplyScalar(0.45) })); disc.position.z = 0.03; g.add(disc);
    const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.07, 6, 40, Math.PI * 1.4), basic({ color: col })); r1.position.z = 0.06; g.add(r1);
    const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.05, 6, 40, Math.PI * 1.1), basic({ color: 0xf3e9d2 })); r2.position.z = 0.07; g.add(r2);
    rings.push({ r1, r2, disc });
    const tx = T(canvasTex(512, 150, (gg, w, h) => { gg.fillStyle = '#1b1b1b'; gg.fillRect(0, 0, w, h); gg.strokeStyle = p.color || '#7d4fc4'; gg.lineWidth = 6; gg.strokeRect(6, 6, w - 12, h - 12); drawIcon(gg, 'portal', 18, 30, 76, p.color || '#7d4fc4', 4);
      gg.fillStyle = '#f3e9d2'; gg.font = '700 30px Cinzel, Georgia, serif'; gg.fillText(wrap(gg, p.label, w - 130, 1)[0], 108, 62); gg.font = '24px "Libre Caslon Text", Georgia, serif'; gg.fillStyle = '#c9a227'; gg.fillText(wrap(gg, p.title, w - 130, 1)[0], 108, 104); }));
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.5), basic({ map: tx })); pl.position.set(0, 1.35, 0.05); g.add(pl);
    const it = { id: `tw-portal:${p.floor}`, type: 'tw-portal', ref: p, pos: new THREE.Vector3(sx * (W / 2 - 0.5), 0, zEnd + 2.2), radius: 0.9 };
    for (const m of [disc, r1, pl]) { m.userData.it = it; meshes.push(m); } its.push(it);
  });
  if (spec.shrine) {
    const g = new THREE.Group(); g.position.set(0, 0, zEnd + 3.6); group.add(g);
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.55, 1.0, 8), std({ color: 0x5a4a3a, flatShading: true })); ped.position.y = 0.5; g.add(ped);
    const stone = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), basic({ color: 0xc9a227 })); stone.position.y = 1.45; g.add(stone); anim.push((t) => { stone.rotation.y = t * 0.9; stone.position.y = 1.45 + 0.06 * Math.sin(t * 2); });
    const it = { id: 'tw-shrine', type: 'tw-shrine', pos: new THREE.Vector3(0, 0, zEnd + 3.6), radius: 1.0 }; ped.userData.it = it; stone.userData.it = it; meshes.push(ped, stone); its.push(it);
  }
  // ---- echoes: ghosts of due cards from the floors below, floating mid-corridor
  (spec.echoes || []).forEach((e, i) => {
    const z = z0 - 4.5 - i * (L - 9) / Math.max(1, spec.echoes.length) - 1.5, x = i % 2 ? 0.7 : -0.7;
    const tex = new THREE.Texture(); tex.colorSpace = THREE.SRGBColorSpace; T(tex);
    const img = new Image(); img.onload = () => { tex.image = img; tex.needsUpdate = true; }; img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(e.sprite.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '));
    const m = keep(new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 0.85, depthWrite: false })), sp = new THREE.Sprite(m); sp.scale.setScalar(1.25); sp.position.set(x, 1.5, z); group.add(sp);
    const it = { id: `tw-echo:${e.id}`, type: 'tw-echo', ref: e, pos: new THREE.Vector3(x, 0, z), radius: 1.0 }; sp.userData.it = it; meshes.push(sp); its.push(it);
    anim.push((t) => { sp.position.y = 1.5 + 0.12 * Math.sin(t * 1.7 + i); m.opacity = it.gone ? Math.max(0, m.opacity - 0.03) : 0.6 + 0.25 * Math.sin(t * 2.3 + i); sp.visible = m.opacity > 0.02; });
  });
  // ---- dust drifting in the torch light
  const N = low ? 0 : 140, dp = new Float32Array(N * 3), base = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { base[i * 3] = (R() - 0.5) * (W - 0.4); base[i * 3 + 1] = R() * H; base[i * 3 + 2] = z0 - R() * L; }
  dp.set(base); const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3));
  const dust = new THREE.Points(dg, keep(new THREE.PointsMaterial({ color: spec.light ? 0x8a6a40 : 0xffd9a0, size: 0.018, transparent: true, opacity: spec.light ? 0.5 : 0.7, depthWrite: false }))); dust.frustumCulled = false; group.add(dust);

  mergeStatic(group, statics.rib, ribM); mergeStatic(group, statics.frame, frameM); mergeStatic(group, statics.stick, stickM); mergeStatic(group, statics.cup, cupM); mergeStatic(group, statics.stair, stairM);
  for (const it of its) world.interactables.push(it);
  world.scene.add(group);
  const prevBg = world.scene.background, prevFog = world.scene.fog;
  world.scene.background = new THREE.Color(P.fog); world.scene.fog = new THREE.FogExp2(P.fog, P.fogD);
  const tmp = new THREE.Vector3();
  let time = 0, lightT = 0, nearest = null, dustT = 0;
  function update(dt, playerPos) {
    time += dt; const t = time;
    for (const f of anim) f(t);
    for (const tc of torches) { if (!tc.f.visible) continue; const k = 1 + 0.18 * Math.sin(t * 13 + tc.seed) + 0.1 * Math.sin(t * 29 + tc.seed * 3); tc.f.scale.set(1, k, 1); }
    // the point lights sit at the lit torches nearest to the player
    lightT -= dt; if (playerPos && lightT <= 0) { lightT = 0.25; nearest = torches.filter((x) => x.f.visible).map((x) => [x, x.pos.distanceToSquared(playerPos)]).sort((a, b) => a[1] - b[1]).slice(0, lights.length); } // re-sorted 4x a second, not every frame
    if (nearest) lights.forEach((l, i) => { const n = nearest[i]; if (!n) { l.intensity = 0; return; } l.position.copy(n[0].pos); l.intensity = (spec.light ? 5 : 9) * (1 + 0.15 * Math.sin(t * 11 + n[0].seed)); });
    for (const d of doorMap.values()) { d.open += (d.target - d.open) * Math.min(1, dt * 2.2); d.hinge.rotation.y = -d.open * 1.75; d.pool.material.opacity = d.open * (spec.light ? 0.35 : 0.22) * (1 + 0.08 * Math.sin(t * 7 + d.open)); d.pool.visible = d.open > 0.01; d.seal.material.opacity = d.target ? 0 : (d.d.state === 'due' ? 0.25 + 0.25 * Math.sin(t * 4) : 0); d.seal.visible = d.seal.material.opacity > 0.01; } // invisible planes cost no draw call
    if (bursts.length) updBursts(dt);
    for (const r of rings) { r.r1.rotation.z += dt * 1.6; r.r2.rotation.z -= dt * 2.4; }
    dustT -= dt; const pos = dg.attributes.position; if (N && dustT <= 0) { dustT = 1 / 20; for (let i = 0; i < N; i++) { pos.array[i * 3] = base[i * 3] + 0.25 * Math.sin(t * 0.3 + i); pos.array[i * 3 + 1] = (base[i * 3 + 1] + t * 0.05 * (1 + (i % 3))) % H; pos.array[i * 3 + 2] = base[i * 3 + 2] + 0.2 * Math.cos(t * 0.2 + i); } pos.needsUpdate = true; } // the dust drifts slowly: 20 updates a second are plenty
    tmp.set(0, 0, 0);
  }
  // state: 'open' (swung wide, lit doorway, CLEARED seal), 'ajar' (a partly done card: opened a crack, a part-filled seal),
  // 'sealed' or 'due'. extra = { frac, part } for 'ajar'; burst: a flash of sparks at the doorway (the moment a card is finished)
  function setDoor(id, state, extra = {}, burst = false) {
    const d = doorMap.get(id); if (!d) return; if (d.d.state === state && d.d.part === extra.part) return;
    d.d = { ...d.d, state, frac: extra.frac, part: extra.part }; d.target = state === 'open' ? 1 : state === 'ajar' ? 0.22 : 0;
    d.plM.map?.dispose(); d.leafM.map?.dispose();
    d.plM.map = plaqueTex(d.d); d.plM.needsUpdate = true; d.leafM.map = leafTex(d.d); d.leafM.needsUpdate = true;
    if (burst) doBurst(d);
  }
  const bursts = [];
  function doBurst(d) { // a ring of sparks that flies out of the doorway and fades in a second: one draw call, removed afterwards
    const n = 36, geo = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), vel = [];
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; vel.push(new THREE.Vector3(Math.cos(a) * 1.4, 1.2 + Math.sin(a) * 1.4, 0.9 + (i % 3) * 0.3)); }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const m = new THREE.PointsMaterial({ color: 0x8fe39a, size: 0.09, transparent: true, opacity: 1, depthWrite: false }), pts = new THREE.Points(geo, m);
    pts.position.set(0, 1.3, 0.3); d.pl.parent.add(pts); bursts.push({ pts, vel, t: 0 });
  }
  function updBursts(dt) {
    for (let k = bursts.length - 1; k >= 0; k--) {
      const b = bursts[k]; b.t += dt; const a = b.pts.geometry.attributes.position;
      b.vel.forEach((v, i) => { a.array[i * 3] = v.x * b.t; a.array[i * 3 + 1] = v.y * b.t - 1.6 * b.t * b.t; a.array[i * 3 + 2] = v.z * b.t; }); a.needsUpdate = true;
      b.pts.material.opacity = Math.max(0, 1 - b.t / 1.1);
      if (b.t > 1.1) { b.pts.parent.remove(b.pts); b.pts.geometry.dispose(); b.pts.material.dispose(); bursts.splice(k, 1); }
    }
  }
  function setSign(id, lit) { const s = signMap.get(id); if (s) { s.torch.f.visible = !!lit; s.d.lit = !!lit; } }
  function setEcho(id, gone) { const it = its.find((x) => x.id === `tw-echo:${id}`); if (it) { it.gone = gone; if (gone) world.interactables = world.interactables.filter((x) => x !== it); } }
  const ray = new THREE.Raycaster();
  function pick(ndc, camera) { ray.setFromCamera(ndc, camera); const hit = ray.intersectObjects(meshes, false).find((h) => h.distance < 9 && !h.object.userData.it?.gone); return hit ? hit.object.userData.it : null; }
  function dispose() {
    world.scene.remove(group); world.interactables = world.interactables.filter((x) => !its.includes(x));
    world.scene.background = prevBg; world.scene.fog = prevFog;
    group.traverse((o) => { o.geometry?.dispose?.(); const m = o.material; if (m) (Array.isArray(m) ? m : [m]).forEach((x) => x.dispose?.()); });
    for (const t of textures) t.dispose?.();
  }
  const bounds = { xmin: -W / 2 + 0.45, xmax: W / 2 - 0.45, zmin: zEnd + 0.9, zmax: z0 - 0.5 };
  return { group, update, dispose, setDoor, setSign, setEcho, pick, bounds, start: z0 - 1.0, length: L, its, doorIds: () => [...doorMap.keys()], doorState: (id) => doorMap.get(id)?.d.state, doorOpen: (id) => doorMap.get(id)?.open, bursts: () => bursts.length, crypt: true };
}
