import { memo } from 'react';

// Hand-drawn SVG plants. Every species has four growth stages:
// 0 seed · 1 sprout · 2 bud · 3 bloom. viewBox is 100×100, soil line ≈ y 92.

const PAL = {
  bluebell: { main: '#7b9bff', dark: '#4b63d6', light: '#c4d2ff' },
  sunflower: { main: '#ffc83d', dark: '#f29a12', light: '#ffe79a' },
  tulip: { main: '#ff5c8a', dark: '#d6336a', light: '#ffb3c9' },
  mushroom: { main: '#b27bff', dark: '#7d47d9', light: '#e3ccff' },
  dandelion: { main: '#fff8e0', dark: '#d8cfae', light: '#ffffff' },
  lotus: { main: '#4fe3cc', dark: '#1fae98', light: '#b9fff3' },
};

const LEAF = '#62c467';
const LEAF_DARK = '#3d9447';

const Stem = ({ d, w = 4 }) => (
  <path d={d} fill="none" stroke={LEAF_DARK} strokeWidth={w} strokeLinecap="round" />
);

const Leaves = ({ y = 72, size = 1 }) => (
  <g transform={`translate(50 ${y}) scale(${size})`}>
    <path d="M0 0 Q-14 -14 -22 -6 Q-12 6 0 0Z" fill={LEAF} />
    <path d="M0 0 Q14 -14 22 -6 Q12 6 0 0Z" fill={LEAF} />
    <path d="M0 0 Q-10 -8 -18 -6" stroke={LEAF_DARK} strokeWidth="1.2" fill="none" />
    <path d="M0 0 Q10 -8 18 -6" stroke={LEAF_DARK} strokeWidth="1.2" fill="none" />
  </g>
);

const Shadow = ({ rx = 16 }) => <ellipse cx="50" cy="93" rx={rx} ry="4" fill="rgba(0,0,0,.28)" />;

function Seed({ p }) {
  return (
    <g>
      <Shadow rx={12} />
      <ellipse cx="50" cy="86" rx="7" ry="8.5" fill="#c99a62" stroke="#8a6238" strokeWidth="1.5" />
      <path d="M50 79 Q53 84 50 92" stroke="#8a6238" strokeWidth="1.2" fill="none" />
      <circle cx="50" cy="77" r="3.2" fill={p.main} />
    </g>
  );
}

function Sprout() {
  return (
    <g>
      <Shadow rx={12} />
      <Stem d="M50 92 Q49 80 50 70" />
      <Leaves y={72} size={0.9} />
    </g>
  );
}

function Bud({ p }) {
  return (
    <g>
      <Shadow />
      <Stem d="M50 92 C51 74 49 58 50 42" />
      <Leaves y={74} />
      <ellipse cx="50" cy="36" rx="8" ry="11" fill={p.main} />
      <path d="M50 25 Q54 36 50 47" stroke={p.dark} strokeWidth="1.5" fill="none" />
      <path d="M42 42 L50 48 L58 42 L50 45Z" fill={LEAF_DARK} />
    </g>
  );
}

// ------------------------------------------------------------------- faces
// Cartoon face. Eyes blink on their own; the mouth opens while the plant
// "sings" (the app adds a .sing class to the plant on every note it plays).
export const Face = ({ x, y, s = 1, ink = '#3a2410', backing }) => (
  <g className="face" transform={`translate(${x} ${y}) scale(${s})`}>
    {backing && <circle r="9.5" fill={backing} />}
    <g className="eyes">
      <ellipse cx="-4.2" cy="-1.8" rx="2.7" ry="3.3" fill="#fff" />
      <ellipse cx="4.2" cy="-1.8" rx="2.7" ry="3.3" fill="#fff" />
      <circle className="pupil" cx="-3.7" cy="-1.2" r="1.55" fill={ink} />
      <circle className="pupil" cx="4.7" cy="-1.2" r="1.55" fill={ink} />
      <circle cx="-3.2" cy="-2" r=".55" fill="#fff" />
      <circle cx="5.2" cy="-2" r=".55" fill="#fff" />
    </g>
    <circle cx="-7.2" cy="3" r="1.9" fill="#ff6f9c" opacity=".5" />
    <circle cx="7.2" cy="3" r="1.9" fill="#ff6f9c" opacity=".5" />
    <path className="mouth-closed" d="M-3.2 3 Q0 6.2 3.2 3" stroke={ink} strokeWidth="1.4" fill="none" strokeLinecap="round" />
    <g className="mouth-open">
      <ellipse cx="0" cy="4.4" rx="2.9" ry="2.7" fill={ink} />
      <ellipse cx="0" cy="5.6" rx="1.7" ry="1" fill="#ff7a8a" />
    </g>
  </g>
);

