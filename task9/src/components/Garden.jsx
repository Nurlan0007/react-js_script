import { memo, useCallback, useRef, useState } from 'react';
import Plant from './Plant.jsx';
import Bee from './Bee.jsx';
import { ROWS, STEPS, SPECIES, STAGE_NAMES, cellKey, midiToName, rowToMidi } from '../garden/constants.js';

const stepsArr = Array.from({ length: STEPS }, (_, i) => i);
const rowsArr = Array.from({ length: ROWS }, (_, i) => i);

/** Grid placement: horizontal = time →, pitch ↑. Vertical (phones) = time ↓, pitch →. */
const place = (step, row, vertical) =>
  vertical ? { gridColumn: row + 1, gridRow: step + 1 } : { gridColumn: step + 1, gridRow: ROWS - row };

function Cell({ step, row, plant, vertical, focused, weather, water }) {
  const note = midiToName(rowToMidi(row, weather));
  const label = plant
    ? `Beat ${step + 1}, ${note}: ${SPECIES[plant.species].name} ${STAGE_NAMES[plant.stage]}`
    : `Beat ${step + 1}, ${note}: empty soil`;
  const group = Math.floor(step / 4) % 2 === 0 ? 'a' : 'b';
  const shade = (step + row) % 2 === 0 ? 'l' : 'd';
  return (
    <div
      className={`cell cell--${group} cell--${shade} ${plant ? 'cell--planted' : ''}`}
      style={place(step, row, vertical)}
      data-step={step}
      data-row={row}
      data-key={cellKey(step, row)}
      role="gridcell"
      tabIndex={focused ? 0 : -1}
      aria-label={label}
    >
      {plant && (
        <div className={`plant-wrap plant--${plant.species}`} style={{ '--blink': `${-blinkDelay(plant.id)}s` }}>
          {/* key on stage → remount → "grow" animation each time it grows */}
          <div key={plant.stage} className="grow-in">
            <Plant species={plant.species} stage={plant.stage} />
          </div>
        </div>
      )}
      {water && <div key={water} className="splash" />}
    </div>
  );
}

const MemoCell = memo(Cell);

/** Stable pseudo-random blink offset per plant so they don't all blink together. */
function blinkDelay(id) {
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) % 997;
  return (h / 997) * 4.6;
}

function Garden({ plants, weather, vertical, step, bees, onCellAction, fxRef, splashes, tool }) {
  const [focus, setFocus] = useState([0, 0]);
  const pointer = useRef(null);

  const cellFromPoint = (x, y) => {
    const el = document.elementFromPoint(x, y)?.closest?.('[data-step]');
    if (!el) return null;
    return [Number(el.dataset.step), Number(el.dataset.row)];
  };

  const onPointerDown = (e) => {
    if (e.button !== 0) return;
    const cell = cellFromPoint(e.clientX, e.clientY);
    if (!cell) return;
    setFocus(cell);
    if (e.pointerType === 'touch') {
      // Touch: act on tap (so the page can still scroll through the garden).
      pointer.current = { touch: true, x: e.clientX, y: e.clientY, cell };
      return;
    }
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    pointer.current = { touch: false, last: cellKey(...cell) };
    onCellAction(cell[0], cell[1], 'start');
  };

  const onPointerMove = (e) => {
    const p = pointer.current;
    if (!p || p.touch) return;
    const cell = cellFromPoint(e.clientX, e.clientY);
    if (!cell) return;
    const k = cellKey(...cell);
    if (k === p.last) return;
    p.last = k;
    onCellAction(cell[0], cell[1], 'drag');
  };

  const onPointerUp = (e) => {
    const p = pointer.current;
    pointer.current = null;
    if (p?.touch && Math.hypot(e.clientX - p.x, e.clientY - p.y) < 12) onCellAction(p.cell[0], p.cell[1], 'start');
  };

  const onKeyDown = useCallback(
    (e) => {
      const [s, r] = focus;
      let next = null;
      const keys = vertical
        ? { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }
        : { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
      if (keys[e.key]) {
        const [ds, dr] = keys[e.key];
        next = [Math.min(STEPS - 1, Math.max(0, s + ds)), Math.min(ROWS - 1, Math.max(0, r + dr))];
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        e.stopPropagation();
        onCellAction(s, r, 'start');
        return;
      }
      if (next) {
        e.preventDefault();
        setFocus(next);
        e.currentTarget.querySelector(`[data-key="${cellKey(...next)}"]`)?.focus();
      }
    },
    [focus, vertical, onCellAction],
  );

  const notes = rowsArr.map((r) => midiToName(rowToMidi(r, weather)));

  return (
    <div className={`garden ${vertical ? 'garden--vertical' : 'garden--horizontal'}`}>
      <div className="step-labels" aria-hidden="true">
        {stepsArr.map((s) => (
          <span key={s} className={`${s === step ? 'is-now' : ''} ${s % 4 === 0 ? 'beat' : ''}`}>
            {s % 4 === 0 ? s / 4 + 1 : '•'}
          </span>
        ))}
      </div>
      <div className="row-labels" aria-hidden="true">
        {(vertical ? rowsArr : [...rowsArr].reverse()).map((r) => (
          <span key={r}>{notes[r]}</span>
        ))}
      </div>

      <div className={`bed-frame tool-${tool}`}>
        <div
          className="bed"
          role="grid"
          aria-label="Garden plots: columns are beats, rows are notes"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={() => (pointer.current = null)}
          onKeyDown={onKeyDown}
          onContextMenu={(e) => e.preventDefault()}
        >
          {stepsArr.map((s) =>
            rowsArr.map((r) => {
              const k = cellKey(s, r);
              return (
                <MemoCell
                  key={k}
                  step={s}
                  row={r}
                  plant={plants[k]}
                  vertical={vertical}
                  focused={focus[0] === s && focus[1] === r}
                  weather={weather}
                  water={splashes[k]}
                />
              );
            }),
          )}

          <div
            className="playhead"
            style={{
              opacity: step >= 0 ? 1 : 0,
              transform: vertical ? `translateY(${Math.max(step, 0) * 100}%)` : `translateX(${Math.max(step, 0) * 100}%)`,
            }}
          />
          <div className="fx-layer" ref={fxRef} />
          <div className="bee-layer">
            {bees.map((b) => (
              <Bee key={b.id} bee={b} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default memo(Garden);
