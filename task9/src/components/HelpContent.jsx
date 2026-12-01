export default function HelpContent() {
  return (
    <div className="help">
      <div className="help-grid">
        <div className="help-item">
          <span className="help-ico">🌱</span>
          <b>Plant seeds</b>
          <p>Pick a seed packet, then click or drag across the soil. Columns are beats (left → right), rows are notes (low → high).</p>
        </div>
        <div className="help-item">
          <span className="help-ico">🎤</span>
          <b>Lead the Garden Band</b>
          <p>Drag a riff onto a performer (or tap it) to drop a ready-made loop into the lawn. Tap a performer to mute it, 🎧 to solo. Get all six playing for a Full Bloom combo!</p>
        </div>
        <div className="help-item">
          <span className="help-ico">🌸</span>
          <b>Watch them grow</b>
          <p>Every bar, plants may grow: seed → sprout → bud → bloom. Bigger plants play louder and brighter. Water them to speed it up.</p>
        </div>
        <div className="help-item">
          <span className="help-ico">🐝</span>
          <b>Bees compose too</b>
          <p>Bees carry pollen from blooming flowers to nearby soil and plant new seeds, so your melody slowly changes by itself.</p>
        </div>
        <div className="help-item">
          <span className="help-ico">⛅</span>
          <b>Weather = music</b>
          <p>Weather changes the scale, tempo, groove and echo. Rain makes plants grow faster, and storms bring thunder.</p>
        </div>
      </div>
      <h3 className="section-title">Keyboard shortcuts</h3>
      <ul className="shortcuts">
        <li><kbd>Space</kbd> play / pause</li>
        <li><kbd>1</kbd>–<kbd>6</kbd> choose a seed</li>
        <li><kbd>7</kbd> / <kbd>E</kbd> shovel</li>
        <li><kbd>8</kbd> / <kbd>W</kbd> watering can</li>
        <li><kbd>B</kbd> bees on / off</li>
        <li><kbd>Ctrl</kbd>+<kbd>Z</kbd> undo</li>
        <li><kbd>←↑→↓</kbd> + <kbd>Enter</kbd> plant with the keyboard</li>
      </ul>
    </div>
  );
}
