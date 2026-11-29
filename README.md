# Lumen Weave

**Lumen Weave** is a chill, atmospheric, infinite ribbon-survivor mobile game for Android. Glide luminous **Spirit Animals** with one thumb, weave glowing aurora silk loops around flocks of Corrupted Ink Spirits to snap-implode them, evolve skills infinitely, and grow your permanent Sanctuary.

## Tech Stack
- **Language & Build:** TypeScript + Vite
- **Graphics Engine:** PixiJS v8 (WebGL 2 — 60–120fps OLED glow & silk ribbons)
- **UI Overlays:** React + Tailwind CSS v4
- **Audio & Haptics:** Procedural Lo-Fi Web Audio Synth + Capacitor Haptics
- **Mobile Packaging:** Capacitor (Android APK / AAB)

## Quick Start
```bash
npm install
npm run dev
```

Open the local URL in your browser, or open the **Network** URL printed by Vite on your Android phone (same Wi-Fi) to playtest with touch controls immediately.

### Scripts
- `npm run dev` — Start Vite dev server (`--host` enabled for phone testing)
- `npm run typecheck` — Strict TypeScript check
- `npm test` — Run Vitest simulation & stress tests
- `npm run build` — Typecheck and build production bundle into `dist/`
- `npm run android:sync` — Build web bundle & sync into native Capacitor `android/` project
- `npm run android:open` — Open the `android/` project in Android Studio to run on your phone or build an `.apk` / `.aab`

## Architecture
```text
src/
├── core/        # Shared contracts, Event Bus, versioned Save & Offline Shrine math
├── data/        # Modular registries (Spirit Animals, Skills, Biomes, Sanctuary Upgrades)
├── engine/      # Pure TypeScript simulation (Spatial Hash, Ribbon Loop-Snap, Combat, Waves)
├── renderer/    # PixiJS v8 WebGL stage, procedural articulated Spirit Animals & FX
├── audio/       # Adaptive pentatonic lo-fi Web Audio synth & haptics wrapper
├── platform/    # Rewarded Ad & IAP abstractions (web-mocked, ready for Capacitor AdMob)
└── ui/          # Sleek glassmorphic mobile overlays (Menu, Spirit Select, Shop, Draft, HUD)
```