// ----------------------------------------------------------- species blooms
function BluebellBloom({ p }) {
  const small = (x, y, flip) => (
    <g transform={`translate(${x} ${y}) scale(${flip ? -0.62 : 0.62} 0.62)`}>
      <path d="M-13 14 Q-13 -9 0 -9 Q13 -9 13 14 L16 19 Q8 14 0 19 Q-8 14 -16 19Z" fill={p.dark} />
    </g>
  );
  return (
    <g>
      <Shadow />
      <Stem d="M50 92 C51 72 49 44 50 24" w={3.5} />
      <Stem d="M50 34 Q38 22 27 33" w={2.5} />
      <Stem d="M50 36 Q62 24 73 35" w={2.5} />
      <Leaves y={78} />
      {small(27, 40)}
      {small(73, 42, true)}
      <g transform="translate(50 36)">
        <path d="M-15 15 Q-15 -11 0 -11 Q15 -11 15 15 L18 21 Q9 16 0 21 Q-9 16 -18 21Z" fill={p.main} />
        <path d="M-9 -3 Q-11 6 -11 14" stroke={p.light} strokeWidth="2" fill="none" strokeLinecap="round" />
      </g>
      <Face x={50} y={40} s={1} ink="#1d2a66" />
    </g>
  );
}

function SunflowerBloom({ p }) {
  const petals = Array.from({ length: 14 }, (_, i) => i * (360 / 14));
  return (
    <g>
      <Shadow rx={18} />
      <Stem d="M50 92 C52 74 48 58 50 40" w={4.5} />
      <Leaves y={76} size={1.15} />
      <g transform="translate(50 33)">
        {petals.map((a) => (
          <ellipse key={a} cx="0" cy="-15" rx="5" ry="11" fill={a % 50 < 25 ? p.main : p.dark} transform={`rotate(${a})`} />
        ))}
        <circle r="12" fill="#7a4520" />
        <circle r="10" fill="#93572a" />
      </g>
      <Face x={50} y={33} s={1.05} ink="#2e1606" />
    </g>
  );
}

function TulipBloom({ p }) {
  return (
    <g>
      <Shadow />
      <Stem d="M50 92 C50 76 51 62 50 46" />
      <path d="M50 90 Q30 76 34 54 Q44 66 50 86Z" fill={LEAF} />
      <path d="M50 88 Q70 74 66 56 Q56 68 50 84Z" fill={LEAF_DARK} />
      <path d="M34 20 Q30 42 44 51 Q50 40 46 27Z" fill={p.dark} />
      <path d="M66 20 Q70 42 56 51 Q50 40 54 27Z" fill={p.dark} />
      <path d="M50 14 Q66 26 60 46 Q50 53 40 46 Q34 26 50 14Z" fill={p.main} />
      <path d="M50 14 L46 22 L50 19 L54 22Z" fill={p.dark} />
      <Face x={50} y={35} s={0.95} ink="#5a0f2a" />
    </g>
  );
}

function MushroomStage({ p, stage }) {
  if (stage === 0) {
    return (
      <g>
        <Shadow rx={10} />
        {[
          [44, 86],
          [52, 82],
          [57, 88],
        ].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="3" fill={p.main} className="glow-dot" />
        ))}
      </g>
    );
  }
  const s = [0, 0.45, 0.72, 1][stage];
  return (
    <g transform={`translate(50 92) scale(${s}) translate(-50 -92)`}>
      <Shadow rx={22} />
      <path d="M41 60 Q38 80 35 92 L65 92 Q62 80 59 60Z" fill="#f4ead6" />
      <path d="M44 66 Q42 80 41 90" stroke="#d8c8a8" strokeWidth="2" fill="none" />
      <path d="M14 60 Q16 24 50 22 Q84 24 86 60 Q50 70 14 60Z" fill={p.main} />
      <path d="M14 60 Q50 70 86 60 Q50 64 14 60Z" fill={p.dark} />
      <circle cx="24" cy="48" r="5" fill={p.light} />
      <circle cx="76" cy="48" r="5" fill={p.light} />
      <circle cx="40" cy="30" r="4" fill={p.light} />
      <circle cx="62" cy="29" r="3.2" fill={p.light} />
      {stage === 3 && <Face x={50} y={46} s={1.35} ink="#2a1050" />}
    </g>
  );
}

