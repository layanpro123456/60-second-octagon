# 60-Second Octagon

[![CI/CD](https://github.com/layanpro123456/60-second-octagon/actions/workflows/ci.yml/badge.svg)](https://github.com/layanpro123456/60-second-octagon/actions/workflows/ci.yml)

> A mobile-first, 3D arcade MMA browser game built with **Babylon.js**, **TypeScript**, **Vite**, and **Havok Physics V2**.

- **GitHub Actions CI/CD:** [View Workflow Runs](https://github.com/layanpro123456/60-second-octagon/actions/workflows/ci.yml)
- **Live Build (GitHub Pages):** [Play 60-Second Octagon](https://layanpro123456.github.io/60-second-octagon/)

Step into the octagon for a fast, high-stakes **60-second round**. Read your opponent's telegraphed strikes, manage your stamina, slip into counter windows, and finish the fight by knockout or decision.

---

## Highlights (Planned MVP)

- **60-Second Arcade Bouts** — Single-round action decided by KO or remaining health.
- **Mobile-First Gesture Controls** — Unified Pointer Events for touch & mouse (tap to jab/cross, swipe to hook/kick/slip, hold to block) plus full keyboard fallback.
- **Tactical Combat Engine** — Startup/active/recovery frames, stamina management, guard mitigation, and 650 ms slip-counter windows.
- **Havok V2 KO Presentation** — Simulation-time hit-stop, 0.2x slow-motion KO camera, and ragdoll physics on knockout.
- **1,200+ Crowd Thin Instances** — High-FPS arena atmosphere designed for mobile WebGL2 budgets.
- **Instant 5-Second Clip Export** — Best-effort rolling `MediaRecorder` WebM capture with Web Share API and download fallback.

---

## Tech Stack

| Layer | Technology |
|---|---|
| **3D Engine** | [Babylon.js](https://www.babylonjs.com/) (`@babylonjs/core`, `@babylonjs/loaders`) |
| **Physics** | [Havok Physics V2](https://www.babylonjs.com/) (`@babylonjs/havok`) |
| **Language** | TypeScript (strict mode) |
| **Bundler** | Vite |

---

## Getting Started

### Prerequisites

- **Node.js** 20+ (verified on `v24.15.0`)
- **npm** 10+ (verified on `11.12.1`)

### Installation & Development

```bash
# Install dependencies
npm install

# Start the development server
npm run dev

# Type-check with strict TypeScript settings
npm run typecheck

# Build for production
npm run build

# Preview the production build locally
npm run preview
```

---

## Controls

### Touch / Mouse (Pointer Events)

| Gesture | Action |
|---|---|
| **Tap** | Jab / Cross (alternating combo) |
| **Swipe Left / Right** | Lead / Rear Hook |
| **Swipe Up** | Head Kick |
| **Hold** (≥ 120 ms) | Block |
| **Swipe Down / Back** | Slip (opens counter window on evade) |

### Keyboard Fallback

| Key | Action |
|---|---|
| `J` | Jab / Cross |
| `H` | Hook |
| `K` | Head Kick |
| `Space` | Block |
| `A` / `D` | Slip Left / Right |
| `Escape` | Pause / Resume |

---

## Project Structure

```text
60-second-octagon/
├── index.html              # Responsive viewport shell & accessible overlays
├── src/
│   ├── app/
│   │   └── bootstrap.ts    # WebGL2 Engine, minimal Scene, resize & error recovery
│   ├── styles/
│   │   └── main.css        # Safe-area insets, HUD layout, canvas touch-action
│   ├── main.ts             # Application entry point & disposal hook
│   └── vite-env.d.ts       # Vite client type declarations
├── SPEC.md                 # Game design & combat specification
├── ARCHITECTURE.md         # Technical architecture & module contracts
├── PLAN.md                 # 10-day MVP schedule
└── TASKS.md                # Engineering task checklist
```

---

## Project Status

- **Day 1 — Project Foundation (`A01`–`A10`)**: Complete (`vite` + strict `typescript` + pinned `@babylonjs/core`, `@babylonjs/loaders`, `@babylonjs/havok` + responsive shell & bootstrap).
- **Next Up — Day 2 (`B01`–`B09`)**: Engine config, `Game` lifecycle, `SceneFactory`, fixed-step update loop, and WebGL context recovery.

---

## License & Attribution

Original arcade game concept. No UFC trademarks, real fighter likenesses, broadcast clips, or unlicensed music are used.
