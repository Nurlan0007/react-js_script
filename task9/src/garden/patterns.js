// Presets, a generative "Surprise me" composer, and compact share encoding.
import { ROWS, STEPS, SPECIES, SPECIES_BY_CODE, WEATHER, cellKey } from './constants.js';

let uid = 0;
export const newId = () => `p${Date.now().toString(36)}${(uid++).toString(36)}`;

/**
 * Build a plants map from 8 strings of 16 chars. The FIRST string is the TOP
 * (highest) row. Letters are species codes (B S T M D L), "." is empty soil.
 */
export function fromRows(lines, stage = 3) {
  const plants = {};
  lines.forEach((line, i) => {
    const row = ROWS - 1 - i;
    [...line].forEach((ch, step) => {
      const species = SPECIES_BY_CODE[ch];
      if (species && step < STEPS) plants[cellKey(step, row)] = { id: newId(), species, stage };
    });
  });
  return plants;
}

export const PRESETS = [
  {
    id: 'morning-dew',
    name: 'Morning Dew',
    weather: 'sunny',
    bpm: 100,
    blurb: 'A bright little marimba tune with bells on top.',
    rows: [
      '....B.......B...',
      'B.........B.....',
      '......S.......S.',
      '..S.......S.....',
      'S.......S...S...',
      '........L.......',
      '..D...D...D...DD',
      'M.....M.M...M...',
    ],
  },
  {
    id: 'rainy-lofi',
    name: 'Rainy Lo-fi',
    weather: 'rain',
    bpm: 84,
    blurb: 'Swung plucks, soft pads and rain on the window.',
    rows: [
      '..........T.....',
      '......T.......T.',
      '..T.........T...',
      'T.......T.......',
      'L...............',
      '........L.......',
      '..D.D..D..D.D..D',
      'M......M..M.....',
    ],
  },
  {
    id: 'firefly-lullaby',
    name: 'Firefly Lullaby',
    weather: 'night',
    bpm: 90,
    blurb: 'Slow bells drifting under the stars.',
    rows: [
      '......B.........',
      'B...............',
      '..........B.....',
      '....B.......B...',
      '..B.............',
      'L.......L.......',
      '....D.......D...',
      'M.......M.......',
    ],
  },
  {
    id: 'thunder-march',
    name: 'Thunder March',
    weather: 'storm',
    bpm: 112,
    blurb: 'Driving bass and plucks. Thunder included.',
    rows: [
      '.............T..',
      '..........T.....',
      '......T.....T...',
      '...T....T.......',
      'T.....T.........',
      '........S.......',
      'D.DDD.DDD.DDD.DD',
      'M.MM..M.M.MM..M.',
    ],
  },
];

// ---------------------------------------------------------------- generative
const rand = (n) => Math.floor(Math.random() * n);
const pick = (arr) => arr[rand(arr.length)];

/** Euclidean rhythm: spread `hits` evenly over `steps`. */
function euclid(hits, steps, rotate = 0) {
  return Array.from({ length: steps }, (_, i) => ((i + rotate) * hits) % steps < hits);
}

/** Compose a fresh, musical random garden. */
export function surpriseGarden() {
  const weather = pick(Object.keys(WEATHER));
  const plants = {};
  const put = (step, row, species) => {
    plants[cellKey(step, row)] = { id: newId(), species, stage: 2 + rand(2) };
  };

  // Bass line on strong beats.
  const bassHits = euclid(pick([3, 4, 5]), STEPS, rand(3));
  let bassRow = rand(3);
  bassHits.forEach((hit, step) => {
    if (!hit) return;
    put(step, bassRow, 'mushroom');
    bassRow = Math.max(0, Math.min(4, bassRow + pick([-2, 0, 0, 1, 2])));
  });

  // Percussion groove.
  euclid(pick([5, 6, 7, 9]), STEPS, rand(4)).forEach((hit, step) => hit && put(step, 1, 'dandelion'));

  // Melody: random walk across the upper rows.
  const lead = pick(['bluebell', 'sunflower', 'tulip']);
  const counter = pick(['bluebell', 'sunflower', 'tulip'].filter((s) => s !== lead));
  let row = 3 + rand(4);
  for (let step = 0; step < STEPS; step++) {
    const density = step % 4 === 0 ? 0.8 : step % 2 === 0 ? 0.5 : 0.25;
    if (Math.random() < density) {
      put(step, row, Math.random() < 0.75 ? lead : counter);
      row = Math.max(2, Math.min(ROWS - 1, row + pick([-2, -1, -1, 1, 1, 2])));
    }
  }

  // A pad or two to glue it together.
  if (Math.random() < 0.8) put(0, 2 + rand(2), 'lotus');
  if (Math.random() < 0.5) put(8, 2 + rand(2), 'lotus');

  return { plants, weather, bpm: 84 + rand(6) * 6 };
}

