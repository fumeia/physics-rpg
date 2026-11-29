// Light theme for the 3D world (nexus and rooms): its own palette instead of an inverted dark scene.
// The world code builds everything for the dark look; in light mode every material is restyled once when it first appears
// (world.update walks the scene twice a second, a material is touched only once):
//   - lit surfaces (floors, walls, consoles): dark colours become pale, slightly tinted versions of the same hue
//   - glowing / additive things (particles, beams, halos, lines): drawn normally (additive light is invisible on white) and
//     darkened to an ink of the same hue, so they read like a drawing on paper
//   - emissive glow is toned down (a glowing object on a bright floor looks washed out)
// Text sprites (canvas textures with their own dark panel) are left alone: they read like cards on the light floor.
import * as THREE from 'three';

export const LIGHT = {
  sky: 0xeef2f8, // nexus: pale morning sky
  room: 0xeef2f7, // rooms: a clean light lab (the same light grey as the page)
  hemiSky: 0xffffff, hemiGround: 0xc9d3e2,
};
const done = new WeakSet();
const hsl = { h: 0, s: 0, l: 0 };

function pale(c) { // surfaces: near-white with only a hint of the hue (a clean lab, not a lavender one)
  c.getHSL(hsl); c.setHSL(hsl.h, Math.min(0.1, hsl.s * 0.3), 0.84 + 0.12 * hsl.l);
}
function ink(c) { // marks on paper: keep the hue, a saturated mid-dark tone; white/grey becomes slate
  c.getHSL(hsl);
  if (hsl.s < 0.12) c.setHSL(0.6, 0.25, 0.32); else c.setHSL(hsl.h, Math.min(0.85, hsl.s * 1.05 + 0.1), Math.min(0.45, 0.22 + 0.25 * hsl.l));
}

function restyle(m) {
  if (!m || done.has(m)) return; done.add(m);
  if (m.isShaderMaterial || m.isRawShaderMaterial) return;
  if (m.userData?.keep) return; // e.g. a black hole stays black
  if (m.map && !(m.isSpriteMaterial && m.blending === THREE.AdditiveBlending)) return; // textured panels (signs, consoles, labels): their canvas is already drawn in the light palette, a tint would only grey it
  const glowing = m.blending === THREE.AdditiveBlending;
  if (glowing) { m.blending = THREE.NormalBlending; m.needsUpdate = true; }
  if (m.isSpriteMaterial) { // soft glow blobs: a tinted ink haze; text sprites (no additive blending) stay as they are
    if (glowing && m.color) { ink(m.color); m.opacity = (m.opacity ?? 1) * 0.55; }
    return;
  }
  if (m.isPointsMaterial || m.isLineBasicMaterial || m.isLineDashedMaterial) {
    if (m.vertexColors) m.color?.setRGB(0.42, 0.44, 0.5); // multiplies the per-point colours: darker, same hues
    else if (m.color) ink(m.color);
    return;
  }
  if (m.isMeshBasicMaterial) { // unlit: glow shells, beams, markers
    if (!m.color) return;
    if (glowing || m.transparent) { ink(m.color); if (glowing) m.opacity = Math.min(1, (m.opacity ?? 1) * 0.8); }
    else { m.color.getHSL(hsl); if (hsl.l < 0.3) pale(m.color); else ink(m.color); }
    return;
  }
  if (m.isMeshStandardMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial) {
    const e = m.emissive, glowsBright = e && (m.emissiveIntensity ?? 1) > 0 && Math.max(e.r, e.g, e.b) > 0.15;
    if (glowsBright) { // accent pieces (rails, rings, glowing atoms): keep their colour as a clear mid tone, with a little glow
      e.getHSL(hsl); m.color.setHSL(hsl.h, Math.max(0.55, hsl.s), 0.52); m.emissive.setHSL(hsl.h, Math.max(0.55, hsl.s), 0.3); m.emissiveIntensity = 0.45;
    } else if (m.color) { m.color.getHSL(hsl); if (hsl.l < 0.45) pale(m.color); }
  }
}

export function lightify(root) {
  root.traverse((o) => { const m = o.material; if (Array.isArray(m)) m.forEach(restyle); else restyle(m); });
}
