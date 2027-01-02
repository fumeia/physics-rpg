// Topics: the backbone of progress. Every course is an ordered list of topics (script order), each with its exam frequency
// (content/radar.json: in how many old exams it appeared), and every card of the game (lesson, quiz, derivation, calculation,
// lab, old-exam problem, script reading, exercise-sheet question, book exercise) belongs to exactly one topic.
// Pure logic, no DOM: used by campaign.js / campaignui.js, tested by test/topics-check.mjs.
//
// Assignment of a card, first rule that applies:
//   1. PIN: an explicit card id -> topic (for the few cards whose title would mislead the keywords)
//   2. keywords: the best-scoring topic of the course; a topic whose radar rooms contain the card's room gets a head start
//   3. the only topic whose radar rooms contain the card's room
//   4. ROOM_DEFAULT: the room's main topic
// Astro book exercises and the Choudhuri sheet plan carry the chapter number, which maps to a topic directly (CHAPTER) before 3.

// Script order per course (QM: the lecture script chapters 1-11; solid state: the 2026 script chapters 1-6; astro: Choudhuri's chapters).
export const TOPIC_ORDER = {
  qm: ['ehrenfest-continuity', 'box-well-parity', 'scattering-1d', 'tunneling', 'wkb', 'postulates', 'symmetry-operators', 'uncertainty',
    'heisenberg-picture', 'ho-ladder', 'ho-2d-3d', 'angular-momentum', 'central-potential', 'hydrogen', 'spin-in-b-field', 'spin-addition',
    'epr-entanglement', 'density-matrices', 'pt-nondegenerate', 'pt-degenerate', 'zeeman-finestructure', 'pt-time-dependent', 'variational',
    'born-partial-waves'],
  'solid-state': ['lattice-bz', 'diffraction', 'bonding', 'phonons', 'specific-heat', 'free-electron', 'dos-2d', 'bands', 'transport', 'hall',
    'semiconductors', 'doping-pn', 'magnetism', 'superconductivity'],
  astrophysics: ['magnitudes', 'angular-size', 'radiative-transfer', 'blackbody', 'hydrostatic', 'hr-diagram', 'eddington', 'virial',
    'nucleosynthesis', 'neutrinos-sn', 'degenerate-stars', 'galaxy-structure', 'extinction', 'ism', 'stellar-dynamics', 'jeans-bremsstrahlung',
    'agn-morphology', 'tde-quasar', 'redshift-distances', 'friedmann', 'cmb', 'bbn-recombination', 'inflation-sz', 'relativity', 'full-exams'],
};

// Topics that are not in the exam radar (no old exam asked them) but hold cards of the game.
export const EXTRA_TOPICS = [
  { course: 'astrophysics', topic: 'relativity', label: 'General relativity, black holes (Ch. 12–13)', count: 0, of: 4, rooms: ['relativity-annex'] },
  // crown: whole old exams (every topic at once); Phase 2 puts it at the top of the tower
  { course: 'astrophysics', topic: 'full-exams', label: 'Whole old exams (multiple-choice sets)', count: 4, of: 4, rooms: ['exam-hall'], crown: true },
];

// The room's main topic, used when nothing else decides.
export const ROOM_DEFAULT = {
  qm: { 'tunneling-bridge': 'scattering-1d', 'harmonic-oscillator-elevator': 'ho-ladder', 'angular-momentum-spin': 'angular-momentum',
    'perturbation-forge': 'pt-nondegenerate', 'hydrogen-lamp': 'hydrogen', 'spin-addition-stern-gerlach': 'spin-addition',
    'formalism-and-uncertainty': 'postulates', 'entanglement-lab': 'epr-entanglement', 'wave-mechanics-basics': 'box-well-parity' },
  'solid-state': { 'lattice-gate': 'lattice-bz', 'bonding-grotto': 'bonding', 'phonon-halls': 'phonons', 'fermi-sea': 'free-electron',
    'drift-corridor': 'transport', 'semiconductor-forge': 'semiconductors', 'magnet-vault': 'magnetism', 'degenerate-core': 'free-electron' },
  astrophysics: { 'photometry-radiation': 'magnitudes', 'radiative-transfer': 'radiative-transfer', 'stellar-forge': 'hydrostatic',
    'nuclear-furnace': 'nucleosynthesis', 'degenerate-matter': 'degenerate-stars', 'interstellar-medium': 'ism',
    'galactic-dynamics': 'galaxy-structure', 'active-galaxies': 'agn-morphology', 'expanding-universe': 'friedmann',
    'early-universe': 'bbn-recombination', 'relativity-annex': 'relativity', 'exam-hall': 'magnitudes' },
};

