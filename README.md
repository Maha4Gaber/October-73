# October 73

Historically grounded educational first-person exploration of the Central Suez Canal Sector (October 1973 War, Egyptian-side perspective). Browser-based; no backend.

Status: Sprint 1 (research and evidence baseline) complete — report in `docs/sprint-reports/SPRINT-01.md`, awaiting user approval. Sprint 2 (GIS foundation) is next.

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

## Documentation
See `docs/`: `MASTER_PLAN.md`, `ARCHITECTURE.md`, `WORLD_SCOPE.md`, `HISTORICAL_SOURCES.md`, `HISTORICAL_VALIDATION_LOG.md`, `ASSET_REGISTER.md`, `TEST_PLAN.md`, `sprint-reports/`, `VERSIONS.md`.

## Data policy
Large raw DEM/imagery stays out of Git (see `.gitignore`); record its metadata in `research/source-metadata/`. Modern imagery/OSM is reference only, never evidence of 1973 conditions.
