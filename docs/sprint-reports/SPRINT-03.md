# Sprint 03 Report — Elevation Data Acquisition and Terrain Analysis

## 1. Summary
- Sprint goal: prepare a modern elevation reference and derive basic terrain-analysis layers for the expanded Central Suez study area.
- Actual hours: Not tracked across the user's QGIS work and multiple assistant sessions.
- Overall status: Complete, with modern-reference limitations recorded.

## 2. Work status
| Task | Status | Evidence | Notes |
|---|---|---|---|
| Acquire and document Copernicus GLO-30 elevation data | Done | `research/qgis/copernicus_dem_glo30_N30_E032.tif`; `research/source-metadata/copernicus-dem-glo30-N30-E032.md` | 30 m DSM; modern surface data, not a reconstruction of 1973 terrain. |
| Clip and reproject the DEM for the study area | Done | `research/qgis/central_suez_dem_expanded_clipped.tif`; `research/qgis/central_suez_dem_utm36n.tif` | User-generated QGIS outputs; projected analysis grid is EPSG:32636 at approximately 28.735 m per pixel. |
| Create a hillshade | Done | `research/qgis/central_suez_hillshade.tif`; `research/qgis/october-73.qgs` | Generated in QGIS and retained as a terrain-visualization layer. |
| Derive slope | Done | `research/qgis/central_suez_slope_degrees.tif` | Float32 GeoTIFF, 1951 x 2165, EPSG:32636, NoData -9994; valid range 0–46.31 degrees. |
| Derive and display aspect | Done | `research/qgis/central_suez_aspect_degrees.tif`; QGIS screenshot dated 2026-11-23 | Float32 GeoTIFF, 1951 x 2165, EPSG:32636, NoData -9994; valid range 0–359.9998 degrees. User applied a cyclic color ramp; the saved project has the layer visible. |
| Record source and interpretation limits | Done | `docs/WORLD_SCOPE.md`; `research/source-metadata/copernicus-dem-glo30-N30-E032.md` | Slope and aspect are modern terrain context only. |

## 3. Files changed
- Created:
  - `docs/sprint-reports/SPRINT-03.md`
- Modified:
  - `docs/WORLD_SCOPE.md`
  - `research/source-metadata/copernicus-dem-glo30-N30-E032.md`
  - `research/qgis/october-73.qgs` (user-saved project containing the aspect layer)
- Local raster outputs, ignored by Git:
  - `research/qgis/central_suez_dem_expanded_clipped.tif`
  - `research/qgis/central_suez_dem_utm36n.tif`
  - `research/qgis/central_suez_hillshade.tif`
  - `research/qgis/central_suez_slope_degrees.tif`
  - `research/qgis/central_suez_aspect_degrees.tif`
- Removed: none.

## 4. Tests executed
| Test | Command / exact steps | Expected | Actual | Pass/Fail |
|---|---|---|---|---|
| Slope and aspect GeoTIFF validation | Python validation of raster tags, values, and dimensions | Float32 TIFFs in EPSG:32636; matching 1951 x 2165 grids; NoData -9994; valid output ranges | Both passed. Slope: 0–46.3064 degrees. Aspect: 0–359.9998 degrees. Pixel size: approximately 28.735 m. | Pass |
| Saved QGIS project validation | Parse `research/qgis/october-73.qgs` and resolve slope/aspect data sources | Valid project XML, existing relative raster paths, aspect layer visible | XML parsed; both paths resolve; aspect is checked and slope is unchecked. | Pass |
| QGIS visual inspection | User-provided QGIS screenshot, 2026-11-23 | Aspect raster renders with the intended directional color variation | Colored aspect raster is visible with vector context above it. | Pass |
| Application build / tests | Not run | Needed only for application-code changes | No application source code changed. | N/A |

## 5. Manual test instructions for the user
1. Open `research/qgis/october-73.qgs`.
2. Confirm the aspect layer renders over the modern basemap and the key-location/canal overlays remain visible.
3. Toggle slope and hillshade as needed to compare terrain products; save the project with Ctrl+S after any changes.
4. No additional screenshot is required; the aspect display has already been checked in the user's screenshot.
5. If a layer is missing, capture the QGIS missing-layer message and the Layers panel.

## 6. Historical and licensing review
- New historical claims: none.
- Approximate reconstructions: existing map footprints and modern canal references remain provisional and are not changed by terrain analysis.
- Modern-only references: the Copernicus GLO-30 DSM and derived hillshade, slope, and aspect layers.
- Licensing: source and Copernicus DEM licence notes are recorded in `research/source-metadata/copernicus-dem-glo30-N30-E032.md`; follow the licence conditions if redistributing the elevation data.

## 7. Blockers and risks
- Blocker: none for the modern terrain-analysis work.
- Historical-map georeferencing remains deferred from Sprint 2; its existing control points have unknown provenance and large residuals. Do not use the historical overlay for exact 1973 positions.
- Risk: the DSM includes buildings and vegetation and reflects 2011–2015 acquisitions. Derived analysis does not establish 1973 ground conditions, shoreline, canal depth, or military earthworks.
- Safe workaround: use these layers only for present-day visual context and keep them explicitly separate from historical evidence.

## 8. Deferred work
- Item: validate historical-map georeferencing.
- Reason: control-point provenance is unknown and displayed residuals are large, with no independent checkpoints.
- Proposed sprint: only revisit with reliable, independently checked control locations.
- Item: terrain refinement for a game-ready pipeline.
- Reason: this sprint produced GIS analysis outputs, not a cleaned bare-earth or historically reconstructed terrain model.
- Proposed sprint: 05–07, subject to the Master Plan and evidence availability.

## 9. Performance / quality
- Build: not run; no application code changed.
- Type check: not run; no application code changed.
- Lint: not run; no application code changed.
- Tests: GeoTIFF metadata/value checks and QGIS project XML/path validation passed.
- FPS/frame time: not measured; no game-scene changes.
- Memory / loading notes: source and derived GeoTIFFs are local and excluded from Git.

## 10. Recommendation
- Ready for next sprint? Yes; the user approved closing Sprint 3 and starting Sprint 4.
- Exact reason: the modern elevation reference, hillshade, slope, and aspect outputs are prepared, documented, and checked in the saved QGIS project.
- First task proposed for the next sprint: identify and document suitable dated, licensed imagery/reference sources for historical imagery and current-reference comparison, keeping modern imagery distinct from 1973 evidence.