// Choudhuri chapter -> topic (astro book exercises "Choudhuri 3.2", the sheet plan's sheet.chapter)
export const CHAPTER = { 1: 'magnitudes', 2: 'radiative-transfer', 3: 'hydrostatic', 4: 'nucleosynthesis', 5: 'degenerate-stars', 6: 'galaxy-structure',
  7: 'stellar-dynamics', 8: 'jeans-bremsstrahlung', 9: 'agn-morphology', 10: 'friedmann', 11: 'bbn-recombination', 12: 'relativity', 13: 'relativity', 14: 'friedmann' };

// Keywords per topic (regular expressions, matched case-insensitively against a card's title, source and short text).
// A title hit counts three times as much as a hit in the rest of the text.
export const KEYWORDS = {
  qm: {
    'ehrenfest-continuity': ['ehrenfest', 'continuity', 'probability current', 'current density', 'galile', 'compton', 'de broglie', 'bohr'],
    'box-well-parity': ['box', 'infinite well', 'finite well', 'square well', 'parity', 'bound state', 'half-box', 'sudden', 'nodes?', 'gaussian wave ?packet', 'wave ?packet', 'spreading', 'circular well', 'ring'],
    'scattering-1d': ['scattering', 'reflect', 'transmi', 'delta.potential', 'delta well', '\\u03b4-potential', '\\bstep\\b', 's-matrix', 'transfer matrix', 'deuteron'],
    tunneling: ['tunnel', 'barrier', 'stm', 'e\\^\\{?-2'],
    wkb: ['wkb', 'semiclassical', 'bohr.sommerfeld'],
    postulates: ['postulate', 'hilbert', 'self-adjoint', 'hermitian', 'dirac notation', 'projector', 'spectral', 'measurement', 'finite-dimensional', 'two-level', 'observable', 'eigenbasis'],
    'symmetry-operators': ['symmetry operator', 'exchange operator', 'translation', 'weyl', 'wigner', 'generator', 'unitary'],
    uncertainty: ['uncertainty', 'robertson', 'schr\\u00f6dinger.robertson', '\\\\delta x', 'zeno', 'time.energy'],
    'heisenberg-picture': ['heisenberg picture', 'heisenberg equation', 'commutator', 'conservation', 'propagator', 'interaction picture', 'time evolution operator', 'picture'],
    'ho-ladder': ['oscillator', 'ladder', 'coherent', 'creation', 'annihilation', 'hermite', 'number operator', 'a\\^\\\\dagger', 'supersymm', 'factori[sz]'],
    'ho-2d-3d': ['2d oscillator', '3d oscillator', '2d ho', '3d ho', 'isotropic', 'degeneracy', 'su\\(3\\)', 'two-dimensional oscillator', 'three-dimensional oscillator', 'schwinger'],
    'angular-momentum': ['angular momentum', 'so\\(3\\)', 'su\\(2\\)', 'ladder operators? j', 'j\\(j\\+1\\)', 'l_z', 'rotation', 'pauli matri', 'spherical harmonic', 'rigid rotor', 'spin.1\\b', 'spin 1\\b', 'vector operator', 'tensor operator', 'projective'],
    'central-potential': ['central', 'radial', 'spherical well', '3d wave', 'three-dimensional', 'bessel', 'polar coord', 'effective potential', 'hard sphere'],
    hydrogen: ['hydrogen', 'rydberg', 'runge', 'lenz', 'so\\(4\\)', 'bohr radius', 'hydrogenic', 'coulomb', 'balmer', 'lyman', 'spectral line', 'lamp'],
    'spin-in-b-field': ['magnetic field', 'larmor', 'precession', 'spin.1/2 in', 'spin in a', 'rabi', 'stern.gerlach', 'resonance'],
    'spin-addition': ['addition', 'clebsch', 'triplet', 'singlet', 'tensor product of rep', 'total spin', 'two spin', 'composite', 'd_?j1', 's1.?\\\\cdot.?s2', 'coupled basis'],
    'epr-entanglement': ['epr', 'entangle', 'bell', 'chsh', 'hardy', 'teleport', 'cloning', 'correlation', 'alice', 'bob'],
    'density-matrices': ['density matri', 'density operator', 'mixed state', 'purity', 'partial trace', 'reduced'],
    'pt-nondegenerate': ['perturbation', 'anharmonic', 'first.order', 'second.order', 'p\\^4', 'p\\^6', 'feynman.hellmann', 'brillouin', 'quadratic perturbation', '\\\\lambda x'],
    'pt-degenerate': ['degenerate perturbation', 'stark', 'good quantum number', 'degenerate pt'],
    'zeeman-finestructure': ['zeeman', 'fine.structure', 'spin.orbit', 'paschen', 'land\\u00e9', 'lande', 'g.factor', 'relativistic correction'],
    'pt-time-dependent': ['time.dependent perturbation', 'golden rule', 'transition rate', 'transition probability', 'fermi.s golden'],
    variational: ['variational', 'ritz', 'trial'],
    'born-partial-waves': ['born approx', 'partial wave', 'lippmann', 'phase shift', 'green.s function', 'cross section'],
  },
  'solid-state': {
    'lattice-bz': ['lattice', 'primitive', 'wigner.seitz', 'brillouin', 'reciprocal', 'bravais', 'unit cell', 'basis', 'honeycomb', 'graphene', 'perovskite', 'packing', 'fcc', 'bcc', 'hexagonal'],
    diffraction: ['diffraction', 'bragg', 'laue', 'structure factor', 'ewald', 'debye.scherrer', 'x.ray', 'neutron diffraction', 'extinction', 'form factor', 'scattering angle', 'intensit'],
    bonding: ['bond', 'van der waals', 'lennard', 'madelung', 'ionic', 'covalent', 'cohesive', 'bulk modulus', 'noble.gas'],
    phonons: ['phonon', 'dispersion', 'chain', 'acoustic', 'optical branch', 'sound', 'group velocity', 'inelastic', 'lattice vibration', 'spring'],
    'specific-heat': ['debye', 'einstein', 'heat capacity', 'specific heat', 'c_v', 'c\\(t\\)', 'dulong', 't\\^3', 'gr\\u00fcneisen', 'grueneisen', 'thermal expansion'],
    'free-electron': ['free.electron', 'fermi energy', 'fermi gas', 'fermi sphere', 'fermi surface', 'e_f', 'k_f', 'pauli exclusion', 'degenera', 'white dwarf', 'chandrasekhar', 'electron gas', 'sommerfeld'],
    'dos-2d': ['2d', 'two.dimensional', 'density of states'],
    bands: ['bloch', 'band', 'tight.binding', 'nearly free', 'kronig', 'effective mass', 'gap 2', 'u_g', 'zone boundary'],
    transport: ['drude', 'conductiv', 'resistiv', 'mobility', 'mean free path', 'scattering time', 'relaxation time', 'matthiessen', 'wiedemann', 'franz', 'thermal conduct', 'screening', '\\\\rho\\(t\\)'],
    hall: ['hall'],
    semiconductors: ['semiconductor', 'gap', 'intrinsic', 'carrier', 'mass.action', 'cyclotron', 'holes?', 'silicon', 'germanium', 'gaas', 'led', 'photovolta', 'direct', 'indirect'],
    'doping-pn': ['dop', 'donor', 'acceptor', 'p.n', 'junction', 'depletion', 'diode', 'fermi level', 'extrinsic'],
    magnetism: ['magnet', 'exchange', 'curie', 'weiss', 'n\\u00e9el', 'neel', 'para', 'diamagn', 'ferro', 'antiferro', 'heisenberg', 'stoner', 'saturation', 'spin wave', 'magnon'],
    superconductivity: ['supercond', 'meissner', 'cooper', 'bcs', 'london'],
  },
  astrophysics: {
    magnitudes: ['magnitude', 'distance modulus', 'parallax', 'flux', 'luminosity distance', 'apparent', 'absolute', 'parsec', 'telescope', 'photometr'],
    'angular-size': ['angular size', 'angular diameter', 'resolution', 'resolv', 'diffraction limit', 'arcsec'],
    'radiative-transfer': ['specific intensity', 'intensity', 'optical depth', 'source function', 'transfer', 'kirchhoff', 'lte', 'opacity', 'limb', 'grey', 'gray', 'diffusion', 'mean free path'],
    blackbody: ['blackbody', 'black body', 'black-body', 'planck', 'wien', 'stefan', 'rayleigh', 'jeans limit', 'effective temperature', 't_eff'],
    hydrostatic: ['hydrostatic', 'stellar structure', 'central pressure', 'central temperature', 'constant.density', 'polytrop', 'lane.emden', 'main.sequence scaling', 'mass.luminosity', 'lifetime', 'kelvin', 'thermal energy of the sun'],
    'hr-diagram': ['hr diagram', 'h-r diagram', 'hertzsprung', 'spectral class', 'spectral type', 'stellar evolution', 'red giant', 'cluster age', 'turn.off', 'globular cluster m3'],
    eddington: ['eddington', 'accretion', 'salpeter', 'black hole growth', 'bh growth'],
    virial: ['virial'],
    nucleosynthesis: ['nucleosynth', 'binding energy', 'pp chain', 'pp.chain', 'cno', 'gamow', 'fusion', 'nuclear', 'triple.alpha', 'burning'],
    'neutrinos-sn': ['neutrino', 'supernova', 'sn ia', 'exoplanet', 'helioseism', 'transit', 'radial velocity'],
    'degenerate-stars': ['white dwarf', 'chandrasekhar', 'neutron star', 'pulsar', 'degenera', 'fermi', 'compact'],
    'galaxy-structure': ['rotation curve', 'galax(y|ies) structure', 'milky way', 'galactic', 'oort', 'population', 'disk', 'bulge', 'halo', 'dark matter', 'flat rotation', 'escape velocity', 'star count'],
    extinction: ['extinction', 'reddening', 'dust', 'color excess', 'colour excess', 'galactic latitude'],
    ism: ['interstellar', 'ism', '21.cm', 'hi\\b', 'hii', 'h ii', 'str\\u00f6mgren', 'stromgren', 'molecular cloud', 'ioni[sz]', 'cosmic ray', 'recombination line'],
    'stellar-dynamics': ['plummer', 'relaxation', 'jeans equation', 'dynamical friction', 'isothermal', 'stellar dynamics', 'collisionless', 'crossing time', 'two.body', 'n.body'],
    'jeans-bremsstrahlung': ['jeans', 'bremsstrahlung', 'synchrotron', 'free.free', 'jeans mass', 'jeans length', 'collapse'],
    'agn-morphology': ['agn', 'active galact', 'quasar', 'hubble sequence', 'morpholog', 'spiral', 'elliptical', 'tully', 'faber', 'cluster', 'superluminal', 'seyfert', 'blazar', 'jet', 'large.scale'],
    'tde-quasar': ['tidal', 'disrupt', 'variability', 'light.crossing', 'roche'],
    'redshift-distances': ['redshift', 'hubble law', 'hubble constant', 'distance measure', 'angular diameter distance', 'luminosity distance', 'cosmological distance', 'lookback'],
    friedmann: ['friedmann', 'frw', 'flrw', 'scale factor', 'a\\(t\\)', 'curvature', 'closed universe', 'age of the universe', 'critical density', 'dark energy', 'cosmological constant', 'equation of state', 'matter era', 'deceleration'],
    cmb: ['cmb', 'microwave background', 'bolometer', '2\\.7', 'cosmic background'],
    'bbn-recombination': ['bbn', 'big bang nucleo', 'radiation era', 'recombination', 'decoupling', 'last scattering', 'baryon.to.photon', 'helium abundance', 'structure formation', 'thermal history', 'relativistic gas', 'neutron.to.proton'],
    'inflation-sz': ['inflation', 'baryogenesis', 'sunyaev', 'sz effect', 'horizon problem', 'flatness problem'],
    relativity: ['tensor', 'metric', 'geodesic', 'schwarzschild', 'riemann', 'ricci', 'christoffel', 'covariant', 'perihelion', 'light bending', 'gravitational wave', 'einstein equation', 'event horizon'],
  },
};

