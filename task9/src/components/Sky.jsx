import { memo, useMemo } from 'react';
import { WEATHER_LIST } from '../garden/constants.js';

// Full-screen animated sky behind the app. Each weather has its own gradient
// layer; layers cross-fade with opacity because gradients can't transition.

const seeded = (n, seed) => {
  let s = seed;
  return Array.from({ length: n }, () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  });
};

function Sky({ weather, flash }) {
  const drops = useMemo(() => {
    const r = seeded(240, 7);
    return Array.from({ length: 80 }, (_, i) => ({
      left: r[i] * 100,
      delay: -r[i + 80] * 2,
      dur: 0.55 + r[i + 160] * 0.5,
    }));
  }, []);
  const stars = useMemo(() => {
    const r = seeded(180, 3);
    return Array.from({ length: 60 }, (_, i) => ({
      left: r[i] * 100,
      top: r[i + 60] * 60,
      size: 1 + r[i + 120] * 2.2,
      delay: -r[i + 120] * 4,
    }));
  }, []);
  const flies = useMemo(() => {
    const r = seeded(80, 11);
    return Array.from({ length: 18 }, (_, i) => ({
      left: r[i] * 100,
      top: 35 + r[i + 20] * 60,
      delay: -r[i + 40] * 8,
      dur: 6 + r[i + 60] * 6,
    }));
  }, []);

  const raining = weather === 'rain' || weather === 'storm';

  return (
    <div className={`sky sky--${weather}`} aria-hidden="true">
      {WEATHER_LIST.map((w) => (
        <div key={w.id} className={`sky-layer sky-layer--${w.id}`} style={{ opacity: w.id === weather ? 1 : 0 }} />
      ))}

      <div className="sun" style={{ opacity: weather === 'sunny' ? 1 : 0 }}>
        <div className="sun-rays" />
        <div className="sun-core" />
      </div>

      <div className="moon" style={{ opacity: weather === 'night' ? 1 : 0 }} />
      <div className="stars" style={{ opacity: weather === 'night' ? 1 : 0 }}>
        {stars.map((s, i) => (
          <span
            key={i}
            style={{ left: `${s.left}%`, top: `${s.top}%`, width: s.size, height: s.size, animationDelay: `${s.delay}s` }}
          />
        ))}
      </div>

      <div className={`clouds ${weather === 'sunny' ? 'clouds--light' : ''} ${weather === 'night' ? 'clouds--hidden' : ''} ${weather === 'storm' ? 'clouds--dark' : ''}`}>
        <div className="cloud c1" />
        <div className="cloud c2" />
        <div className="cloud c3" />
        <div className="cloud c4" />
      </div>

      <div className={`rain ${weather === 'storm' ? 'rain--heavy' : ''}`} style={{ opacity: raining ? 1 : 0 }}>
        {raining &&
          drops.map((d, i) => (
            <span key={i} style={{ left: `${d.left}%`, animationDelay: `${d.delay}s`, animationDuration: `${d.dur}s` }} />
          ))}
      </div>

      <div className="fireflies" style={{ opacity: weather === 'night' ? 1 : 0 }}>
        {weather === 'night' &&
          flies.map((f, i) => (
            <span
              key={i}
              style={{ left: `${f.left}%`, top: `${f.top}%`, animationDelay: `${f.delay}s, ${f.delay / 2}s`, animationDuration: `${f.dur}s, 2.4s` }}
            />
          ))}
      </div>

      <div className="hills">
        <div className="hill h1" />
        <div className="hill h2" />
      </div>

      <div key={flash} className={`lightning ${flash ? 'strike' : ''}`} />
    </div>
  );
}

export default memo(Sky);