// -------------------------------------------------------------- share codes
/** 128 chars (one per cell), species code or "." — then run-length encoded. */
export function encodeGarden({ plants, weather, bpm }) {
  let flat = '';
  for (let row = 0; row < ROWS; row++)
    for (let step = 0; step < STEPS; step++) flat += SPECIES[plants[cellKey(step, row)]?.species]?.code ?? '.';
  const rle = flat.replace(/(.)\1{2,}/g, (m, c) => `${m.length}${c}`);
  return `v1.${weather}.${bpm}.${rle}`;
}

export function decodeGarden(code) {
  try {
    const [v, weather, bpmStr, rle] = code.split('.');
    if (v !== 'v1' || !WEATHER[weather] || rle === undefined) return null;
    // Note: "." is both the separator and the empty cell — rejoin the rest.
    const body = code.split('.').slice(3).join('.');
    const flat = body.replace(/(\d+)(.)/g, (_, n, c) => c.repeat(Number(n)));
    if (flat.length !== ROWS * STEPS) return null;
    const plants = {};
    [...flat].forEach((ch, i) => {
      const species = SPECIES_BY_CODE[ch];
      if (species) plants[cellKey(i % STEPS, Math.floor(i / STEPS))] = { id: newId(), species, stage: 3 };
    });
    const bpm = Math.min(160, Math.max(50, Number(bpmStr) || 96));
    return { plants, weather, bpm };
  } catch {
    return null;
  }
}

// ------------------------------------------------------------------- riffs
// Ready-made loops for each band member. Drop one on a performer to swap
// that instrument's part, the way you'd layer loops in a music-mixing game.
// Cells are [step, row]; cells already taken by another instrument are skipped.
export const RIFFS = {
  mushroom: [
    { name: 'Stomp', icon: '🥾', cells: [[0, 0], [4, 0], [8, 0], [12, 0]] },
    { name: 'Walk', icon: '🚶', cells: [[0, 0], [3, 2], [6, 1], [8, 0], [11, 2], [14, 1]] },
    { name: 'Bounce', icon: '🏀', cells: [[0, 0], [2, 0], [6, 2], [8, 0], [10, 0], [14, 3]] },
  ],
  dandelion: [
    { name: 'Tick', icon: '⏱️', cells: [[2, 1], [6, 1], [10, 1], [14, 1]] },
    { name: 'Shuffle', icon: '👟', cells: [[0, 1], [3, 3], [4, 1], [6, 1], [7, 3], [10, 1], [11, 3], [12, 1], [14, 1], [15, 3]] },
    { name: 'Rush', icon: '💨', cells: Array.from({ length: 16 }, (_, s) => [s, s % 4 === 2 ? 3 : 1]) },
  ],
  lotus: [
    { name: 'Glow', icon: '🌅', cells: [[0, 2], [8, 3]] },
    { name: 'Waves', icon: '🌊', cells: [[0, 2], [4, 4], [8, 3], [12, 4]] },
    { name: 'Choir', icon: '🎤', cells: [[0, 2], [0, 4], [8, 3], [8, 5]] },
  ],
  sunflower: [
    { name: 'Hop', icon: '🐇', cells: [[0, 3], [2, 4], [4, 5], [6, 4], [8, 3], [10, 4], [12, 6], [14, 5]] },
    { name: 'Skip', icon: '🪁', cells: [[0, 4], [3, 5], [6, 6], [8, 4], [11, 3], [14, 2]] },
    { name: 'Sparkle', icon: '✨', cells: [[1, 5], [3, 6], [5, 7], [9, 5], [11, 6], [13, 7]] },
  ],
  tulip: [
    { name: 'Strum', icon: '🎸', cells: [[0, 4], [1, 5], [2, 6], [8, 3], [9, 4], [10, 5]] },
    { name: 'Groove', icon: '🕺', cells: [[0, 3], [2, 3], [3, 5], [6, 4], [8, 3], [10, 6], [11, 5], [14, 4]] },
    { name: 'Offbeat', icon: '🔁', cells: [[2, 4], [6, 5], [10, 4], [14, 6]] },
  ],
  bluebell: [
    { name: 'Chime', icon: '🔔', cells: [[0, 7], [6, 6], [12, 5]] },
    { name: 'Twinkle', icon: '⭐', cells: [[0, 5], [2, 7], [4, 6], [8, 5], [10, 7], [12, 6], [14, 7]] },
    { name: 'Lullaby', icon: '🌙', cells: [[0, 6], [4, 5], [7, 7], [10, 6], [13, 4]] },
  ],
};

/** Replace one species' part with a riff (other instruments are left alone). */
export function applyRiff(plants, species, riff) {
  const next = {};
  for (const [k, p] of Object.entries(plants)) if (p.species !== species) next[k] = p;
  if (riff) {
    for (const [step, row] of riff.cells) {
      const k = cellKey(step, row);
      if (!next[k]) next[k] = { id: newId(), species, stage: 2 };
    }
  }
  return next;
}
