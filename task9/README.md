# 🌱 Sound Garden: plant seeds, grow music

**Sound Garden** is a generative music toy disguised as a garden. Every flower you plant is a musical note, every species is a different instrument, bees wander around composing with you, and the weather changes the whole mood of the song.

> 🔗 **Live demo:** _add your deployed link here_
> 💻 **Code:** _add your GitHub link here_

---

## 💡 The idea

Most music sequencers look like spreadsheets. Sound Garden turns one into a living garden:

- The **soil is a 16 × 8 step sequencer**. Columns are beats (time runs left → right), rows are notes (low → high).
- **Plants grow while the music plays.** Each bar a plant may grow from *seed → sprout → bud → bloom*. The bigger it is, the louder and brighter it sounds, so the song slowly "blooms".
- **Bees improvise.** They carry pollen from blooming flowers to nearby empty soil and plant new seeds. Your melody slowly evolves by itself, so no two listens are the same.
- **Weather is the harmony.** Switching weather changes the musical scale, the tempo, the swing, the echo and reverb, and the scenery:

| Weather | Scale | Feel | Garden effect |
|---|---|---|---|
| ☀️ Sunny | C major pentatonic | bright & bouncy | normal growth |
| 🌧️ Rain | A minor pentatonic | lo-fi, swung, lush reverb + rain ambience | plants grow **faster** |
| 🌙 Night | D "in" scale (Japanese) | dreamy, slow, long echoes, fireflies | plants grow slowly and glow |
| ⛈️ Storm | E phrygian dominant | dramatic & fast | **thunder** with lightning flashes |

### Plants = instruments

| Seed | Instrument | How it's made |
|---|---|---|
| 🔔 Bluebell | Glass bell | 2-operator FM synthesis |
| 🌻 Sunflower | Marimba | sine + decaying 4th harmonic |
| 🌷 Tulip | Pluck | detuned saws through a snapping filter |
| 🍄 Mushroom | Deep bass | triangle + sine sub, two octaves down |
| 🌼 Dandelion | Shaker | filtered noise (higher rows = brighter) |
| 🪷 Water Lily | Dream pad | slow-attack detuned saw pad |

**Every sound is synthesized live with the Web Audio API.** There are no audio files and no servers.

## ✨ Features

- 🎤 **The Garden Band**: a stage with six singing plant performers, one per instrument. Drag a **riff** (a ready-made loop) onto a performer to layer it into the song, click the same riff again to take it away, tap a performer to **mute** it (it falls asleep, *zzz*), or 🎧 to **solo** it. Get all six playing at once for the **Full Bloom combo**, with party stage lights.
- 🌿 A **checkered lawn** battlefield full of cartoon plant characters with faces. They blink, bounce and open their mouths to *sing* every note they play.
- 🎹 Click or drag to plant, with a pitch preview as you plant. Shovel digs plants up, the watering can grows them instantly.
- 🐝 Bee pollination: a generative mode that keeps the song evolving (toggle with **B**).
- ⛅ 4 weather systems with animated skies (sun, clouds, rain, stars, moon, fireflies, lightning) plus an **Auto weather** mode that changes it every 8 bars.
- 🌾 A **live audio visualizer**: the grass under the garden grows with the music (each blade is a frequency band) and sways in the wind.
- 🎲 **Surprise me** composes a brand-new musical garden (Euclidean rhythms + random-walk melody).
- 📚 **Garden library** with 4 handcrafted presets plus your own saved gardens (localStorage) shown as mini thumbnails.
- 🔗 **Share links**: the whole garden is compressed into the URL, and whoever opens it hears your exact song.
- ⏺ **Record** your garden and download it as an audio file.
- ↶ Undo history, autosave (refreshing never loses your garden), keyboard shortcuts and arrow-key navigation of the grid.
- 📱 Fully responsive: on phones the garden rotates vertically (time runs top → bottom) and the seed tray sticks to the bottom of the screen.
- ♿ Accessible: grid roles and labels, keyboard play, and `prefers-reduced-motion` support.

### Keyboard shortcuts

| Key | Action |
|---|---|
| `Space` | play / pause |
| `1`–`6` | choose a seed |
| `7` / `E` | shovel |
| `8` / `W` | watering can |
| `B` | bees on / off |
| `Ctrl` + `Z` | undo |
| Arrows + `Enter` | plant with the keyboard |

## 🛠 Tech

- **React 18** + **Vite 5**, no UI or audio libraries
- **Web Audio API**: custom synth voices, convolution reverb (generated impulse), tempo-synced feedback delay, compressor, analyser, MediaRecorder
- A **lookahead scheduler** driven by a Web Worker clock, so timing stays tight even when the UI is busy, with a visual event queue synced to the audio clock via `requestAnimationFrame`
- Hand-drawn **SVG** plants (4 growth stages × 6 species), CSS animations, Web Animations API, and **Canvas** for the grass visualizer

```
src/
├── audio/engine.js          # synths, effects, scheduler, recorder
├── garden/constants.js      # grid, species, weather, scales
├── garden/patterns.js       # presets, riffs, generative composer, share codes
├── components/
│   ├── BandStage.jsx        # the Garden Band: performers, riffs, mute / solo
│   ├── Garden.jsx           # the sequencer grid (horizontal / vertical)
│   ├── Plant.jsx            # SVG plants with cartoon faces
│   ├── Bee.jsx, Sky.jsx, GrassVisualizer.jsx
│   ├── SeedTray.jsx, GardensModal.jsx, Modal.jsx, MiniGarden.jsx, HelpContent.jsx
├── hooks/                   # useMediaQuery, useToasts
└── App.jsx                  # state, game loop, bees, tools, actions
```

## 🚀 Run locally

```bash
npm install
npm run dev      # http://localhost:5180
npm run build    # production build in dist/
```

The build uses a relative base path, so `dist/` can be deployed as-is to Vercel, Netlify or GitHub Pages.

## 🤖 The exact prompt I used

The app was generated with AI (Claude) from this prompt:

```
Sound Garden Sequencer: a grid-based garden where each seed you plant is a musical note (Web Audio API). Seeds grow over time and play in a loop it must look like plants with zombies game and u can add your music notes like in game incredibox. Make no mistakes
```
