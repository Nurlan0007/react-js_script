import { memo, useState } from 'react';
import Plant from './Plant.jsx';
import { SPECIES } from '../garden/constants.js';
import { RIFFS } from '../garden/patterns.js';

// The Garden Band: one potted performer per instrument. Drag (or tap) a riff
// onto a performer to swap its loop, tap the performer to mute it, 🎧 to solo.
const ORDER = ['mushroom', 'dandelion', 'lotus', 'sunflower', 'tulip', 'bluebell'];

const Pot = ({ color }) => (
  <svg className="pot" viewBox="0 0 80 44" aria-hidden="true">
    <rect x="4" y="2" width="72" height="12" rx="4" fill="#c8693a" />
    <rect x="4" y="2" width="72" height="5" rx="3" fill="#e08550" />
    <path d="M10 14 H70 L64 42 H16Z" fill="#b65a2f" />
    <path d="M14 22 H66" stroke={color} strokeWidth="4" strokeLinecap="round" opacity=".9" />
    <path d="M18 14 L22 42" stroke="rgba(0,0,0,.12)" strokeWidth="3" />
  </svg>
);

function Performer({ species, count, muted, soloed, dimmed, activeRiff, onRiff, onToggleMute, onSolo }) {
  const s = SPECIES[species];
  const [dropping, setDropping] = useState(false);

  const onDrop = (e) => {
    e.preventDefault();
    setDropping(false);
    const [sp, idx] = (e.dataTransfer.getData('text/plain') || '').split(':');
    if (sp === species) onRiff(species, Number(idx));
  };

  return (
    <div
      className={`performer ${muted ? 'is-muted' : ''} ${soloed ? 'is-solo' : ''} ${dimmed ? 'is-dimmed' : ''} ${count ? 'is-active' : 'is-empty'} ${dropping ? 'is-drop' : ''}`}
      style={{ '--c': s.color }}
    >
      <button
        className={`solo-btn ${soloed ? 'is-on' : ''}`}
        onClick={() => onSolo(species)}
        aria-pressed={soloed}
        title={soloed ? 'Stop solo' : `Solo ${s.name}`}
      >
        🎧
      </button>
      <button
        className="performer-body"
        data-performer={species}
        onClick={() => onToggleMute(species)}
        onDragOver={(e) => {
          e.preventDefault();
          setDropping(true);
        }}
        onDragLeave={() => setDropping(false)}
        onDrop={onDrop}
        aria-pressed={muted}
        aria-label={`${s.name} (${s.instrument}), ${count} notes. ${muted ? 'Muted, click to unmute' : 'Click to mute'}`}
        title={muted ? 'Click to wake up' : 'Click to mute'}
      >
        <span className="spot" aria-hidden="true" />
        <span className="performer-plant">
          <Plant species={species} stage={3} />
        </span>
        <Pot color={s.color} />
        {muted && <span className="zzz" aria-hidden="true">z<i>z</i><b>z</b></span>}
        {!count && !muted && <span className="hint-bubble" aria-hidden="true">Give me a riff!</span>}
      </button>
      <div className="performer-name">
        {s.name} <span className="count">{count}</span>
      </div>
      <div className="performer-inst">{s.instrument}</div>
      <div className="riffs" role="group" aria-label={`${s.name} riffs`}>
        {RIFFS[species].map((r, i) => (
          <button
            key={r.name}
            className={`riff ${activeRiff === i ? 'is-on' : ''}`}
            draggable
            onDragStart={(e) => {
              e.dataTransfer.setData('text/plain', `${species}:${i}`);
              e.dataTransfer.effectAllowed = 'copy';
            }}
            onClick={() => onRiff(species, i)}
            title={activeRiff === i ? `Remove ${r.name}` : `${r.name}: drag onto ${s.name} or click`}
            aria-pressed={activeRiff === i}
          >
            <span aria-hidden="true">{r.icon}</span>
            <small>{r.name}</small>
          </button>
        ))}
      </div>
    </div>
  );
}

function BandStage({ counts, muted, solo, activeRiffs, fullBand, onRiff, onToggleMute, onSolo }) {
  return (
    <section className={`panel band ${fullBand ? 'is-party' : ''}`} aria-label="The Garden Band">
      <div className="band-head">
        <h2>
          🎤 The Garden Band
          {fullBand && <span className="party-badge">🎉 Full Bloom combo!</span>}
        </h2>
        <p>Drag a riff onto its performer (or tap it). Tap a performer to mute it, and 🎧 to solo.</p>
      </div>
      <div className="band-stage">
        <div className="stage-lights" aria-hidden="true">
          <i />
          <i />
          <i />
        </div>
        {ORDER.map((sp) => (
          <Performer
            key={sp}
            species={sp}
            count={counts[sp] || 0}
            muted={!!muted[sp]}
            soloed={solo === sp}
            dimmed={!!solo && solo !== sp}
            activeRiff={activeRiffs[sp]}
            onRiff={onRiff}
            onToggleMute={onToggleMute}
            onSolo={onSolo}
          />
        ))}
      </div>
    </section>
  );
}

export default memo(BandStage);
