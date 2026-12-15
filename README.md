# October 73

Historically grounded educational first-person exploration of the Central Suez Canal Sector (October 1973 War, Egyptian-side perspective). Browser-based; no backend.

Status: Sprint 1 complete and approved (`docs/sprint-reports/SPRINT-01.md`). Sprint 2 (GIS foundation and georeferencing) in progress.

## Requirements
- Node.js >= 22.12 (LTS) and npm
- Git (Git LFS optional)
- QGIS LTR and Blender (for later sprints)

## Commands
| Command | Purpose |
|---|---|
| `npm install` | Install dependencies from the lockfile |
| `npm run dev` | Start the dev server |
| `npm run type-check` | TypeScript check |
| `npm run lint` | ESLint |
| `npm run test` | Vitest unit tests |
| `npm run build` | Type-check + production build |
| `npm run check` | All of the above |

## Character animation test
Start the dev server and open `http://localhost:5173/?character-test`. The separate viewer loads the user-provided Desert Sentry GLB and lists its available animation clips. Drag to orbit, use the mouse wheel to zoom, and use the controls to select, pause, seek and adjust playback speed. This is a local technical preview, not historical or production approval; the model's licence and redistribution rights remain unverified.

## Documentation
See `docs/`: `MASTER_PLAN.md`, `ARCHITECTURE.md`, `WORLD_SCOPE.md`, `HISTORICAL_SOURCES.md`, `HISTORICAL_VALIDATION_LOG.md`, `ASSET_REGISTER.md`, `TEST_PLAN.md`, `sprint-reports/`, `VERSIONS.md`.

## Data policy
Large raw DEM/imagery stays out of Git (see `.gitignore`); record its metadata in `research/source-metadata/`. Modern imagery/OSM is reference only, never evidence of 1973 conditions.
