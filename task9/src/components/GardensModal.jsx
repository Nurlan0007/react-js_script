import { useMemo, useState } from 'react';
import Modal from './Modal.jsx';
import MiniGarden from './MiniGarden.jsx';
import { PRESETS, decodeGarden, fromRows } from '../garden/patterns.js';
import { WEATHER } from '../garden/constants.js';

export default function GardensModal({ vault, onLoad, onSave, onDelete, onClose }) {
  const [name, setName] = useState('');
  const presets = useMemo(() => PRESETS.map((p) => ({ ...p, plants: fromRows(p.rows) })), []);
  const saved = useMemo(
    () => vault.map((v) => ({ ...v, garden: decodeGarden(v.code) })).filter((v) => v.garden),
    [vault],
  );

  const submit = (e) => {
    e.preventDefault();
    onSave(name.trim() || `Garden #${vault.length + 1}`);
    setName('');
  };

  return (
    <Modal title="Garden library" onClose={onClose} wide>
      <h2 className="modal-title">📚 Garden Library</h2>

      <form className="save-row" onSubmit={submit}>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Name your garden…"
          maxLength={32}
          aria-label="Garden name"
        />
        <button className="btn btn--primary" type="submit">
          💾 Save current
        </button>
      </form>

      <h3 className="section-title">Your saved gardens</h3>
      {saved.length === 0 ? (
        <p className="empty-note">Nothing saved yet — grow something you love and save it above.</p>
      ) : (
        <div className="garden-cards">
          {saved.map((v) => (
            <div className="garden-card" key={v.id}>
              <button className="garden-card-main" onClick={() => onLoad(v.garden, v.name)}>
                <MiniGarden plants={v.garden.plants} />
                <span className="gc-name">{v.name}</span>
                <span className="gc-meta">
                  {WEATHER[v.garden.weather].icon} {WEATHER[v.garden.weather].label} · {v.garden.bpm} bpm
                </span>
              </button>
              <button className="gc-delete" onClick={() => onDelete(v.id)} aria-label={`Delete ${v.name}`} title="Delete">
                🗑
              </button>
            </div>
          ))}
        </div>
      )}

      <h3 className="section-title">Seed catalog (presets)</h3>
      <div className="garden-cards">
        {presets.map((p) => (
          <div className="garden-card" key={p.id}>
            <button className="garden-card-main" onClick={() => onLoad({ plants: p.plants, weather: p.weather, bpm: p.bpm }, p.name)}>
              <MiniGarden plants={p.plants} />
              <span className="gc-name">{p.name}</span>
              <span className="gc-meta">
                {WEATHER[p.weather].icon} {p.blurb}
              </span>
            </button>
          </div>
        ))}
      </div>
    </Modal>
  );
}