function DandelionStage({ p, stage }) {
  if (stage === 2) {
    // Before it turns into a puff, a dandelion is a yellow flower.
    return (
      <g>
        <Shadow />
        <Stem d="M50 92 C50 74 50 58 50 44" w={3} />
        <path d="M50 90 Q34 80 30 66 Q42 72 50 84Z" fill={LEAF} />
        <g transform="translate(50 38)">
          {Array.from({ length: 16 }, (_, i) => (
            <ellipse key={i} cy="-7" rx="2.2" ry="7" fill={i % 2 ? '#ffd23f' : '#ffb800'} transform={`rotate(${i * 22.5})`} />
          ))}
          <circle r="4" fill="#ffb800" />
        </g>
      </g>
    );
  }
  const rays = Array.from({ length: 18 }, (_, i) => i * 20);
  return (
    <g>
      <Shadow />
      <Stem d="M50 92 C51 72 49 56 50 38" w={2.6} />
      <path d="M50 90 Q34 80 30 66 Q42 72 50 84Z" fill={LEAF} />
      <path d="M50 88 Q66 80 70 68 Q58 72 50 84Z" fill={LEAF_DARK} />
      <g transform="translate(50 32)" className="puff">
        <circle r="20" fill={p.main} opacity=".18" />
        {rays.map((a) => (
          <g key={a} transform={`rotate(${a})`}>
            <line y1="-3" y2="-17" stroke={p.main} strokeWidth="1.1" />
            <circle cy="-18" r="2" fill={p.light} />
          </g>
        ))}
      </g>
      <Face x={50} y={32} s={0.85} ink="#4a3b12" backing="#f1dd8a" />
    </g>
  );
}

function LotusStage({ p, stage }) {
  const pad = (
    <g>
      <ellipse cx="50" cy="88" rx="36" ry="9" fill="#2f8f5b" />
      <path d="M50 88 L86 84 Q84 80 78 80Z" fill="#4a2f1f" opacity=".9" />
      <ellipse cx="46" cy="86" rx="26" ry="5" fill="#46ad6f" />
    </g>
  );
  if (stage === 2) {
    return (
      <g>
        {pad}
        <path d="M50 80 Q38 66 50 50 Q62 66 50 80Z" fill={p.main} />
        <path d="M50 80 Q44 68 50 56" stroke={p.light} strokeWidth="1.6" fill="none" />
      </g>
    );
  }
  const back = [-62, -32, 0, 32, 62];
  const front = [-44, -14, 14, 44];
  return (
    <g>
      {pad}
      {back.map((a) => (
        <path key={a} d="M50 80 Q38 62 50 40 Q62 62 50 80Z" fill={p.light} transform={`rotate(${a} 50 80)`} />
      ))}
      {front.map((a) => (
        <path key={a} d="M50 80 Q40 64 50 48 Q60 64 50 80Z" fill={p.main} transform={`rotate(${a} 50 80)`} />
      ))}
      <path d="M50 80 Q40 64 50 48 Q60 64 50 80Z" fill={p.dark} />
      <Face x={50} y={65} s={0.78} ink="#06463c" />
    </g>
  );
}

function Plant({ species, stage }) {
  const p = PAL[species];
  let body;
  if (species === 'mushroom') body = <MushroomStage p={p} stage={stage} />;
  else if (species === 'lotus' && stage >= 2) body = <LotusStage p={p} stage={stage} />;
  else if (species === 'dandelion' && stage >= 2) body = <DandelionStage p={p} stage={stage} />;
  else if (stage === 0) body = <Seed p={p} />;
  else if (stage === 1) body = <Sprout />;
  else if (stage === 2) body = <Bud p={p} />;
  else if (species === 'bluebell') body = <BluebellBloom p={p} />;
  else if (species === 'sunflower') body = <SunflowerBloom p={p} />;
  else body = <TulipBloom p={p} />;

  return (
    <svg className={`plant-svg stage-${stage}`} viewBox="0 0 100 100" aria-hidden="true">
      {body}
    </svg>
  );
}

export default memo(Plant);
