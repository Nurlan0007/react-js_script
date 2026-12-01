// ---------------------------------------------------------------------------
// Sound Garden — static data: grid size, plant species, weather systems.
// ---------------------------------------------------------------------------

export const STEPS = 16; // columns = time (16th notes, one bar)
export const ROWS = 8; // rows = pitch (row 0 = lowest)

export const cellKey = (step, row) => `${step}-${row}`;
export const parseKey = (key) => key.split('-').map(Number);

/** Velocity for each growth stage: seed, sprout, bud, bloom. */
export const STAGE_VELOCITY = [0.35, 0.6, 0.8, 1];
export const STAGE_NAMES = ['seed', 'sprout', 'bud', 'bloom'];

export const SPECIES = {
  bluebell: {
    id: 'bluebell',
    code: 'B',
    name: 'Bluebell',
    instrument: 'Glass Bell',
    color: '#7b9bff',
    hotkey: '1',
    blurb: 'Shimmering FM bells that ring out long.',
  },
  sunflower: {
    id: 'sunflower',
    code: 'S',
    name: 'Sunflower',
    instrument: 'Marimba',
    color: '#ffc83d',
    hotkey: '2',
    blurb: 'Warm wooden mallet hits.',
  },
  tulip: {
    id: 'tulip',
    code: 'T',
    name: 'Tulip',
    instrument: 'Pluck',
    color: '#ff5c8a',
    hotkey: '3',
    blurb: 'Snappy plucked strings.',
  },
  mushroom: {
    id: 'mushroom',
    code: 'M',
    name: 'Mushroom',
    instrument: 'Deep Bass',
    color: '#b27bff',
    hotkey: '4',
    blurb: 'Grows underground, plays two octaves down.',
  },
  dandelion: {
    id: 'dandelion',
    code: 'D',
    name: 'Dandelion',
    instrument: 'Shaker',
    color: '#f3eedb',
    hotkey: '5',
    blurb: 'Airy percussion. Higher rows sound brighter.',
  },
  lotus: {
    id: 'lotus',
    code: 'L',
    name: 'Water Lily',
    instrument: 'Dream Pad',
    color: '#4fe3cc',
    hotkey: '6',
    blurb: 'Soft, slow swells of chords.',
  },
};

export const SPECIES_LIST = Object.values(SPECIES);
export const SPECIES_BY_CODE = Object.fromEntries(SPECIES_LIST.map((s) => [s.code, s.id]));

export const WEATHER = {
  sunny: {
    id: 'sunny',
    label: 'Sunny',
    icon: '☀️',
    root: 60, // C4
    scale: [0, 2, 4, 7, 9],
    scaleName: 'C major pentatonic',
    mood: 'bright & bouncy',
    tempoMul: 1,
    swing: 0,
    reverb: 0.16,
    delay: 0.1,
    rain: 0,
    growth: 0.55,
  },
  rain: {
    id: 'rain',
    label: 'Rain',
    icon: '🌧️',
    root: 57, // A3
    scale: [0, 3, 5, 7, 10],
    scaleName: 'A minor pentatonic',
    mood: 'lo-fi & lush — plants grow faster',
    tempoMul: 0.88,
    swing: 0.12,
    reverb: 0.34,
    delay: 0.24,
    rain: 0.05,
    growth: 0.95,
  },
  night: {
    id: 'night',
    label: 'Night',
    icon: '🌙',
    root: 62, // D4
    scale: [0, 1, 5, 7, 8],
    scaleName: 'D in-scale',
    mood: 'dreamy & slow — fireflies are out',
    tempoMul: 0.78,
    swing: 0.2,
    reverb: 0.5,
    delay: 0.34,
    rain: 0,
    growth: 0.25,
  },
  storm: {
    id: 'storm',
    label: 'Storm',
    icon: '⛈️',
    root: 52, // E3
    scale: [0, 1, 4, 5, 7, 8, 10],
    scaleName: 'E phrygian dominant',
    mood: 'dramatic & fast — mind the thunder',
    tempoMul: 1.14,
    swing: 0,
    reverb: 0.3,
    delay: 0.14,
    rain: 0.11,
    growth: 0.7,
  },
};

export const WEATHER_LIST = Object.values(WEATHER);

const NOTE_NAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];

/** MIDI note that a given row plays under the given weather. */
export function rowToMidi(row, weatherId) {
  const w = WEATHER[weatherId];
  const len = w.scale.length;
  return w.root + 12 * Math.floor(row / len) + w.scale[row % len];
}

/** MIDI note actually played by a species (bass plays low). */
export function speciesMidi(species, row, weatherId) {
  let midi = rowToMidi(row, weatherId);
  if (species === 'mushroom') {
    midi -= 24;
    while (midi < 33) midi += 12;
  }
  if (species === 'lotus') midi -= 12;
  return midi;
}

export const midiToFreq = (m) => 440 * 2 ** ((m - 69) / 12);
export const midiToName = (m) => `${NOTE_NAMES[m % 12]}${Math.floor(m / 12) - 1}`;
