// Line icons for the interface (instead of emojis, which look different on every phone and do not follow the theme).
// ic(name) returns an inline SVG drawn with currentColor, sized to the surrounding text (CSS .ic in style.css).
const P = {
  book: '<path d="M2 5h7a3 3 0 0 1 3 3v12a2 2 0 0 0-2-2H2z"/><path d="M22 5h-7a3 3 0 0 0-3 3v12a2 2 0 0 1 2-2h8z"/>',
  coffee: '<path d="M4 9h12v5a6 6 0 0 1-6 6h0a6 6 0 0 1-6-6z"/><path d="M16 11h1.5a2.5 2.5 0 0 1 0 5H16"/><path d="M8 3v2.5M12 3v2.5"/>',
  bricks: '<rect x="3" y="5" width="18" height="14" rx="1.5"/><path d="M3 9.7h18M3 14.3h18M9 5v4.7M15 9.7v4.6M8 14.3V19M16 14.3V19"/>',
  flame: '<path d="M12 3c.8 3.2 5 5.4 5 10.2A5 5 0 0 1 7 13.2c0-2.4 1.3-3.9 2.4-4.9.4 1.9 1.3 2.9 2.4 3.1-.3-2.8-.8-5.5.2-8.4z"/>',
  steps: '<path d="M7.5 3.5c1.6 0 2.5 1.9 2.5 4.2S9.1 12 7.5 12 5 10 5 7.7s.9-4.2 2.5-4.2zM6 14.5h3v1.8a1.5 1.5 0 0 1-3 0z"/><path d="M16.5 8.5c1.6 0 2.5 1.9 2.5 4.2S18.1 17 16.5 17 14 15 14 12.7s.9-4.2 2.5-4.2zM15 19.5h3v.3a1.5 1.5 0 0 1-3 0z"/>',
  bulb: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-4 10.5c.8.8 1 1.5 1 2.5h6c0-1 .2-1.7 1-2.5A6 6 0 0 0 12 3z"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  review: '<path d="M20 12a8 8 0 1 1-2.4-5.7"/><path d="M20 4v5h-5"/>',
  again: '<path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v5h5"/>',
  pencil: '<path d="M4 20l4.2-1L19 8.2 15.8 5 5 15.8z"/><path d="M13.6 7.2l3.2 3.2"/>',
  pen: '<path d="M12 20h8"/><path d="M16.5 3.6a2.1 2.1 0 0 1 3 3L7.5 18.6 3.5 20l1.4-4z"/>',
  star: '<path d="M12 3.3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17.3l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
  starFull: '<path fill="currentColor" d="M12 3.3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17.3l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.4-4.4"/>',
  speech: '<path d="M4 5h16v10.5H9.5L5 19.5v-4H4z"/>',
  zap: '<path d="M13 2.5L4.5 13.5h6.5l-1 8 8.5-11H12z"/>',
  sparkle: '<path d="M12 3l1.9 6.1L20 11l-6.1 1.9L12 19l-1.9-6.1L4 11l6.1-1.9z"/>',
  shuffle: '<path d="M3 7h3.5c2 0 3.2.9 4.3 2.4l2.4 3.2c1.1 1.5 2.3 2.4 4.3 2.4H21M3 17h3.5c1.5 0 2.5-.5 3.4-1.4M14.1 8.4C15 7.5 16 7 17.5 7H21"/><path d="M18.5 4.5L21 7l-2.5 2.5M18.5 14.5L21 17l-2.5 2.5"/>',
  timer: '<circle cx="12" cy="13.5" r="7.5"/><path d="M12 9.5v4l2.5 2M9.5 2.5h5"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
  hammer: '<path d="M14.5 4.5l5 5-2.2 2.2-5-5z"/><path d="M12.3 6.7L9 3.5 6.5 6l3.2 3.3M13.5 10.5L4 20"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
  swords: '<path d="M4 4l9.5 9.5M14 4h6v6L10.5 19.5M4 20l3.5-3.5M20 20l-3.5-3.5M6.5 13.5l4 4M17.5 13.5l-4 4"/>',
  shield: '<path d="M12 3l8 3v6c0 4.8-3.4 8-8 9-4.6-1-8-4.2-8-9V6z"/>',
  scale: '<path d="M12 4v16M7.5 20h9M5 7.5h14"/><path d="M5 7.5l-2.8 6a2.8 2.8 0 0 0 5.6 0zM19 7.5l-2.8 6a2.8 2.8 0 0 0 5.6 0z"/>',
  list: '<rect x="4" y="3.5" width="16" height="17" rx="2"/><path d="M8 8.5h8M8 12h8M8 15.5h5"/>',
  therefore: '<circle cx="12" cy="6.5" r="1.4" fill="currentColor"/><circle cx="6.5" cy="17" r="1.4" fill="currentColor"/><circle cx="17.5" cy="17" r="1.4" fill="currentColor"/>',
  play: '<path fill="currentColor" d="M7.5 4.5l12 7.5-12 7.5z"/>',
  pause: '<path fill="currentColor" d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/>',
  // the tower (attack sorts, hearts, keys, relics)
  heart: '<path fill="currentColor" d="M12 20.5 3.2 11.7A5 5 0 0 1 12 5.6a5 5 0 0 1 8.8 6.1z"/>',
  key: '<circle cx="7.5" cy="12" r="3.8"/><path d="M11.3 12H21M17.5 12v3.5M20.5 12v2.5"/>',
  crown: '<path d="M3.5 18.5h17M4 16 3 7l5 4 4-6 4 6 5-4-1 9z"/>',
  door: '<path d="M6 21V5a6 6 0 0 1 12 0v16M3.5 21h17"/><circle cx="14.5" cy="13" r="1" fill="currentColor"/>',
  cloud: '<path d="M7 18h10.5a4 4 0 0 0 .4-8 6 6 0 0 0-11.6 1.5A3.3 3.3 0 0 0 7 18z"/>',
  dice: '<rect x="4" y="4" width="16" height="16" rx="2"/><circle cx="8.5" cy="8.5" r="1.3" fill="currentColor"/><circle cx="15.5" cy="15.5" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/>',
  rune: '<path d="M8 3v18M8 4l8 5-8 5M8 14l8 7"/>',
  ritual: '<circle cx="12" cy="12" r="9"/><path d="M12 3.5l5 15.3L4 9.3h16L7 18.8z"/>',
  swarm: '<circle cx="7" cy="8" r="2.2"/><circle cx="16.5" cy="7" r="1.8"/><circle cx="12" cy="13" r="2.6"/><circle cx="6" cy="17" r="1.6"/><circle cx="17.5" cy="16.5" r="2"/>',
  ghost: '<path d="M5 21V10a7 7 0 0 1 14 0v11l-2.3-2-2.4 2-2.3-2-2.3 2-2.4-2z"/><circle cx="9.5" cy="10.5" r="1.2" fill="currentColor"/><circle cx="14.5" cy="10.5" r="1.2" fill="currentColor"/>',
  portal: '<ellipse cx="12" cy="12" rx="6" ry="9"/><ellipse cx="12" cy="12" rx="2.5" ry="5"/>',
  torch: '<path d="M10 11h4l-1 10h-2z"/><path d="M12 2.5c1.6 2 3 3.3 3 5.2a3 3 0 0 1-6 0c0-1.2.6-2 1.4-2.8.2 1 .7 1.6 1.4 1.7-.2-1.4-.3-2.7.2-4.1z"/>',
  scroll: '<path d="M6 4h11a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H7"/><path d="M6 4a2 2 0 0 0-2 2v1h4V6a2 2 0 0 0-2-2zM7 20a2 2 0 0 0 2-2v-1H5v1a2 2 0 0 0 2 2zM10 9h6M10 13h6"/>',
  skull: '<path d="M5 11a7 7 0 0 1 14 0c0 2.4-1 3.8-2 4.6V19H7v-3.4C6 14.8 5 13.4 5 11z"/><circle cx="9.3" cy="11.5" r="1.6" fill="currentColor"/><circle cx="14.7" cy="11.5" r="1.6" fill="currentColor"/><path d="M10 19v-2M14 19v-2"/>',
  stairs: '<path d="M3 20h5v-4h4v-4h4V8h5"/>',
  // the hub (Phase 3): places of the courtyard and cards of the codex
  anvil: '<path d="M3 7.5h12.5c2.2 0 4-.8 5.5-2v4c-1 1.6-2.6 2.5-4.5 2.5H15l1.5 5h-9l1.5-5H7c-2.2 0-4-1.6-4-3.8z"/><path d="M5.5 20.5h13"/>',
  trap: '<path d="M2.5 16h19M5.5 20h13"/><path d="M4 16l1.6-6 1.6 6 1.6-6 1.6 6 1.6-6 1.6 6 1.6-6 1.6 6 1.6-6 1.6 6"/>',
  shrine: '<path d="M2.5 5.5c6.3 1.8 12.7 1.8 19 0"/><path d="M4.5 10h15M7 7v14M17 7v14M12 7.2V10"/>',
  dummy: '<circle cx="12" cy="5" r="2.6"/><path d="M12 7.6V21M4.5 10.5h15M8 21h8M8.5 14.5h7"/>',
  grave: '<path d="M7 20V9.5a5 5 0 0 1 10 0V20"/><path d="M3.5 20.5h17M12 9v6.5M9.3 11.6h5.4"/>',
  oracle: '<circle cx="12" cy="10" r="6.5"/><path d="M6.5 20.5h11l-1.8-3.6H8.3z"/><path d="M9.3 8.6a3.2 3.2 0 0 1 2.7-2.1"/>',
  cauldron: '<path d="M4.5 10.5h15l-1.4 6.6a3 3 0 0 1-3 2.4H8.9a3 3 0 0 1-3-2.4z"/><path d="M3 10.5h18M8.5 7a1.6 1.6 0 1 1 3.2 0M13 4.6a1.6 1.6 0 1 1 3.2 0M7.5 21.5l.9-2M16.5 21.5l-.9-2"/>',
  hourglass: '<path d="M6 3h12M6 21h12"/><path d="M7.5 3c0 4.6 9 5 9 9s-9 4.4-9 9M16.5 3c0 4.6-9 5-9 9s9 4.4 9 9"/><path d="M10 18.5h4"/>',
  board: '<rect x="3" y="3.5" width="18" height="12.5" rx="1"/><path d="M7 16v5M17 16v5M6.5 7.5h5.5M6.5 10.5h4.5M6.5 13h5M14.5 7h3.5v5h-3.5z"/>',
  cross: '<rect x="3.5" y="3.5" width="17" height="17" rx="2"/><path d="M12 7.5v9M7.5 12h9"/>',
  well: '<path d="M5.5 11.5h13V20h-13z"/><path d="M3 11.5h18M7 11.5V6M17 11.5V6M4 6h16M12 6v3.5M5.5 15.7h13"/>',
  shelf: '<path d="M4.5 3.5v17M8.5 3.5v17M12 5.2l3.6-1.1 4.5 15.9-3.6 1.1z"/><path d="M3 20.5h18"/>',
  alpha: '<path d="M19 7.5c-1.6 5.2-4.2 10.5-8.5 10.5a4.7 4.7 0 0 1 0-9.4c3.8 0 5.6 5.9 8.5 9.4"/>',
  quill: '<path d="M20.5 3C13.5 4 8.5 9 7.5 16l-2.5 5 4.6-3.4C16 16.5 19.6 11 20.5 3z"/><path d="M7.8 16.2l6.5-6.5"/>',
  journal: '<path d="M5 3.5h12.5a1.5 1.5 0 0 1 1.5 1.5v16H7a2 2 0 0 1-2-2z"/><path d="M5 18.5a2 2 0 0 1 2-2h12M9 7.5h6.5M9 10.5h4.5"/>',
  map: '<path d="M3 6l6-2.2 6 2.2 6-2.2v14.4L15 20.4l-6-2.2-6 2.2z"/><path d="M9 3.8v14.4M15 6v14.4"/>',
  stars: '<circle cx="6" cy="6.5" r="1.7"/><circle cx="17.5" cy="5" r="1.7"/><circle cx="12" cy="12.5" r="1.7"/><circle cx="18.5" cy="18" r="1.7"/><circle cx="5" cy="18.5" r="1.7"/><path d="M7.2 7.7l3.6 3.6M12.8 11l3.9-4.6M13.3 13.6l3.9 3.3M10.7 13.6l-4.3 3.8"/>',
  bridge: '<path d="M2 17h20M4 17V8.5M20 17V8.5M4 8.5c4 0 5.6 3.5 8 3.5s4-3.5 8-3.5"/><path d="M8 10.8V17M12 12v5M16 10.8V17"/>',
  flask: '<path d="M9 3h6M10 3v6l-5.5 9.6A1.6 1.6 0 0 0 5.9 21h12.2a1.6 1.6 0 0 0 1.4-2.4L14 9V3"/><path d="M7.2 15h9.6"/>',
  sigma: '<path d="M18 4.5H6l6.8 7.5L6 19.5h12"/>',
  sun: '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
  spread: '<path d="M2.5 7.5l5-1.5 3 11-5 1.5z"/><path d="M9.5 4h5v13h-5z"/><path d="M16.5 6l5 1.5-3 11-5-1.5z"/>',
  horns: '<path d="M7.5 9.5C5 9 3.2 6.8 3.5 3.5c1.2 2.2 3 3 5.2 3.2M16.5 9.5c2.5-.5 4.3-2.7 4-6-1.2 2.2-3 3-5.2 3.2"/><path d="M12 6.5c-3.3 0-5.5 2.3-5.5 5.6 0 2 1 3.4 2.3 4.2V20h6.4v-3.7c1.3-.8 2.3-2.2 2.3-4.2 0-3.3-2.2-5.6-5.5-5.6z"/><circle cx="9.8" cy="12" r="1.1" fill="currentColor"/><circle cx="14.2" cy="12" r="1.1" fill="currentColor"/><path d="M11 20v-2M13 20v-2"/>',
  medal: '<circle cx="12" cy="14.5" r="5.5"/><path d="M8.5 10.2 5.5 3h4l2.5 5.5M15.5 10.2 18.5 3h-4L12 8.5"/>',
};
// The same icons drawn onto a 2D canvas (3D door plaques and signboards): path, circle, rect and ellipse elements of an icon,
// stroked with the given colour (filled where the icon says fill="currentColor").
export function drawIcon(g, name, x, y, size, color, lw = 2) {
  const src = P[name] || ''; g.save(); g.translate(x, y); g.scale(size / 24, size / 24); g.lineWidth = lw * 24 / size; g.lineCap = 'round'; g.lineJoin = 'round';
  g.strokeStyle = color; g.fillStyle = color;
  for (const m of src.matchAll(/<(path|circle|rect|ellipse)([^>]*)\/>/g)) {
    const a = Object.fromEntries([...m[2].matchAll(/([a-z-]+)="([^"]*)"/g)].map((x) => [x[1], x[2]])), p = new Path2D(), n = (k) => +(a[k] || 0);
    if (m[1] === 'path') p.addPath(new Path2D(a.d)); else if (m[1] === 'circle') p.arc(n('cx'), n('cy'), n('r'), 0, Math.PI * 2);
    else if (m[1] === 'ellipse') p.ellipse(n('cx'), n('cy'), n('rx'), n('ry'), 0, 0, Math.PI * 2); else p.rect(n('x'), n('y'), n('width'), n('height'));
    if (a.fill === 'currentColor') g.fill(p); else g.stroke(p);
  }
  g.restore();
}
export const ic = (name, cls = '') => `<svg class="ic${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${P[name] || ''}</svg>`;
export const ICON_NAMES = Object.keys(P);
