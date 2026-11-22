# Architecture

## Stack
React + TypeScript + Vite + Three.js via React Three Fiber; Drei for helpers; Vitest for unit tests; ESLint (typescript-eslint). Exact versions: see `VERSIONS.md` and `package-lock.json`.

## Pipeline
QGIS (processed geospatial exports) → Blender (authored meshes/props) → optimized GLB/GLTF + textures + terrain data in `public/assets/` → game.
Source data (`research/`) is kept separate from runtime assets (`public/assets/`).

## Planned scene composition (from Sprint 6)
WorldRoot → TerrainLayer, EnvironmentLayer, LandmarkLayer, InteractionLayer, LightingLayer; UI layer outside the Canvas.

## Source layout
`src/app` (shell) · `game` · `world` (regions/chunks/terrain) · `maps` · `player` · `interaction` · `narrative` · `ui` · `audio` · `data` (region manifests, content) · `shared`.

## Principles
- Data-driven region manifests; chunk loading with explicit bounds and disposal.
- Central asset manifest with lazy loading, error fallback, attribution/license metadata.
- Content data separated from presentation; each entry carries source refs and a confidence label.
- No backend, database, multiplayer, complex AI or accounts in the MVP.

## Current state
Environment smoke scene only (`src/app/App.tsx`): a box, grid, axes and orbit controls to verify the toolchain.