// Explicit id -> topic, for cards whose words point elsewhere. Empty entries are fine; the test lists what came from which rule.
export const PIN = {
  // checked by hand against the card titles (see node test/topics-check.mjs --list)
  'qm-sheet-s9q8': 'zeeman-finestructure',
  'qm-gap-D2': 'zeeman-finestructure',
  'qm-am-D4': 'angular-momentum',
  'qm-am-Q2': 'angular-momentum', 'qm-am-c4': 'angular-momentum', 'qm-am-c5': 'angular-momentum', 'qm-am-D6': 'angular-momentum', 'qm-am-D7': 'angular-momentum', // index notation and Pauli products (sheet 9 Q7)
  'qm-am-c2': 'angular-momentum',
  'qm-wm-c2': 'box-well-parity',
  'qm-sheet-s3q1': 'box-well-parity',
  'qm-sheet-s9q5': 'ho-ladder',
  'qm-sa-L3': 'spin-addition',
  'qm-sa-c2': 'spin-addition',
  'qm-fu-b1': 'uncertainty',
  'qm-read-05a': 'uncertainty',
  'qm-sym-Q1': 'symmetry-operators',
  'qm-gap-Q1': 'pt-time-dependent',
  'qm-read-04c': 'postulates',
  'qm-sa-L2': 'spin-addition',
  'qm-sa-b2': 'spin-addition',
  'qm-ent-b2': 'epr-entanglement',
  'qm-sheet-s10q1': 'ho-2d-3d',
  'qm-ho-L4': 'ho-2d-3d',
  'qm-ho-D5': 'ho-2d-3d',
  'qm-ho-c4': 'ho-2d-3d',
  'qm-sheet-s7q1': 'ho-2d-3d',
  'qm-sheet-s7q3': 'ho-2d-3d',
  'qm-pf-L3': 'zeeman-finestructure',
  'qm-hl-D6': 'variational',
  'qm-sa-b3': 'spin-addition',
  'qm-sheet-s12q1': 'spin-addition',
  'qm-pf-L4': 'pt-time-dependent',
  'qm-pf-D2': 'pt-degenerate',
  'qm-pf-D5': 'pt-time-dependent',
  'qm-pf-c3': 'pt-time-dependent',
  'qm-pf-b2': 'zeeman-finestructure',
  'qm-pf-b3': 'pt-degenerate',
  'qm-read-01a': 'ehrenfest-continuity',
  'qm-sheet-s9q2': 'postulates',
  'ss-pho-SQ1': 'phonons',
  'ss-dri-b1': 'free-electron',
  'ss-lat-c3': 'diffraction',
  'ss-sheet-s5q1': 'specific-heat',
  'ss-sheet-s7q2': 'specific-heat',
  'ss-deg-D1': 'specific-heat',
  'ss-read-11': 'free-electron',
  'ss-sheet-s5q4': 'diffraction',
  'ss-fer-b1': 'bands',
  'lab-ss-fermi': 'free-electron',
  'ss-mag-D3': 'magnetism',
  'lab-ss-semi1d': 'semiconductors',
  'ss-dri-D1': 'hall',
  'ss-sheet-s10q2': 'hall',
  'ss-read-21': 'doping-pn',
  'astro-exam-L1': 'full-exams',
  'astro-exam-MC-W25': 'full-exams',
  'astro-exam-MC-S24': 'full-exams',
  'astro-exam-MC-W24': 'full-exams',
  'astro-exam-MC-P25': 'full-exams',
  'astro-gap-Q1': 'full-exams',
  'astro-book-1-1': 'galaxy-structure',
  'astro-forge-c1': 'eddington',
  'lab-astro-eddington': 'eddington',
  'astro-early-c2': 'bbn-recombination',
  'astro-gap-coord': 'magnitudes',
  'astro-rt-D2': 'radiative-transfer',
  'astro-rt-c2': 'radiative-transfer',
  'astro-read-03a': 'radiative-transfer',
  'astro-forge-D2': 'virial',
  'astro-forge-c5': 'virial',
  'astro-book-3-1': 'virial',
  'lab-astro-stellar': 'hydrostatic',
  'astro-book-3-3': 'hydrostatic',
  'astro-book-3-4': 'hydrostatic',
  'astro-book-3-5': 'eddington',
  'astro-agn-D1': 'jeans-bremsstrahlung',
  'astro-cosmo-c7': 'bbn-recombination',
  'astro-early-D1': 'bbn-recombination',
  'astro-early-c3': 'bbn-recombination',
  'astro-exam-b1': 'jeans-bremsstrahlung',
  'astro-exam-b5': 'virial',
  'astro-book-5-5': 'hydrostatic',
  'astro-read-13a': 'bbn-recombination',
  'astro-early-L4': 'bbn-recombination',
  'astro-early-c4': 'bbn-recombination',
  'astro-ism-L9': 'jeans-bremsstrahlung',
  'astro-forge-c4': 'tde-quasar',
  'astro-book-6-5': 'ism',
  'astro-book-6-6': 'ism',
  'astro-book-6-7': 'ism',
  'astro-dyn-c2': 'extinction',
  'astro-exam-b4': 'extinction',
  'astro-ism-L2': 'galaxy-structure',
  'astro-ism-L8': 'jeans-bremsstrahlung',
  'astro-book-8-1': 'jeans-bremsstrahlung',
  'astro-read-07a': 'galaxy-structure',
  'astro-agn-c1': 'jeans-bremsstrahlung',
  'astro-dyn-L6': 'stellar-dynamics',
};

