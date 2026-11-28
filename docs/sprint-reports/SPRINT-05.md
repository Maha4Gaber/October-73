# Sprint 05 Report — Terrain pipeline prototype

## 1. Summary
- Goal: turn modern GIS elevation into a lightweight 3D terrain prototype.
- Actual hours: not recorded.
- Status: prototype implemented and reviewed; user approved closing Sprint 05 and beginning Sprint 06 on 2026-11-27.

## 2. Work status
| Task | Status | Evidence | Notes |
|---|---|---|---|
| Extent, scale and transform | Done | `research/source-metadata/copernicus-dem-expanded-world.md`; `research/source-metadata/copernicus-dem-glo30-N30-E032.md` | EPSG:32636; metres; X east, Z south, Y elevation. Pixel centres define the mesh extents. |
| Heightmaps and separate reference | Done | `public/assets/terrain/` | Core and low-resolution full-region Float32 grids and corresponding north-up hillshade PNGs. |
| 3D scene, material and controls | Done | `src/world/TerrainPrototype.tsx`; `src/world/terrain.ts` | Existing smoke scene remains available. Adjustable vertical exaggeration, north-up/reset views, north arrow and scale bar. |
| Compare with QGIS hillshade | Done, qualitative | `SPRINT-05-terrain-preview.png` | User screenshot shows full-region north-up comparison at 17x; broad outline and relief correspond. No independent survey or pixel-level registration check. Core-specific visual comparison remains unverified. |
| 360-degree review | Done | `SPRINT-05-terrain-preview.png` | User confirmed rotating the core prototype; automated browser screenshots capture approximately 0, 90, 180, 270 and 360 degrees for the full overview. |
| Review and closure | Approved | This report | User approved closing Sprint 05 and beginning Sprint 06 on 2026-11-27. |

## 3. Files changed
- Created: `src/world/terrain.ts`, `src/world/TerrainPrototype.tsx`, `tests/terrain.test.ts`.
- Created: `public/assets/terrain/central_suez_prototype.f32`, `sinai_canal_gulf_overview.f32`, `central_suez_hillshade_reference.png`, `sinai_canal_gulf_hillshade_reference.png`.
- Created: `docs/sprint-reports/SPRINT-05-terrain-preview.png` and this report.
- Modified: `src/app/App.tsx`, `research/source-metadata/copernicus-dem-glo30-N30-E032.md`, `research/source-metadata/copernicus-dem-expanded-world.md`.
- Removed: none.

## 4. Tests executed
| Test | Command / steps | Result |
|---|---|---|
| Static checks and build | `npm run check` | Type check, ESLint, five tests and production build passed. Vite reported a chunk-size warning above 500 kB. |
| Heightmap and geometry | `tests/terrain.test.ts`; independent checks of exported data | Little-endian decoding, invalid values and lengths, orientation, winding, extent, rectangular grids and NoData triangle masking tested. Both exported arrays were checked finite; the full grid contains 288,393 valid and 167,664 NoData samples. |
| Browser | Open `#terrain`, change region, use north-up and reset views, open hillshade reference, orbit | Both heightmaps and both reference images loaded; controls and reference switching worked. Screenshot evidence is in `SPRINT-05-terrain-preview.png`. |
| QGIS reference alignment | GDAL `Translate` output geotransforms checked against the height-grid transforms | Same dimensions, extents and geotransforms. The full hillshade has 1,880 fewer valid samples than the height grid; the core crop has none missing. |

## 5. Manual test instructions
1. In CMD run `npm run dev`, open the displayed local address and select **Terrain prototype**.
2. Select **Full region** or **Central Suez**; drag to orbit and use the mouse wheel to zoom.
3. Use **North-up view** and open **QGIS hillshade reference** to compare broad terrain patterns. **Reset view** returns to the initial perspective.
4. Adjust **Vertical exaggeration**, check the north arrow, scale bar and FPS, and report any loading error or visual mismatch.

## 6. Historical and licensing review
- Both heightmaps and hillshades derive from Copernicus GLO-30, a modern digital surface model based on 2011–2015 radar acquisitions, not 1973 terrain, bare earth or bathymetry.
- The sand material is illustrative; water is not shown separately. No historical location or detail is asserted by this prototype.
- Adapted Copernicus attribution and liability notices appear in the application, source metadata and preview image. Review the complete licence before public distribution.

## 7. Blockers and risks
- Full-region grid spacing is approximately 567 m; small features and the draft boundary are simplified. Full-resolution coverage and historical registration are not established.
- Full-region hillshade and heightmap masks differ at 1,880 samples; relief appearance differs due to lighting, averaging and vertical exaggeration.
- No sustained target-machine performance benchmark or memory profile was performed; the 60 FPS user screenshot is an instantaneous reading.
- Build bundle exceeds Vite's 500 kB warning threshold. No performance target or gameplay-scale streaming is demonstrated.

## 8. Deferred work
- Higher-resolution regional chunks and world blockout: Sprint 06.
- Terrain refinement and water representation: Sprint 07.
- Core-specific QGIS visual comparison, pixel-level coverage checks and independent historical validation remain open.

## 9. Performance / quality
- Type check, lint, five tests and build: passed.
- User screenshot: 60 FPS in the full-region view at 17x; another shows 60 FPS at 10x. These are momentary readings, not a sustained benchmark.
- Modern overview: 513 x 889 samples; core: 257 x 257 samples. The north-up comparison is qualitative.
- Preview: `SPRINT-05-terrain-preview.png` combines five automated orbit screenshots with a cropped user comparison screenshot. The interface was temporarily hidden for the orbit captures; it was restored afterwards.

## 10. Recommendation
- Sprint 05 is closed with the limitations above; the user approved starting Sprint 06.
- First proposed Sprint 06 task: plan region/chunk boundaries and terrain loading, retaining the current prototype as an overview.
