import { memo } from 'react';
import Plant from './Plant.jsx';
import { SPECIES_LIST } from '../garden/constants.js';

const ShovelIcon = () => (
  <svg viewBox="0 0 48 48" aria-hidden="true">
    <rect x="22" y="4" width="4" height="24" rx="2" fill="#a8743f" />
    <rect x="16" y="2" width="16" height="5" rx="2.5" fill="#7a4f27" />
    <path d="M13 28 H35 V34 Q35 45 24 46 Q13 45 13 34Z" fill="#c9d2dc" stroke="#7d8a99" strokeWidth="2" />
  </svg>
);

const CanIcon = () => (
  <svg viewBox="0 0 48 48" aria-hidden="true">
    <path d="M10 18 H32 V40 Q32 43 29 43 H13 Q10 43 10 40Z" fill="#5aa9e6" />
    <path d="M32 24 L44 14 L46 17 L34 30Z" fill="#3d86c2" />
    <path d="M14 18 Q21 6 28 18" stroke="#3d86c2" strokeWidth="3" fill="none" />
    <circle cx="45" cy="21" r="1.6" fill="#9ed2ff" />
    <circle cx="43" cy="25" r="1.3" fill="#9ed2ff" />
  </svg>
);

function SeedTray({ tool, setTool }) {
  return (
    <div className="seed-tray" role="toolbar" aria-label="Seeds and tools">
      {SPECIES_LIST.map((s) => (
        <button
          key={s.id}
          className={`packet ${tool === s.id ? 'is-active' : ''}`}
          style={{ '--c': s.color }}
          onClick={() => setTool(s.id)}
          aria-pressed={tool === s.id}
          title={`${s.name} — ${s.instrument}. ${s.blurb} (key ${s.hotkey})`}
        >
          <span className="packet-art">
            <Plant species={s.id} stage={3} />
          </span>
          <span className="packet-name">{s.name}</span>
          <span className="packet-inst">{s.instrument}</span>
          <kbd>{s.hotkey}</kbd>
        </button>
      ))}
      <div className="tray-divider" />
      <button
        className={`packet packet--tool ${tool === 'shovel' ? 'is-active' : ''}`}
        style={{ '--c': '#c9d2dc' }}
        onClick={() => setTool('shovel')}
        aria-pressed={tool === 'shovel'}
        title="Shovel — dig plants up (key 7 or E)"
      >
        <span className="packet-art">
          <ShovelIcon />
        </span>
        <span className="packet-name">Shovel</span>
        <span className="packet-inst">Dig up</span>
        <kbd>7</kbd>
      </button>
      <button
        className={`packet packet--tool ${tool === 'water' ? 'is-active' : ''}`}
        style={{ '--c': '#5aa9e6' }}
        onClick={() => setTool('water')}
        aria-pressed={tool === 'water'}
        title="Watering can — grow a plant one stage, louder & brighter (key 8 or W)"
      >
        <span className="packet-art">
          <CanIcon />
        </span>
        <span className="packet-name">Water</span>
        <span className="packet-inst">Grow</span>
        <kbd>8</kbd>
      </button>
    </div>
  );
}

export default memo(SeedTray);
