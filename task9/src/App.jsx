import { useCallback, useEffect, useRef, useState } from 'react';
import { engine } from './audio/engine.js';
import {
  ROWS,
  STEPS,
  SPECIES,
  STAGE_VELOCITY,
  WEATHER,
  WEATHER_LIST,
  cellKey,
  parseKey,
  speciesMidi,
} from './garden/constants.js';
import { PRESETS, RIFFS, applyRiff, decodeGarden, encodeGarden, fromRows, newId, surpriseGarden } from './garden/patterns.js';
import BandStage from './components/BandStage.jsx';
import Garden from './components/Garden.jsx';
import SeedTray from './components/SeedTray.jsx';
import Sky from './components/Sky.jsx';
import GrassVisualizer from './components/GrassVisualizer.jsx';
import Modal from './components/Modal.jsx';
import HelpContent from './components/HelpContent.jsx';
import GardensModal from './components/GardensModal.jsx';
import { useMediaQuery } from './hooks/useMediaQuery.js';
import { useToasts } from './hooks/useToasts.js';

const LS_CURRENT = 'sound-garden:current';
const LS_VAULT = 'sound-garden:vault';
const MAX_DENSITY = 0.42; // bees stop planting when the bed is this full
const MAX_BEES = 2;

function loadInitial() {
  const hash = new URLSearchParams(window.location.hash.slice(1)).get('g');
  if (hash) {
    const g = decodeGarden(hash);
    if (g) return { ...g, shared: true };
  }
  try {
    const saved = localStorage.getItem(LS_CURRENT);
    const g = saved && decodeGarden(saved);
    if (g) return g;
  } catch {
    /* storage unavailable */
  }
  const p = PRESETS[0];
  return { plants: fromRows(p.rows), weather: p.weather, bpm: p.bpm };
}

function readVault() {
  try {
    return JSON.parse(localStorage.getItem(LS_VAULT)) || [];
  } catch {
    return [];
  }
}

const fmtTime = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

