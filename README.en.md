# Solar System · Perseid Meteor Shower Explained

[中文](README.md) | **English**

![version](https://img.shields.io/badge/version-0.1.0-2f6feb?style=flat-square)
![three.js](https://img.shields.io/badge/three.js-0.185.1-000000?style=flat-square&logo=threedotjs&logoColor=white)
![vite](https://img.shields.io/badge/vite-8.2.2-646CFF?style=flat-square&logo=vite&logoColor=white)
![single file](https://img.shields.io/badge/build-single%20HTML%20%C2%B7%20offline-2ea043?style=flat-square)
![no assets](https://img.shields.io/badge/external%20assets-0-0e7490?style=flat-square)
![license](https://img.shields.io/badge/license-personal%20%C2%B7%20educational-8b949e?style=flat-square)

> A single-file 3D educational web app with zero external assets — double-click `dist/index.html` and it runs offline.

Every August around the 12th, the night sky lights up with the Perseid meteor shower. Where does it come from? This project explains the cause with an interactive 3D solar-system sandbox: meteors are not "falling stars" — the Earth is simply crossing a dust band shed by a comet.

------

## Why is it called the "Perseid" shower?

Meteor showers are not stars falling out of the sky — they are one complete chain of cause and effect:

1. **Comet 109P/Swift-Tuttle** travels a retrograde orbit with a period of about **133 years**. Near perihelion it sheds dust along its path, leaving a ring-shaped **dust band** near its orbit.
2. Every year around **August 12**, the Earth's orbital path runs straight through that dust band.
3. The dust hits the atmosphere at roughly **59 km/s** relative speed (the comet is retrograde, so it meets the Earth head-on) and burns up as glowing plasma at an altitude of about **80–120 km**.
4. The **backward extension of every meteor trail converges on a single "radiant"** in the direction of Perseus — that is where the name comes from.

This sandbox turns each step of that chain into something you can observe and interact with in 3D.

------

## Features

- **Real orbital mechanics**: positions are solved from the **Kepler equation** using real orbital elements (semi-major axis, eccentricity, inclination, period). The comet speeds up near perihelion and slows near aphelion — the motion itself is part of the lesson, never uniform circular motion.
- **Sun + eight planets + comet**, all procedurally generated. Jupiter's cloud bands and Great Red Spot, Saturn's and Uranus's rings, Martian terrain, Venus's thick atmosphere, Uranus's 98° axial tilt; the comet has an ion tail and a dust tail (both pointing away from the Sun, only active near perihelion).
- **Dust debris band**: scattered along the comet's orbit with uneven density; the Earth crossing the densest part corresponds to the shower's peak.
- **Meteor shower system**: meteors fan out from the **sub-radiant point** tangentially across the Earth's atmospheric shell (the real "streaking through the upper atmosphere" form), and their backward extensions naturally converge on the radiant. A "radiant guide lines" toggle is provided.
- **Accurate Perseus constellation**: 14 bright stars rebuilt from J2000 catalogue data (RA/Dec + apparent magnitude) with the standard line topology (Mirfak as the hub, the arm dropping to Algol, the sword pointing at the Double Cluster). Brightness follows apparent magnitude, and the radiant is marked with a screen-anchored DOM label that stays crisp at any zoom.
- **Time control**: play/pause, speed presets of 1x / 1 day / 1 month / 1 year per second, and a calendar slider you can drag to **August 12** to watch the outburst.
- **Dual scale modes**: **teaching** (default; compressed distances, exaggerated sizes) and **true scale** (planets shrink to almost nothing) — switching between them is itself a lesson.
- **"Play the explainer"**: a five-shot automatic camera sequence with time driving and synchronized subtitles (comet → dust band → Earth → Aug 12 outburst + converging guide lines → conclusion), then it resets automatically.
- **Cinematic rendering**: EffectComposer + UnrealBloomPass glow + vignette + ACES tone mapping; glassmorphism UI (dock, status bar, HUD, info panel).
- **Click any body**: smoothly track it and open an info card with real data.

------

## Tech stack

- [Three.js](https://threejs.org/) `0.185.1` (pinned exactly)
- [Vite](https://vitejs.dev/) `8.2.2` + [vite-plugin-singlefile](https://github.com/richardtallent/vite-plugin-singlefile) `2.3.3`

**Key constraint: zero external assets** — no model, texture, or audio files; every celestial body and particle is generated procedurally. `npm run build` emits a **single inlined HTML file** (all JS/CSS inlined, no external requests) that runs offline with a double-click.

------

## Quick start

> Dependencies live in the project-local `node_modules` and versions are pinned exactly — never install globally. Outside mainland China you can drop the mirror flag.

```bash
# 1. Install dependencies (China mirror; the upstream registry can be slow)
npm install --registry=https://registry.npmmirror.com

# 2. Dev server
npm run dev

# 3. Production build → dist/index.html (one inlined HTML file)
npm run build

# 4. Preview the build output
npm run preview
```

The build output `dist/index.html` opens directly in a browser — no server, no network required.

------

## Controls

| Action | Effect |
| --- | --- |
| Left-drag | Orbit the camera |
| Right-drag | Pan |
| Scroll | Zoom |
| Click a body | Smoothly track it + open the info panel |
| Double-click a body | Track its orbital motion; double-click the same body again to return to the default solar-system view |
| Double-click empty space | Return to the god view |
| Calendar slider | Drag to **August 12** to watch the outburst |
| Dock buttons | Time control / orbit lines / radiant guide lines / scale mode / play the explainer |

------

## Project structure

```
.
├─ index.html            # Entry (loading animation, base styles)
├─ vite.config.js        # viteSingleFile() single-file build
├─ package.json
├─ dist/index.html       # Build output (double-click to run offline)
└─ src/
   ├─ main.js            # Assembly + main loop + click/double-click picking + HUD/status
   ├─ config.js          # ★ Central config (orbital elements, scale, particle limits, copy)
   ├─ core/
   │  ├─ scene.js        # WebGLRenderer / scene / camera / lights / post-processing
   │  ├─ kepler.js       # Keplerian orbit engine (Kepler solver, orbit sampling)
   │  ├─ timeEngine.js   # Simulated time: presets / pause / calendar slider / date
   │  ├─ cameraRig.js    # OrbitControls + eased tracking + god view
   │  └─ cinema.js       # "Play the explainer" camera script / time driving / subtitles
   ├─ bodies/
   │  ├─ sun.js          # Sun: glowing sphere + noise surface + corona sprite
   │  ├─ earth.js        # Earth: day/night hemispheres / clouds / atmospheric rim
   │  ├─ comet.js        # Comet: true retrograde orbit + perihelion tails
   │  └─ planet.js       # Generic planet factory (rocky/gas, rings, atmosphere, axial tilt)
   ├─ effects/
   │  ├─ starfield.js    # Procedural starfield + Milky Way + Perseus radiant/lines
   │  ├─ dustBand.js     # Dust band Points + shader (uneven density)
   │  └─ meteors.js      # Meteor shower system (radiant + guide lines + object pool)
   ├─ shaders/noise.js   # Shared GLSL value-noise / fbm
   └─ ui/ui.js           # Glassmorphism dock / status / HUD / info panel / guide
```

**Modularity rule**: all tunable parameters live in `src/config.js`; every module reads from `CONFIG` and no cross-module hardcoding is allowed.

------

## License

This is a personal educational project by fengyuan404.