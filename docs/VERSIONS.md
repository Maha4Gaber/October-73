# Recorded Versions

Recorded on 2026-11-22 at environment setup. Do not upgrade mid-sprint. Exact dependency versions are pinned in `package.json` and `package-lock.json`.

## Tools
| Tool | Version |
|---|---|
| Node.js | v22.23.4 (LTS) |
| npm | 10.9.9 |
| Git | 2.56.1.windows.1 |
| Git LFS | 3.8.1 |
| VS Code | installed (`code` on PATH) |
| QGIS LTR | 3.44.15 "Solothurn" — verified in Help > About on 2026-11-22 |
| Blender | not yet installed/detected — required by Sprint 8–10 |

## Packages
| Package | Version |
|---|---|
| react / react-dom | 19.3.1 |
| three | 0.187.0 |
| @react-three/fiber | 9.8.2 |
| @react-three/drei | 10.7.9 |
| vite | 8.3.8 |
| @vitejs/plugin-react | 6.3.0 |
| typescript | 6.0.3 |
| vitest | 5.1.1 |
| eslint | 10.15.0 |
| typescript-eslint | 8.73.0 |
| eslint-plugin-react-hooks | 7.1.1 |
| @types/three | 0.187.0 |

## Notes
- TypeScript is deliberately pinned to the 6.0 line: typescript-eslint 8.73.0 supports only `>=4.8.4 <6.1.0` and fails on TypeScript 7.x. Revisit when typescript-eslint supports TS 7.
- Production build currently warns about a ~1.15 MB chunk (Three.js). Deferred to the optimization sprints.
