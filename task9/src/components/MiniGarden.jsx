import { ROWS, STEPS, SPECIES, cellKey } from '../garden/constants.js';

// Tiny dot-matrix thumbnail of a garden (used in the Gardens library).
export default function MiniGarden({ plants }) {
  const dots = [];
  for (let row = ROWS - 1; row >= 0; row--)
    for (let step = 0; step < STEPS; step++) {
      const p = plants[cellKey(step, row)];
      dots.push(<i key={`${step}-${row}`} style={p ? { background: SPECIES[p.species].color } : undefined} />);
    }
  return (
    <div className="mini-garden" aria-hidden="true">
      {dots}
    </div>
  );
}
