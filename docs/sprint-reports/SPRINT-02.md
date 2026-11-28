# Sprint 02 Report — GIS Foundation and Georeferencing

## 1. Summary
- Sprint goal: establish the QGIS spatial foundation, prepare modern-reference geography, and assess historical-map georeferencing.
- Actual hours: Not tracked across the user’s QGIS work and multiple assistant sessions.
- Overall status: Partial; approved to proceed with georeferencing explicitly deferred.

## 2. Work status
| Task | Status | Evidence | Notes |
|---|---|---|---|
| Set and verify the QGIS project CRS | Done | `research/qgis/october-73.qgs`; screenshot; project XML check | EPSG:32636. The project uses relative raster paths, and all referenced raster files were present at the checked paths. |
| Prepare the inner modern-reference sector | Done | `research/qgis/central_suez_sector_boundary.geojson`, `suez_canal_axis_modern.geojson`, `key_locations_modern.geojson` | Provisional geometry only; the historic scan does not establish 1973 positions. |
| Add schematic canal guides | Done | `research/qgis/canal_bank_guides_schematic.geojson` | Nominal offsets based on the SCA’s general modern water-surface width. Not surveyed bank edges; lake reaches are omitted. |
| Prepare a larger outer map footprint | Done | `research/qgis/central_suez_expanded_map_extent.geojson`; `suez_canal_axis_extended_to_great_bitter_south.geojson` | Provisional outer/background extent. The original inner area remains separate. |
| Add modern elevation context | Done | `research/qgis/copernicus_dem_glo30_N30_E032.tif`; source metadata file | Copernicus GLO-30 surface model, not historical ground truth. The user clipped it to the outer extent, reprojected it to EPSG:32636, and generated a hillshade in QGIS. |
| Finalize terrain symbology | Partial | User-provided QGIS screenshot, 2026-11-23 | Hillshade is visible, but the elevation layer still displays an unsuitable magenta/blue ramp and needs styling. |
| Validate the historical map georeferencing | Blocked / deferred | `research/historical-maps/ArabIsraeli12a-01.jpg.points`; Georeferencer screenshot | Five pre-existing control points; residuals shown as 44.12–179.51 pixels. Their author is unknown, and no independent checkpoints were assessed. Do not use the overlay for exact 1973 positions. |

## 3. Files changed
- Created:
  - `docs/sprint-reports/SPRINT-02.md`
  - `research/qgis/canal_bank_guides_schematic.geojson`
  - `research/qgis/central_suez_expanded_map_extent.geojson`
  - `research/qgis/suez_canal_axis_extended_to_great_bitter_south.geojson`
  - `research/source-metadata/copernicus-dem-glo30-N30-E032.md`
- Modified:
  - `docs/HISTORICAL_SOURCES.md`
  - `docs/WORLD_SCOPE.md`
  - `research/qgis/central_suez_sector_boundary.geojson`
  - `research/qgis/key_locations_modern.geojson`
  - `research/qgis/suez_canal_axis_modern.geojson`
  - `research/source-metadata/ArabIsraeli12a-01.md`
- User-generated local raster outputs (ignored by Git):
  - `research/qgis/copernicus_dem_glo30_N30_E032.tif`
  - `research/qgis/central_suez_dem_expanded_clipped.tif`
  - `research/qgis/central_suez_dem_utm36n.tif`
  - `research/qgis/central_suez_hillshade.tif`
- Removed: none.

## 4. Tests executed
| Test | Command / exact steps | Expected | Actual | Pass/Fail |
|---|---|---|---|---|
| GeoJSON structure and geometry checks | Python/Pylance validation of the six project GeoJSON files | Valid FeatureCollections; closed corridor ring; no outer-ring self-intersections; lake extent and inner core within the expanded footprint | Checks passed | Pass |
| Copernicus source tile validation | Inspect downloaded GeoTIFF signature, tags, and raster dimensions | Valid 3600 x 3600 EPSG:4326 tile covering 32–33°E, 30–31°N | Checks passed; tile is 46,774,078 bytes | Pass |
| Derived raster validation | Inspect user-generated clipped, reprojected, and hillshade GeoTIFF metadata | Clipped raster exists; projected DEM and hillshade use EPSG:32636 and matching dimensions | Clipped: 2088 x 2011; projected DEM and hillshade: 1951 x 2165; files present | Pass |
| Saved QGIS project validation | Parse `research/qgis/october-73.qgs` and check its CRS and raster sources | EPSG:32636; referenced local raster paths exist | EPSG:32636; all checked raster paths exist | Pass |
| Application build / tests | Not run | Required only for code changes | No application source code changed | N/A |

## 5. Manual test instructions for the user
1. Open `research/qgis/october-73.qgs`.
2. Confirm the outer map, inner sector, extended axis, clipped/projected DEM, and hillshade load without missing-layer warnings.
3. Keep the historical `ArabIsraeli12a-01` output layer off; keep the original GCP file unchanged.
4. Adjust the DEM color ramp and hillshade opacity for a readable map, then save with Ctrl+S.
5. Capture a screenshot of the saved map and, if georeferencing is revisited, the Georeferencer GCP table.

## 6. Historical and licensing review
- New historical claims: none.
- Approximate reconstructions: the provisional map corridors and schematic canal guides; not survey geometry or historical shoreline.
- Modern-only references: OpenStreetMap canal axis and locations; Copernicus GLO-30 surface model.
- New assets and license/attribution: Copernicus DEM GLO-30 under its Copernicus DEM licence; OSM attribution retained. The USMA campaign map remains reference-only; redistribution or in-game use requires permission.

## 7. Blockers and risks
- Blocker: historical-map georeferencing is not validated. Five pre-existing GCPs have large displayed residuals and no independent checkpoints.
- What is needed from the user: decide whether to defer the historical overlay as unvalidated or continue a careful georeferencing review when reliable, independently checked control locations are available.
- Safe workaround: keep the overlay off and use modern references only for orientation; do not edit or overwrite the existing points file.
- Risk: the outer footprint and terrain are modern, approximate references; neither establishes 1973 terrain or positions.

## 8. Deferred work
- Item: review and validate the historical map georeferencing.
- Reason: current GCP provenance is unknown, residuals are large, and there are no independent checkpoints.
- Proposed sprint: Sprint 2 follow-up, if reliable control/check points are established; otherwise retain the overlay as an explicitly unvalidated reference.
- Item: finalize terrain color ramp and hillshade blend.
- Reason: current QGIS screenshot shows an overly saturated ramp.
- Proposed sprint: Sprint 2 follow-up.

## 9. Performance / quality
- Build: not run; no code changes.
- Type check: not run; no code changes.
- Lint: not run; no code changes.
- Tests: geospatial file and saved-project checks are listed above.
- FPS/frame time: not measured.
- Memory / loading notes: one full one-degree Copernicus GLO-30 tile is stored locally and ignored by Git; derived rasters are also local.

## 10. Recommendation
- Ready for next sprint? Yes, with historical georeferencing explicitly deferred by user approval on 2026-11-23.
- Exact reason: the modern-reference GIS foundation and terrain inputs are in place; the historical overlay remains unvalidated and must not be used for exact 1973 positions.
- First task proposed for the next sprint: derive terrain-analysis layers from the prepared modern DEM, keeping historical data clearly separate.
