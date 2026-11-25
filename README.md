# Echo Loop

**Echo Loop** (*The Time-Loop Ghost Clicker*) — a neon synthwave mobile game for Android where you record looping ghost paths across an energy grid, line up `SYNC` and `PARADOX` collisions, and evolve your time-loop engine.

## Tech Stack
- **Language:** TypeScript
- **Build & Dev Server:** Vite
- **UI / HUD:** React + Tailwind CSS
- **Game Renderer:** HTML5 Canvas / PixiJS
- **Audio & Haptics:** Web Audio API + Capacitor Haptics
- **Mobile Packaging:** Capacitor (Android APK / AAB)

## Architecture

```text
src/
├── types.ts     # Shared data contracts between engine, renderer, and UI
├── engine/      # Pure TypeScript simulation (loop timer, ghost replay, collisions, economy)
├── renderer/    # Neon canvas rendering (grid, ribbon trails, ghosts, particles, popups)
├── audio/       # Procedural pentatonic synth + haptics wrapper
├── ui/          # React HUD, ghost slots, upgrades, settings
└── data/        # Game balance constants (node values, upgrade costs, multipliers)
```

## Contributing
See [CONTRIBUTING.md](CONTRIBUTING.md) for our Git workflow and Mac/Windows guidelines.
