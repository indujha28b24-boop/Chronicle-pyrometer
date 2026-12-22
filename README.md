# The Parchment Pyrometer

A 2D illuminated-manuscript puzzle game built with **HTML5 Canvas**, **Vanilla JavaScript**, and **CSS3**—running completely offline with synthesized **Web Audio API** music and sound effects.

## Overview

Step into an ancient manuscript workshop where glowing alchemical filaments regulate magical kilns. Align colored filaments with matching kiln rune sockets, protect fragile crystal cores from overheating, outrace rising floodwater that submerges lower control levers, and stabilize every chamber before the marginalia ink fades to zero.

## Four Playable Levels

1. **Level 1 – The Apprentice's Workshop** *(Easy)*: Tutorial chamber introducing 1 kiln, 3 filaments, temperature regulation, fragile core stability, and marginalia ink.
2. **Level 2 – The Flooded Archive** *(Medium)*: 2 interconnected kilns with water rising every 10 seconds, threatening the lower control lever, plus an upper Sluice Drain valve.
3. **Level 3 – The Three-Seal Chamber** *(Hard)*: 3 interconnected kilns, sequenced rune locks (`I → II → III`), faster ink fade, and floodwater rising every 8 seconds.
4. **Level 4 – The Ancient Seal Master** *(Expert)*: 4 interconnected kilns, 6 filament colors, floodwater rising every 6 seconds, fastest ink decay, and a final interactive Ancient Parchment Seal activation sequence.

## Controls

- **Mouse:**
  - Click or drag-and-drop colored filaments from the left loom onto matching kiln rune sockets.
  - Click Kiln Control Levers (or the upper Sluice Drain valve) to pull them.
- **Keyboard:**
  - `Arrow Keys`: Move selection focus across filaments, sockets, levers, and seal runes.
  - `Enter` / `Space`: Select filament, place into focused socket, or pull focused lever.
  - `P`: Pause / Resume.
  - `R`: Restart current level.
  - `M`: Mute / Unmute audio.
  - `Esc`: Clear filament selection, pause, or return to menu.

## Running Locally

Start a local static server from the project root:

```bash
python -m http.server 8080
```

Then open:

```text
http://localhost:8080
```

## Project Structure

```text
PARCHMENT-PYROMETER/
├── index.html
├── style.css
├── game.js
├── src/
│   ├── audio.js      # Web Audio API medieval lute music & synthesized SFX
│   ├── engine.js     # Game loop (requestAnimationFrame), scaling, input handling
│   ├── levels.js     # Four handcrafted level configurations
│   ├── puzzle.js     # Core mechanics: matching, heat/core damage, water, ink, final seal
│   ├── sprites.js    # Procedural parchment, kilns, cores, runes, water & particles
│   └── ui.js         # HUD updates, screens, and localStorage progression
├── assets/
│   └── seal-emblem.svg
└── README.md
```

## Latest Updates

- Improved game instructions.
- Enhanced puzzle gameplay.
- Updated project documentation.