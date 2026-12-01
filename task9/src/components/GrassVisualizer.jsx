import { useEffect, useRef } from 'react';
import { engine } from '../audio/engine.js';

// A strip of grass that sways in the wind and grows with the music —
// every blade is one frequency band of the live audio spectrum.

const COLORS = {
  sunny: ['#7ed957', '#4caf50'],
  rain: ['#5fb98a', '#2f7d5b'],
  night: ['#3d7a6b', '#1f4a48'],
  storm: ['#4f7d5a', '#2b4a37'],
};

export default function GrassVisualizer({ weather }) {
  const canvasRef = useRef(null);
  const weatherRef = useRef(weather);
  weatherRef.current = weather;

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    let raf = 0;
    let bins = null;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const smooth = new Float32Array(96);

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(canvas.clientWidth * dpr);
      canvas.height = Math.round(canvas.clientHeight * dpr);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const draw = (ms) => {
      const t = ms / 1000;
      const { width: w, height: h } = canvas;
      ctx.clearRect(0, 0, w, h);
      const blades = Math.max(32, Math.min(96, Math.floor(w / 9)));

      if (engine.analyser) {
        if (!bins) bins = new Uint8Array(engine.analyser.frequencyBinCount);
        engine.analyser.getByteFrequencyData(bins);
      }

      const [c1, c2] = COLORS[weatherRef.current] || COLORS.sunny;
      const wind = weatherRef.current === 'storm' ? 2.4 : weatherRef.current === 'rain' ? 1.4 : 1;

      for (let i = 0; i < blades; i++) {
        // Map blades to bins on a log-ish curve so the bass doesn't hog the strip.
        let level = 0;
        if (bins) {
          const idx = Math.floor((i / blades) ** 1.6 * (bins.length * 0.7));
          level = bins[idx] / 255;
        }
        smooth[i] += (level - smooth[i]) * 0.25;
        const x = ((i + 0.5) / blades) * w;
        const base = h * (0.28 + 0.12 * Math.sin(i * 1.7));
        const height = Math.min(h * 0.98, base + smooth[i] * h * 0.75);
        const sway = reduced ? 0 : Math.sin(t * 1.6 * wind + i * 0.45) * (6 + smooth[i] * 10) * wind * (w / 900 + 0.4);
        const bw = (w / blades) * 0.55;

        ctx.beginPath();
        ctx.moveTo(x - bw, h);
        ctx.quadraticCurveTo(x - bw * 0.3 + sway * 0.4, h - height * 0.55, x + sway, h - height);
        ctx.quadraticCurveTo(x + bw * 0.3 + sway * 0.4, h - height * 0.55, x + bw, h);
        ctx.closePath();
        ctx.fillStyle = i % 3 === 0 ? c2 : c1;
        ctx.globalAlpha = 0.75 + smooth[i] * 0.25;
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, []);

  return <canvas ref={canvasRef} className="grass" aria-hidden="true" />;
}
