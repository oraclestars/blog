# BSDblog — BAGASY1AHblog Immersive WebGL Journey

An interactive real-time 3D architectural web experience built with React, TypeScript, Three.js, GSAP, Framer Motion (`motion`), Zustand, and Tailwind CSS.

## Architecture Overview

- **`src/scene/WorldCanvas.tsx`**: Lazy-loaded Three.js `WebGLRenderer` lifecycle with `RoomEnvironment` PMREM reflections, software-WebGL detection & `afterDraw` frame pacing, `webglcontextlost` recovery, and graceful 2D SVG fallback.
- **`src/scene/architecture.ts`**: Procedural composite 3D world featuring:
  - **Scene 01 (Arrival Boulevard)**: Asphalt road with lane markings, sidewalks, streetlights, instanced multi-part trees, and urban skyline towers.
  - **Scene 02 (Monumental BSDblog HQ)**: Glass curtain walls, metallic structural fins, proximity-reactive entrance lighting, and animated double sliding glass doors.
  - **Scene 03 (Main Lobby / HOME)**: High-ceiling atrium, reflective stone floor, central kinetic gyroscope installation, and clickable 3D wayfinding portals.
  - **Scene 04 (Connected Wings)**: West Wing (`TOOLS` floating 3D tool card gallery), East Wing (`PROJECTS` pavilion with 3D AsyaAI robot sculpture), and North Rotunda (`MORE` knowledge atrium).
- **`src/scene/CameraRig.ts`**: Centralized GSAP timeline choreography combined with damped mouse/touch/keyboard (`WASD` / Arrow keys) exploration offsets.
- **`src/store/useJourneyStore.ts`**: Global Zustand state managing journey phases, lobby zones, back-navigation history stack, 7 persistent themes, sound toggle, URL `?article=` sync, security checklist, and local testimonials.
- **`src/data/bsdContent.ts` & `src/utils/toolPreviewSvg.ts`**: Canonical preservation of all 25 tools, 17 categories, procedural SVG previews, usage documentation, rules, security checklist, development timeline, contacts, and testimonials.

## Scripts

```bash
npm install
npm run dev      # Start Vite development server on port 3000
npm run lint     # TypeScript type-check (tsc --noEmit)
npm run build    # Production bundle build
```