export default function App() {
  const [initial] = useState(loadInitial);
  const [started, setStarted] = useState(false);
  const [plants, setPlants] = useState(initial.plants);
  const [weather, setWeather] = useState(initial.weather);
  const [bpm, setBpm] = useState(initial.bpm);
  const [volume, setVolume] = useState(0.8);
  const [playing, setPlaying] = useState(false);
  const [tool, setTool] = useState('bluebell');
  const [beesOn, setBeesOn] = useState(true);
  const [autoWeather, setAutoWeather] = useState(false);
  const [step, setStep] = useState(-1);
  const [bars, setBars] = useState(0);
  const [bees, setBees] = useState([]);
  const [flash, setFlash] = useState(0);
  const [splashes, setSplashes] = useState({});
  const [modal, setModal] = useState(null); // 'help' | 'gardens' | null
  const [vault, setVault] = useState(readVault);
  const [recordSecs, setRecordSecs] = useState(null); // null = not recording
  const [muted, setMuted] = useState({}); // { species: true }
  const [solo, setSolo] = useState(null); // species or null
  const [activeRiffs, setActiveRiffs] = useState({}); // { species: riffIndex }
  const vertical = useMediaQuery('(max-width: 720px)');
  const { toasts, toast } = useToasts();

  // Refs mirror state so the audio scheduler and animation loop always see the latest values.
  const plantsRef = useRef(plants);
  const weatherRef = useRef(weather);
  const bpmRef = useRef(bpm);
  const beesOnRef = useRef(beesOn);
  const autoWeatherRef = useRef(autoWeather);
  const verticalRef = useRef(vertical);
  plantsRef.current = plants;
  weatherRef.current = weather;
  bpmRef.current = bpm;
  beesOnRef.current = beesOn;
  autoWeatherRef.current = autoWeather;
  verticalRef.current = vertical;
  const mutedRef = useRef(muted);
  const soloRef = useRef(solo);
  mutedRef.current = muted;
  soloRef.current = solo;
  /** Is this instrument currently audible (not muted, and not hidden by a solo)? */
  const audible = (sp) => !mutedRef.current[sp] && (!soloRef.current || soloRef.current === sp);

  const fxRef = useRef(null);
  const historyRef = useRef([]);
  const strokeRef = useRef(null);
  const reservedRef = useRef(new Set());
  const activeBeesRef = useRef(0);
  const barsRef = useRef(0);
  const skipBarRef = useRef(true);
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const reducedRef = useRef(reducedMotion);
  reducedRef.current = reducedMotion;

  // ------------------------------------------------------------ geometry
  const cellCenter = (step, row) =>
    verticalRef.current
      ? { x: ((row + 0.5) / ROWS) * 100, y: ((step + 0.5) / STEPS) * 100 }
      : { x: ((step + 0.5) / STEPS) * 100, y: ((ROWS - 1 - row + 0.5) / ROWS) * 100 };

  const spawnFx = (className, step, row, { color, text, size } = {}) => {
    const layer = fxRef.current;
    if (!layer) return;
    const { x, y } = cellCenter(step, row);
    const el = document.createElement('div');
    el.className = `fx ${className}`;
    el.style.left = `${x}%`;
    el.style.top = `${y}%`;
    if (color) el.style.setProperty('--c', color);
    if (size) el.style.setProperty('--s', size);
    if (text) el.textContent = text;
    el.addEventListener('animationend', () => el.remove(), { once: true });
    layer.appendChild(el);
    // Safety net in case animationend never fires (e.g. tab hidden).
    setTimeout(() => el.remove(), 2500);
  };

  // ------------------------------------------------------- audio wiring
  useEffect(() => {
    engine.getTiming = () => {
      const w = WEATHER[weatherRef.current];
      return { bpm: bpmRef.current * w.tempoMul, swing: w.swing };
    };
    engine.onStep = (s, time) => {
      const w = weatherRef.current;
      for (let row = 0; row < ROWS; row++) {
        const p = plantsRef.current[cellKey(s, row)];
        if (p && audible(p.species)) engine.playNote(p.species, speciesMidi(p.species, row, w), time, STAGE_VELOCITY[p.stage], row);
      }
      if (s === 0 && w === 'storm' && Math.random() < 0.3) {
        const tt = time + Math.random() * 1.2;
        engine.thunder(tt);
        engine.pushVisual({ type: 'flash', time: tt });
      }
    };
  }, []);

  useEffect(() => {
    engine.setWeather(WEATHER[weather], bpm * WEATHER[weather].tempoMul);
  }, [weather, bpm, started]);

  useEffect(() => {
    engine.setVolume(volume);
  }, [volume, started]);

  // Persist the current garden so a refresh never loses your work.
  useEffect(() => {
    try {
      localStorage.setItem(LS_CURRENT, encodeGarden({ plants, weather, bpm }));
    } catch {
      /* ignore */
    }
  }, [plants, weather, bpm]);

  useEffect(() => {
    try {
      localStorage.setItem(LS_VAULT, JSON.stringify(vault));
    } catch {
      /* ignore */
    }
  }, [vault]);

  useEffect(() => {
    if (initial.shared) {
      history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  }, [initial.shared]);

  // ------------------------------------------------------------- history
  const pushHistory = (snapshot = plantsRef.current) => {
    historyRef.current.push(snapshot);
    if (historyRef.current.length > 60) historyRef.current.shift();
  };

  const undo = () => {
    const prev = historyRef.current.pop();
    if (!prev) return toast('Nothing to undo');
    setPlants(prev);
    toast('↶ Undone');
  };

  // ------------------------------------------------------------- weather
  const changeWeather = (id, announce = true) => {
    if (!WEATHER[id]) return;
    setWeather(id);
    if (announce) {
      const w = WEATHER[id];
      toast(`${w.icon} ${w.label}: ${w.scaleName}, ${w.mood}`);
    }
  };

  // ---------------------------------------------------------------- bees
  const launchBee = () => {
    if (activeBeesRef.current >= MAX_BEES) return;
    const current = plantsRef.current;
    if (Object.keys(current).length >= STEPS * ROWS * MAX_DENSITY) return;
    const blooms = Object.entries(current).filter(([, p]) => p.stage === 3);
    if (!blooms.length) return;

    // Shuffle the blooms, then find the first one with an empty neighbour.
    for (let i = blooms.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [blooms[i], blooms[j]] = [blooms[j], blooms[i]];
    }
    let src = null;
    let target = null;
    for (const [key, plant] of blooms) {
      const [s, r] = parseKey(key);
      const options = [];
      for (let ds = -2; ds <= 2; ds++)
        for (let dr = -1; dr <= 1; dr++) {
          const ns = s + ds;
          const nr = r + dr;
          if ((ds || dr) && ns >= 0 && ns < STEPS && nr >= 0 && nr < ROWS) {
            const k = cellKey(ns, nr);
            if (!current[k] && !reservedRef.current.has(k)) options.push([ns, nr]);
          }
        }
      if (options.length) {
        src = { step: s, row: r, species: plant.species };
        target = options[Math.floor(Math.random() * options.length)];
        break;
      }
    }
    if (!src) return;

    const id = newId();
    const tKey = cellKey(...target);
    const from = cellCenter(src.step, src.row);
    const to = cellCenter(...target);
    reservedRef.current.add(tKey);
    activeBeesRef.current += 1;
    engine.sfx('buzz');

    setBees((bs) => [...bs, { id, x: from.x, y: from.y - 3, duration: 0, flip: to.x < from.x }]);
    setTimeout(() => {
      setBees((bs) => bs.map((b) => (b.id === id ? { ...b, x: to.x, y: to.y - 4, duration: 1500 } : b)));
    }, 80);
    setTimeout(() => {
      reservedRef.current.delete(tKey);
      setPlants((prev) => (prev[tKey] ? prev : { ...prev, [tKey]: { id: newId(), species: src.species, stage: 0 } }));
      spawnFx('fx-sparkle', target[0], target[1], { color: SPECIES[src.species].color });
      const exitX = to.x < 50 ? -10 : 110;
      setBees((bs) =>
        bs.map((b) => (b.id === id ? { ...b, x: exitX, y: Math.max(-10, to.y - 30), duration: 1700, flip: exitX < to.x } : b)),
      );
    }, 1650);
    setTimeout(() => {
      activeBeesRef.current -= 1;
      setBees((bs) => bs.filter((b) => b.id !== id));
    }, 3450);
  };

  // ------------------------------------------------- per-step visuals
  /** Open a plant's mouth for a moment (it "sings" the note). */
  const sing = (el) => {
    el.classList.add('sing');
    clearTimeout(el.singTimer);
    el.singTimer = setTimeout(() => el.classList.remove('sing'), 200);
  };

  const pulseColumn = (s) => {
    const played = new Set();
    for (let row = 0; row < ROWS; row++) {
      const key = cellKey(s, row);
      const p = plantsRef.current[key];
      if (!p || !audible(p.species)) continue;
      played.add(p.species);
      const el = document.querySelector(`[data-key="${key}"] .plant-wrap`);
      if (el) {
        if (p.stage === 3) sing(el);
        const lift = reducedRef.current ? 1.04 : 1.06 + p.stage * 0.05;
        el.animate(
          [
            { transform: 'scale(1) translateY(0)' },
            { transform: `scale(${lift}) translateY(-5%)` },
            { transform: 'scale(1) translateY(0)' },
          ],
          { duration: 300, easing: 'cubic-bezier(.3,1.6,.5,1)' },
        );
      }
      spawnFx('fx-ring', s, row, { color: SPECIES[p.species].color, size: 0.6 + p.stage * 0.2 });
      if (p.stage === 3 && Math.random() < 0.3) {
        spawnFx('fx-note', s, row, { color: SPECIES[p.species].color, text: Math.random() < 0.5 ? '♪' : '♫' });
      }
    }
    // The band performers dance whenever their instrument plays.
    for (const sp of played) {
      const body = document.querySelector(`[data-performer="${sp}"]`);
      const plantEl = body?.querySelector('.performer-plant');
      if (!plantEl) continue;
      sing(body);
      plantEl.animate(
        reducedRef.current
          ? [{ transform: 'scale(1)' }, { transform: 'scale(1.04)' }, { transform: 'scale(1)' }]
          : [
              { transform: 'scale(1, 1)' },
              { transform: 'scale(1.12, 0.88)' },
              { transform: 'scale(0.94, 1.1) translateY(-7%)' },
              { transform: 'scale(1, 1)' },
            ],
        { duration: 320, easing: 'ease-out' },
      );
    }
  };

  const onBar = () => {
    barsRef.current += 1;
    setBars(barsRef.current);
    if (skipBarRef.current) {
      skipBarRef.current = false;
      return;
    }
    const w = WEATHER[weatherRef.current];
    const rolls = {};
    for (const [k, p] of Object.entries(plantsRef.current)) if (p.stage < 3 && Math.random() < w.growth) rolls[k] = true;
    if (Object.keys(rolls).length) {
      setPlants((prev) => {
        const next = { ...prev };
        for (const k of Object.keys(rolls)) if (next[k] && next[k].stage < 3) next[k] = { ...next[k], stage: next[k].stage + 1 };
        return next;
      });
    }
    if (beesOnRef.current && Math.random() < 0.65) launchBee();
    if (autoWeatherRef.current && barsRef.current % 8 === 0) {
      const others = WEATHER_LIST.filter((x) => x.id !== weatherRef.current);
      changeWeather(others[Math.floor(Math.random() * others.length)].id);
    }
  };

  // The animation loop reads events the scheduler queued and fires them on time.
  const loopFns = useRef({});
  loopFns.current = { pulseColumn, onBar };
  useEffect(() => {
    if (!playing) return undefined;
    let raf = 0;
    const loop = () => {
      for (const ev of engine.drainVisualEvents()) {
        if (ev.type === 'step') {
          setStep(ev.step);
          loopFns.current.pulseColumn(ev.step);
          if (ev.step === 0) loopFns.current.onBar();
        } else if (ev.type === 'flash') {
          setFlash((f) => f + 1);
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  // ------------------------------------------------------------ transport
  const togglePlay = async () => {
    await engine.init();
    if (engine.playing) {
      engine.stop();
      setPlaying(false);
      setStep(-1);
    } else {
      skipBarRef.current = true;
      engine.start();
      setPlaying(true);
    }
  };

  const enterGarden = async (autoplay) => {
    await engine.init();
    engine.setVolume(volume);
    engine.setWeather(WEATHER[weather], bpm * WEATHER[weather].tempoMul);
    setStarted(true);
    if (initial.shared) toast('🔗 Loaded a garden someone shared with you');
    if (autoplay && !engine.playing) {
      skipBarRef.current = true;
      engine.start();
      setPlaying(true);
    }
  };

  // ------------------------------------------------------------ tools
  const onCellAction = useCallback((s, row, phase) => {
    const k = cellKey(s, row);
    const cur = plantsRef.current[k];
    const t = toolRef.current;
    if (phase === 'start') {
      let mode;
      if (t === 'shovel') mode = 'remove';
      else if (t === 'water') mode = 'water';
      else mode = cur && cur.species === t ? 'remove' : 'plant';
      strokeRef.current = { mode, pushed: false };
    }
    const stroke = strokeRef.current;
    if (!stroke) return;
    const record = () => {
      if (!stroke.pushed) {
        pushHistory();
        stroke.pushed = true;
      }
    };

    if (stroke.mode === 'plant') {
      if (cur?.species === t) return;
      record();
      setActiveRiffs((r) => (r[t] === undefined && (!cur || r[cur.species] === undefined) ? r : { ...r, [t]: undefined, ...(cur ? { [cur.species]: undefined } : {}) }));
      setPlants((prev) => ({ ...prev, [k]: { id: newId(), species: t, stage: 1 } }));
      engine.playNote(t, speciesMidi(t, row, weatherRef.current), 0, 0.75, row);
      spawnFx('fx-dust', s, row, { color: SPECIES[t].color });
    } else if (stroke.mode === 'remove') {
      if (!cur) return;
      record();
      setActiveRiffs((r) => (r[cur.species] === undefined ? r : { ...r, [cur.species]: undefined }));
      setPlants((prev) => {
        const next = { ...prev };
        delete next[k];
        return next;
      });
      engine.sfx('dig');
      spawnFx('fx-dust', s, row, { color: '#8a5a33' });
    } else if (stroke.mode === 'water') {
      engine.sfx('water');
      setSplashes((sp) => ({ ...sp, [k]: (sp[k] || 0) + 1 }));
      if (cur && cur.stage < 3) {
        record();
        setPlants((prev) => (prev[k] && prev[k].stage < 3 ? { ...prev, [k]: { ...prev[k], stage: prev[k].stage + 1 } } : prev));
        spawnFx('fx-sparkle', s, row, { color: SPECIES[cur.species].color });
      }
    }
  }, []);
  const toolRef = useRef(tool);
  toolRef.current = tool;

  // ------------------------------------------------------------ actions
  const loadGarden = (g, label) => {
    pushHistory();
    setActiveRiffs({});
    setPlants(g.plants);
    setBpm(g.bpm);
    changeWeather(g.weather, false);
    setModal(null);
    toast(`🌼 Planted “${label}”`);
  };

  const surprise = () => {
    pushHistory();
    setActiveRiffs({});
    const g = surpriseGarden();
    setPlants(g.plants);
    setBpm(g.bpm);
    changeWeather(g.weather, false);
    toast(`🎲 A brand-new ${WEATHER[g.weather].label.toLowerCase()} garden. Ctrl+Z brings the old one back`);
  };

  const clear = () => {
    if (!Object.keys(plantsRef.current).length) return toast('The garden is already empty');
    pushHistory();
    setPlants({});
    setActiveRiffs({});
    toast('🧹 Cleared. Ctrl+Z to undo');
  };

  const share = async () => {
    const code = encodeGarden({ plants, weather, bpm });
    const url = `${window.location.origin}${window.location.pathname}#g=${encodeURIComponent(code)}`;
    try {
      await navigator.clipboard.writeText(url);
      toast('🔗 Link copied! Anyone who opens it hears your garden');
    } catch {
      window.prompt('Copy this link to share your garden:', url);
    }
  };

  const saveToVault = (name) => {
    const entry = { id: newId(), name, code: encodeGarden({ plants, weather, bpm }), created: Date.now() };
    setVault((v) => [entry, ...v].slice(0, 30));
    toast(`💾 Saved “${name}”`);
  };

  const deleteFromVault = (id) => setVault((v) => v.filter((x) => x.id !== id));

  // ------------------------------------------------------------ band
  const onRiff = useCallback(async (sp, idx) => {
    const riff = RIFFS[sp][idx];
    const removing = activeRiffsRef.current[sp] === idx;
    pushHistory();
    setPlants((prev) => applyRiff(prev, sp, removing ? null : riff));
    setActiveRiffs((r) => ({ ...r, [sp]: removing ? undefined : idx }));
    setMuted((m) => (m[sp] ? { ...m, [sp]: false } : m));
    if (removing) {
      engine.sfx('dig');
      return;
    }
    engine.sfx('pop');
    // Dropping a loop starts the music, just like a real loop mixer.
    await engine.init();
    if (!engine.playing) {
      skipBarRef.current = true;
      engine.start();
      setPlaying(true);
    }
  }, []);
  const activeRiffsRef = useRef(activeRiffs);
  activeRiffsRef.current = activeRiffs;

  const onToggleMute = useCallback((sp) => {
    setMuted((m) => ({ ...m, [sp]: !m[sp] }));
    engine.sfx('pop');
  }, []);

  const onSolo = useCallback((sp) => setSolo((cur) => (cur === sp ? null : sp)), []);

  // ------------------------------------------------------------ recording
  const recTimer = useRef(null);
  const toggleRecord = async () => {
    await engine.init();
    if (recordSecs !== null) {
      clearInterval(recTimer.current);
      setRecordSecs(null);
      const blob = await engine.stopRecording();
      if (!blob || !blob.size) return toast('Recording was empty');
      const ext = blob.type.includes('mp4') ? 'm4a' : blob.type.includes('ogg') ? 'ogg' : 'webm';
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `sound-garden-${weather}-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.${ext}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      toast('🎧 Recording saved to your downloads');
      return;
    }
    if (!engine.startRecording()) return toast('Sorry, recording is not supported in this browser');
    if (!engine.playing) {
      skipBarRef.current = true;
      engine.start();
      setPlaying(true);
    }
    setRecordSecs(0);
    recTimer.current = setInterval(() => setRecordSecs((x) => (x === null ? x : x + 1)), 1000);
    toast('⏺ Recording… press again to stop and download');
  };
  useEffect(() => () => clearInterval(recTimer.current), []);

  // ------------------------------------------------------------ keyboard
  const keyFns = useRef({});
  keyFns.current = { togglePlay, undo, setTool, setBeesOn, started, modal };
  useEffect(() => {
    const onKey = (e) => {
      const f = keyFns.current;
      if (!f.started || f.modal) return;
      const tag = e.target.tagName;
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(tag)) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        f.undo();
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === ' ') {
        if (tag === 'BUTTON' || e.target.getAttribute?.('role') === 'gridcell') return;
        e.preventDefault();
        f.togglePlay();
        return;
      }
      const k = e.key.toLowerCase();
      const sp = Object.values(SPECIES).find((s) => s.hotkey === k);
      if (sp) f.setTool(sp.id);
      else if (k === '7' || k === 'e') f.setTool('shovel');
      else if (k === '8' || k === 'w') f.setTool('water');
      else if (k === 'b') f.setBeesOn((b) => !b);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // ------------------------------------------------------------ render
  const w = WEATHER[weather];
  const plantList = Object.values(plants);
  const counts = {};
  for (const p of plantList) counts[p.species] = (counts[p.species] || 0) + 1;
  const fullBand =
    playing && !solo && Object.keys(SPECIES).every((sp) => counts[sp] > 0 && !muted[sp]);
  const silenced = Object.keys(SPECIES).filter((sp) => muted[sp] || (solo && solo !== sp));

  // Combo bonus: celebrate the moment the whole band is playing together.
  useEffect(() => {
    if (fullBand) {
      toast('🎉 Full Bloom combo! The whole band is playing');
      engine.sfx('buzz');
    }
  }, [fullBand, toast]);
  const blooms = plantList.filter((p) => p.stage === 3).length;
  const effectiveBpm = Math.round(bpm * w.tempoMul);

  return (
    <div className={`app weather--${weather} ${vertical ? 'is-vertical' : ''} ${silenced.map((sp) => `mute-${sp}`).join(' ')}`}>
      <Sky weather={weather} flash={flash} />

      <header className="topbar">
        <div className="brand">
          <svg className="brand-logo" viewBox="0 0 48 48" aria-hidden="true">
            <path d="M24 44 C24 34 24 26 24 18" stroke="#3d9447" strokeWidth="3.5" strokeLinecap="round" fill="none" />
            <path d="M24 30 Q12 20 6 26 Q14 36 24 30Z" fill="#62c467" />
            <path d="M24 24 Q36 14 42 20 Q34 30 24 24Z" fill="#62c467" />
            <circle cx="24" cy="12" r="8" fill="#ff5c8a" />
            <circle cx="24" cy="12" r="3.2" fill="#ffe27a" />
          </svg>
          <div>
            <h1>Sound Garden</h1>
            <p className="tagline">plant seeds · grow music</p>
          </div>
        </div>
        <div className="stats" aria-label="Garden stats">
          <span className="chip" title="Plants in the garden">🌱 {plantList.length}</span>
          <span className="chip" title="Fully bloomed plants">🌸 {blooms}</span>
          <span className="chip" title="Bars played">🕰 Bar {bars}</span>
          <button className="chip chip--btn" onClick={() => setModal('help')} aria-label="How to play">
            ?
          </button>
        </div>
      </header>

      <main className="stage">
        <section className="panel controls" aria-label="Playback and weather">
          <div className="transport">
            <button
              className={`play-btn ${playing ? 'is-playing' : ''}`}
              onClick={togglePlay}
              aria-label={playing ? 'Pause' : 'Play'}
              title="Play / pause (Space)"
            >
              {playing ? (
                <svg viewBox="0 0 24 24"><rect x="6" y="5" width="4" height="14" rx="1.2" /><rect x="14" y="5" width="4" height="14" rx="1.2" /></svg>
              ) : (
                <svg viewBox="0 0 24 24"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z" /></svg>
              )}
            </button>
            <label className="slider">
              <span>
                Tempo <b>{effectiveBpm}</b> bpm
              </span>
              <input type="range" min="60" max="140" value={bpm} onChange={(e) => setBpm(Number(e.target.value))} />
            </label>
            <label className="slider">
              <span>
                Volume <b>{Math.round(volume * 100)}</b>%
              </span>
              <input type="range" min="0" max="1" step="0.01" value={volume} onChange={(e) => setVolume(Number(e.target.value))} />
            </label>
          </div>

          <div className="weather-box">
            <div className="weather-pills" role="radiogroup" aria-label="Weather">
              {WEATHER_LIST.map((x) => (
                <button
                  key={x.id}
                  role="radio"
                  aria-checked={weather === x.id}
                  className={`pill ${weather === x.id ? 'is-active' : ''}`}
                  onClick={() => weather !== x.id && changeWeather(x.id)}
                  title={`${x.label}: ${x.scaleName}, ${x.mood}`}
                >
                  <span className="pill-ico">{x.icon}</span>
                  <span className="pill-label">{x.label}</span>
                </button>
              ))}
            </div>
            <p className="scale-info">
              {w.scaleName} · <span>{w.mood}</span>
            </p>
          </div>

          <div className="toggles">
            <button className={`toggle ${beesOn ? 'is-on' : ''}`} onClick={() => setBeesOn((b) => !b)} aria-pressed={beesOn} title="Bees pollinate blooms and plant new seeds (B)">
              🐝 Bees
            </button>
            <button
              className={`toggle ${autoWeather ? 'is-on' : ''}`}
              onClick={() => {
                setAutoWeather((a) => !a);
                toast(autoWeather ? 'Weather will stay put' : '🔄 The weather now changes every 8 bars');
              }}
              aria-pressed={autoWeather}
              title="Weather changes by itself every 8 bars"
            >
              🔄 Auto weather
            </button>
            <button className={`toggle toggle--rec ${recordSecs !== null ? 'is-on' : ''}`} onClick={toggleRecord} aria-pressed={recordSecs !== null} title="Record your garden to an audio file">
              <span className="rec-dot" /> {recordSecs !== null ? fmtTime(recordSecs) : 'Record'}
            </button>
          </div>
        </section>

        <BandStage
          counts={counts}
          muted={muted}
          solo={solo}
          activeRiffs={activeRiffs}
          fullBand={fullBand}
          onRiff={onRiff}
          onToggleMute={onToggleMute}
          onSolo={onSolo}
        />

        <section className="garden-wrap" aria-label="Garden">
          <Garden
            plants={plants}
            weather={weather}
            vertical={vertical}
            step={playing ? step : -1}
            bees={bees}
            onCellAction={onCellAction}
            fxRef={fxRef}
            splashes={splashes}
            tool={tool}
          />
          <GrassVisualizer weather={weather} />
        </section>

        <section className="panel tray-panel" aria-label="Seeds">
          <SeedTray tool={tool} setTool={setTool} />
          <div className="actions">
            <button className="btn" onClick={surprise} title="Compose a random garden">🎲 Surprise me</button>
            <button className="btn" onClick={() => setModal('gardens')} title="Presets and saved gardens">📚 Gardens</button>
            <button className="btn" onClick={share} title="Copy a link to this garden">🔗 Share</button>
            <button className="btn" onClick={undo} title="Undo (Ctrl+Z)">↶ Undo</button>
            <button className="btn btn--danger" onClick={clear} title="Dig up everything">🧹 Clear</button>
          </div>
        </section>
      </main>

      <footer className="footer">
        Every sound is synthesized live in your browser with the Web Audio API. No samples, no servers.
      </footer>

      <div className="toasts" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className="toast">
            {t.msg}
          </div>
        ))}
      </div>

      {!started && (
        <Modal title="Welcome to Sound Garden" className="intro">
          <div className="intro-art" aria-hidden="true">
            <span>🌷</span>
            <span>🎵</span>
            <span>🐝</span>
            <span>🌻</span>
            <span>🎶</span>
          </div>
          <h2 className="intro-title">Sound Garden</h2>
          <p className="intro-sub">A tiny garden where every flower is a note. Plant seeds, change the weather, let the bees improvise, and listen to it grow.</p>
          <HelpContent />
          <div className="intro-actions">
            <button className="btn btn--primary btn--big" onClick={() => enterGarden(true)}>
              🌱 Wake the garden
            </button>
            <button className="btn btn--ghost" onClick={() => enterGarden(false)}>
              Enter quietly
            </button>
          </div>
        </Modal>
      )}

      {modal === 'help' && (
        <Modal title="How to play" onClose={() => setModal(null)} wide>
          <h2 className="modal-title">🌿 How to grow music</h2>
          <HelpContent />
        </Modal>
      )}

      {modal === 'gardens' && (
        <GardensModal vault={vault} onLoad={loadGarden} onSave={saveToVault} onDelete={deleteFromVault} onClose={() => setModal(null)} />
      )}
    </div>
  );
}