const strip = (s) => String(s || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const textOf = (e) => strip([e.problem, e.goal, e.intro, e.setup, e.question, Array.isArray(e.statement) ? e.statement.join(' ') : e.statement, e.primer].filter(Boolean).join(' ')).slice(0, 600);
const titleOf = (e) => strip([e.title, e.source?.where].join(' '));
const compiled = {};
function rx(cid) {
  if (compiled[cid]) return compiled[cid];
  return (compiled[cid] = Object.fromEntries(Object.entries(KEYWORDS[cid] || {}).map(([t, ws]) => [t, ws.map((w) => new RegExp(w, 'i'))])));
}
function score(cid, topic, e) {
  const list = rx(cid)[topic] || [], ti = titleOf(e), tx = textOf(e);
  let s = 0; for (const r of list) { if (r.test(ti)) s += 3; else if (r.test(tx)) s += 1; }
  return s;
}
const chapterOf = (e) => { const m = String(e.title || '').match(/Choudhuri\s+(\d+)\.\d+/) || String(e.source?.where || '').match(/Exercise\s+(\d+)\.\d+/) || String(e.id || '').match(/^astro-book-(\d+)-/); return m ? +m[1] : null; };

// Which topic a card belongs to, with the rule that decided (pin, chapter, single, keyword, fallback).
export function assignTopic(cid, roomSlug, e, topics) {
  if (e.sol?.topic && topics.some((t) => t.id === e.sol.topic)) return { topic: e.sol.topic, via: 'pin' };
  if (PIN[e.id]) return { topic: PIN[e.id], via: 'pin' };
  const inRoom = topics.filter((t) => t.rooms.includes(roomSlug));
  if (cid === 'astrophysics' && (e.book || /^Choudhuri/.test(e.title || ''))) { const ch = chapterOf(e), t = ch && CHAPTER[ch];
    // within the chapter's topics a keyword may refine (ch. 1: magnitudes or angular size)
    if (t) { const best = bestOf(cid, topics.filter((x) => chapterGroup(t).includes(x.id)), e); return { topic: best ? best.id : t, via: 'chapter' }; } }
  // keywords over all topics of the course; a topic whose rooms hold the card gets a head start (+2) once a keyword hits
  const best = bestOf(cid, topics, e, roomSlug);
  if (best) return { topic: best.id, via: 'keyword' };
  if (inRoom.length === 1) return { topic: inRoom[0].id, via: 'single' };
  const d = ROOM_DEFAULT[cid]?.[roomSlug]; if (d) return { topic: d, via: 'fallback' };
  return { topic: inRoom[0]?.id || null, via: inRoom[0] ? 'fallback' : 'none' };
}
// topics that live in the same Choudhuri chapter as topic t (a keyword may pick any of them for a book exercise of that chapter)
const CH_GROUP = { magnitudes: ['magnitudes', 'angular-size'], 'radiative-transfer': ['radiative-transfer', 'blackbody'], hydrostatic: ['hydrostatic', 'hr-diagram', 'eddington', 'virial'],
  nucleosynthesis: ['nucleosynthesis', 'neutrinos-sn'], 'degenerate-stars': ['degenerate-stars', 'eddington'], 'galaxy-structure': ['galaxy-structure', 'extinction', 'ism'], 'stellar-dynamics': ['stellar-dynamics', 'virial'],
  'jeans-bremsstrahlung': ['jeans-bremsstrahlung', 'ism'], 'agn-morphology': ['agn-morphology', 'tde-quasar', 'eddington'], friedmann: ['friedmann', 'redshift-distances', 'cmb'], 'bbn-recombination': ['bbn-recombination', 'cmb', 'inflation-sz'], relativity: ['relativity'] };
const chapterGroup = (t) => CH_GROUP[t] || [t];
function bestOf(cid, cand, e, roomSlug = null) {
  let best = null, bs = 0; // ties: the earlier topic in script order (cand is in script order)
  for (const t of cand) { let s = score(cid, t.id, e); if (s > 0 && roomSlug && t.rooms.includes(roomSlug)) s += 2; if (s > bs) { bs = s; best = t; } }
  return best;
}

// Is a card counted for mastery? Simulations, the sandbox, generated cards and book exercises outside the sheet plan are assigned a
// topic (so they show up under it) but do not count for progress.
export const isCounted = (e) => !!e && e.type !== 'sandbox' && !e.sim && !e.synthetic && !(e.book && !e.sheet) && !e.constructed; // constructed problems (variants, expected papers) are training, not course progress
// The bucket of a card inside its topic: reading (guided script reading), theory (lesson, quiz), sheet (exercise sheet / book plan
// question), exam (old-exam problem), practice (derivations, calculations, labs, predict-observe), extra (not counted).
export function bucketOf(e) {
  if (!isCounted(e)) return 'extra';
  if (e.reading) return 'reading';
  if (e.sheet) return 'sheet';
  if (e.type === 'boss') return 'exam';
  if (e.type === 'lesson' || e.type === 'quiz') return 'theory';
  return 'practice';
}
export const BUCKETS = ['reading', 'theory', 'practice', 'sheet', 'exam', 'extra'];

// Build every course's topics from the radar and the loaded catalog.
//   radar: [{course, topic, label, count, of, rooms, note}] (content/radar.json .topics)
//   catalog: [{id, rooms: [{slug, title, encounters}]}]
//   sheetsByCourse: {course: {sheets: [{n, title, questions: [{q, enc}]}]}} (optional)
// Returns { courses: {cid: [topic]}, byKey: Map('cid/topic' -> topic), topicOf: Map(encId -> 'cid/topic'), via: {rule: n},
//           unassigned: [encId] }. A topic: { key, id, course, label, n (1-based position in the course), count, of, freq (0..1),
//           rooms, ids (every card), counted (ids that count), reading, theory, practice, sheet, exam, extra (id lists),
//           sheets: [{n, title, q: [{q, id}]}] (the exercise-sheet questions of this topic, grouped by sheet) }.
export function buildTopics(radar, catalog, sheetsByCourse = {}) {
  const courses = {}, byKey = new Map(), topicOf = new Map(), via = {}, unassigned = [], derive = new Set();
  const all = [...(radar || []), ...EXTRA_TOPICS];
  for (const c of catalog) {
    const order = TOPIC_ORDER[c.id] || [];
    const src = all.filter((t) => t.course === c.id);
    const ids = [...order.filter((id) => src.some((t) => t.topic === id)), ...src.map((t) => t.topic).filter((id) => !order.includes(id))];
    const list = ids.map((id, i) => { const t = src.find((x) => x.topic === id);
      const o = { key: `${c.id}/${id}`, id, course: c.id, label: t.label, note: t.note || '', crown: !!t.crown, n: i + 1, count: t.count || 0, of: t.of || 0, freq: t.of ? t.count / t.of : 0, rooms: t.rooms || [], ids: [], counted: [], sheets: [], out: [], scope: SCOPE[`${c.id}/${id}`] || null };
      for (const b of BUCKETS) o[b] = []; return o; });
    const by = new Map(list.map((t) => [t.id, t]));
    for (const r of c.rooms) for (const e of r.encounters) {
      if (topicOf.has(e.id)) continue; // a card placed in two rooms counts once
      const a = assignTopic(c.id, r.slug, e, list), t = by.get(a.topic);
      if (!t) { unassigned.push(e.id); continue; }
      via[a.via] = (via[a.via] || 0) + 1; topicOf.set(e.id, t.key);
      if (isOutOfScope(e.id)) { t.ids.push(e.id); t.out.push(e.id); continue; } // not in this year's exam: kept, labelled, never planned
      t.ids.push(e.id); t[bucketOf(e)].push(e.id); if (isCounted(e)) t.counted.push(e.id); if (e.type === 'derive') derive.add(e.id);
    }
    // QM exam style (lecturer, 2026-12-16): application and computation as in the sheets and Gaberdiel's old exams, only small
    // derivations. So inside a QM topic the calculation cards come before the derivation cards (stable otherwise).
    if (APPLY_FIRST.has(c.id)) for (const t of list) t.practice.sort((a, b) => derive.has(a) - derive.has(b));
    // exercise sheets under their topic: a question goes to the topic of its card
    for (const sh of sheetsByCourse[c.id]?.sheets || []) for (const q of sh.questions || []) {
      const id = q.enc?.id || q.ref, t = list.find((x) => x.key === topicOf.get(id)); if (!t) continue;
      let g = t.sheets.find((x) => x.n === sh.n); if (!g) { g = { n: sh.n, title: sh.title, q: [] }; t.sheets.push(g); } g.q.push({ q: q.q, id });
    }
    // script readings in script order (their ids count up through the script: qm-read-03a, ss-read-12, astro-read-04b)
    for (const t of list) { t.sheets.sort((a, b) => a.n - b.n); t.reading.sort(); byKey.set(t.key, t); }
    courses[c.id] = list;
  }
  return { courses, byKey, topicOf, via, unassigned };
}

// Exam relevance of single cards, where the topic's exam frequency overclaims it: 'low' = a card that is mostly maths and
// carries little exam weight (it still counts, but it comes after the other cards of its topic in every suggestion and run,
// and weighs less in mastery), 'high' = a card that the old exams ask almost word for word. Anything not listed is 'normal'.
export const RELEVANCE = {
  'qm-sheet-s7q3': 'low', // Degeneracies: generating functions / counting of oscillator states, a maths exercise
  // 'out' = not in this year's exam (the lecturer, last QM lecture, 2026-12-16: quantum teleportation was only touched, not covered).
  // These cards stay in the game and can be opened, but runs, suggestions, mastery and tower clears leave them out.
  'qm-ent-L5': 'out', 'qm-ent-D5': 'out', 'qm-ent-c3': 'out', 'qm-read-10b': 'out', 'qm-gap-L4': 'out',
};
// Topics the lecturer confirmed as exam material for this year (last QM lecture, 2026-12-16): the whole perturbation theory chapter
// (first order, degenerate, time-dependent up to Fermi's golden rule) and the EPR paradox with Bell's inequality. Their exam
// weight is at least SCOPE_MIN_FREQ, even where the old exams asked them rarely.
export const SCOPE = {
  'qm/pt-nondegenerate': 'confirmed', 'qm/pt-degenerate': 'confirmed', 'qm/pt-time-dependent': 'confirmed', 'qm/epr-entanglement': 'confirmed',
};
export const SCOPE_MIN_FREQ = 0.6;
export const APPLY_FIRST = new Set(['qm']); // courses whose exam favours computation over derivation
export const SCOPE_NOTE = 'Lecturer, last lecture (16 Dec 2026): exam relevant this year';
export const OUT_TAG = 'not in this year\u2019s exam';
export const RELEVANCE_WEIGHT = { out: 0, low: 0.3, normal: 1, high: 1.5 };
export const LOW_RELEVANCE_TAG = 'mostly maths, low exam weight';
export const relevanceOf = (id) => RELEVANCE[id] || 'normal';
export const relWeight = (id) => RELEVANCE_WEIGHT[relevanceOf(id)] ?? 1;
export const isLowRelevance = (id) => relevanceOf(id) === 'low';
export const isOutOfScope = (id) => relevanceOf(id) === 'out';
// the same ids with the low-relevance cards moved to the end (stable otherwise)
export const lowLast = (ids) => { const lo = ids.filter(isLowRelevance); return lo.length ? [...ids.filter((id) => !isLowRelevance(id)), ...lo] : ids; };

// Mastery of one topic. st: { isPassed(id), isSeen(id) (tried at least once), isDue(id) (a review is due) }.
// done = passed cards that count; seen = passed or tried; due = reviews due; mastery = passed share of the counted cards,
// each weighted by its exam relevance (RELEVANCE: a low card weighs 0.3), 0..1.
export function topicStatus(t, st) {
  const n = t.counted.length; let done = 0, seen = 0, due = 0, w = 0, wd = 0;
  for (const id of t.counted) { const p = st.isPassed(id), k = relWeight(id); w += k; if (p) { done++; wd += k; } if (p || st.isSeen?.(id)) seen++; }
  for (const id of t.ids) if (st.isDue?.(id) && !isOutOfScope(id)) due++;
  return { n, done, seen, due, mastery: w ? wd / w : 0, empty: n === 0 };
}
// Exam weight of a topic for the course totals and the suggestion: a topic no old exam asked still counts a little.
export const weightOf = (t) => 0.15 + (t.scope === 'confirmed' ? Math.max(SCOPE_MIN_FREQ, t.freq || 0) : (t.freq || 0));
// Course total weighted by exam frequency: sum(weight x mastery) / sum(weight), over topics with cards; also plain counts.
export function courseMastery(list, st) {
  let w = 0, wm = 0, n = 0, done = 0, seen = 0, due = 0;
  for (const t of list) { const s = topicStatus(t, st); due += s.due; if (s.empty) continue; const k = weightOf(t); w += k; wm += k * s.mastery; n += s.n; done += s.done; seen += s.seen; }
  return { weighted: w ? wm / w : 0, pct: w ? Math.round(100 * wm / w) : 0, n, done, seen, due };
}
// Priority of a topic for "what next": low mastery x high exam frequency, plus due reviews (each due card adds, up to three).
export function topicPriority(t, s) { return (1 - s.mastery) * weightOf(t) + 0.12 * Math.min(3, s.due); }
// The topics in the order they should be worked on (highest priority first), over the given courses. Topics without cards and
// finished topics without due reviews are left out. Ties keep script order.
export function rankTopics(courses, st, only = null) {
  const out = [];
  for (const [cid, list] of Object.entries(courses)) { if (only && !only.includes(cid)) continue;
    for (const t of list) { const s = topicStatus(t, st); if (s.empty || (s.done === s.n && !s.due)) continue; const onlyLow = !s.due && t.counted.every((id) => st.isPassed(id) || isLowRelevance(id)); out.push({ t, s, prio: topicPriority(t, s) * (onlyLow ? RELEVANCE_WEIGHT.low : 1) }); } }
  return out.sort((a, b) => b.prio - a.prio || a.t.n - b.t.n);
}
// The next card inside a topic: a due review first, then the script reading, theory, sheet questions, other practice, old exams.
export function nextInTopic(t, st, skip = () => false) {
  const due = t.ids.find((id) => st.isDue?.(id) && !skip(id) && !isOutOfScope(id)); if (due) return { id: due, kind: 'review' };
  let low = null; // a low-relevance card only when nothing else of the topic is open
  for (const b of ['reading', 'theory', 'sheet', 'practice', 'exam']) for (const id of t[b]) { if (st.isPassed(id) || skip(id)) continue; if (!isLowRelevance(id)) return { id, kind: b }; low ||= { id, kind: b, low: true }; }
  return low;
}
// "What should I do next?": the best topic and its next card, with a reason in words.
export function suggestNext(courses, st, { only = null, skip = () => false } = {}) {
  for (const r of rankTopics(courses, st, only)) { const nx = nextInTopic(r.t, st, skip); if (!nx) continue;
    const why = r.s.due && nx.kind === 'review' ? `${r.s.due} review${r.s.due === 1 ? '' : 's'} due` : `${Math.round(100 * r.s.mastery)}% mastered, in ${r.t.count} of ${r.t.of} old exams`;
    return { topic: r.t, status: r.s, ...nx, why, prio: r.prio }; }
  return null;
}
