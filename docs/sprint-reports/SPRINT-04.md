# Sprint 04 Report — Historical imagery and current-reference comparison

## 1. Summary

- Goal: find and document usable dated historical imagery and compare selected references with current geography without treating modern features as historical evidence.
- Actual hours: not tracked.
- Status: **Partial; user approved closing Sprint 4 and starting Sprint 5 on 2026-11-27.** Ten pre-October 1973 scenes are preserved and displayed. At the user's request, no further imagery or comparison steps are being pursued now. A dated modern satellite image, a graphical side-by-side comparison board, full-resolution usable-coverage checks and independent alignment measurements remain pending.

## 2. Work status

| Task | Status | Evidence | Notes |
|---|---|---|---|
| Search Landsat MSS regional areas | Done | `research/notes/sprint-04-imagery-search.md`; four metadata exports in `research/satellite/` | Four broad 1972–1974 searches returned 58, 68, 62 and 59 records respectively. Results are not proof of usable coverage. |
| Preserve historical imagery and provenance | Done | Ten individual records in `research/source-metadata/landsat1-mss-*.md` | Original bundles and extracted contents are local and ignored by Git; all are Landsat 1 MSS from before October 1973. |
| Display historical images | Done | User QGIS screenshots; `research/qgis/october-73.qgs` | Ten false-colour VRTs were displayed; they depend on their local original TIFFs. |
| Compare with modern reference | Partial | User QGIS screenshots and search-log visual reviews | Canal and lake imagery was compared with the modern OSM canal reference, not with a dated modern satellite image. This is a visual orientation check, not an accuracy measurement. |
| Coverage and quality | Partial | Search log and `research/source-metadata/landsat1-mss-189040-19730509.md` | Coarse nonzero-B5 sampling and one scene's cloud flags were assessed; full-resolution multi-band coverage, clouds and alignment remain unverified. |
| Comparison board and review | Partial | Comparison summary below | A textual comparison with confidence notes is recorded here; a graphical board and dated modern imagery comparison were not completed. |

## 3. Comparison summary

| Area | Historical reference | Modern reference and observation | Confidence / limitation |
|---|---|---|---|
| Port Said | Landsat 1 MSS, 1973-05-09, path 189 row 038 | Modern OSM canal overlay broadly follows the visible main canal; no thick cloud was obvious in the reviewed view. | Qualitative only; local accuracy and clouds not independently validated. |
| Ismailia and Lake Timsah | Landsat 1 MSS, 1973-05-09, path 189 row 039 | Modern canal overlay broadly follows the main corridor; some modern branches do not match visible historical features. | Modern geography may have changed; the overlay cannot establish 1973 banks or precise alignment. |
| Great Bitter Lake to Suez | Displayed pre-October 1973 Landsat imagery | Modern canal reference follows the visible corridor broadly. | This is not a measured registration or historical reconstruction. |
| Western Gulf of Suez | Landsat 1 MSS, 1973-05-09, path 189 row 040 | Terrain is visible in the QGIS view. | QA cloud bit is set for 31.98% of non-fill, nonzero-B5 pixels within the scene and planning boundary, including water. Automated flags are estimates. |
| Eastern Sinai / Gulf of Aqaba | Landsat 1 MSS, 1973-06-30, path 187 row 040 | Viewed in QGIS; partial overlay inspection did not establish accuracy. | Product reports model RMSE 104.579 m; independent local alignment remains unverified. |
| Southern Sinai | Landsat 1 MSS, 1973-09-28, path 187 row 041 | QGIS rendering showed lines, particularly over water. | Effect on local usability remains to be assessed. |

All historical scenes predate the war; they do not prove October conditions. Output pixels are 60 m, with approximately 80 m nominal MSS ground resolution. Colours are false-colour displays. Modern OpenStreetMap and elevation layers are references only and are not dated 1973 observations.

## 4. Files and evidence

- Search and coverage: `research/notes/sprint-04-imagery-search.md`, `research/satellite/DATA_COVERAGE_PLAN.md`, four KML AOIs and their local exported metadata ZIPs.
- Source records: ten `research/source-metadata/landsat1-mss-*.md` files, one per downloaded product; archive hashes and scene dates are recorded there.
- Local image bundles, extracted bands and VRTs: matching product folders and TAR archives under `research/satellite/`; ignored by Git. Keep these files together when backing up.
- User-controlled project: `research/qgis/october-73.qgs`, saved by the user after adding layers and arranging the modern canal reference.
- Updated data-source register: `docs/HISTORICAL_SOURCES.md`.
- Additional expanded-boundary and modern terrain preparation is documented in `docs/WORLD_SCOPE.md` and the relevant source metadata.
- Removed: none as part of this report.

## 5. Checks performed

| Check | Method / result | Status |
|---|---|---|
| Bundles | Original downloads copied locally; archive and extracted member hashes checked. | Pass |
| VRTs | GDAL opened the created three-band displays and reported 60 m grids, EPSG:32636 and NoData 0; user screenshots showed each rendering in QGIS. | Pass for opening/display, not a quality certification |
| Saved project paths | Python XML parsing on 2026-11-27 found ten historical Landsat layers and all ten VRT paths existed. | Pass |
| Coarse geographic screen | GDAL sampled B5 at 300 m: all 1,023,791 sampled boundary cells had nonzero B5 in at least one of the ten scenes. | Preliminary only; includes water, mixes dates, and does not check every pixel, clouds or accuracy |
| `189040` cloud flags | Native-grid MSS QA_PIXEL bit 3 inside the boundary, excluding fill and zero B5: 694,717 of 2,172,400 pixels flagged. | Preliminary automated mask, not ground truth |
| Application build, lint and tests | Not run; no application code was changed. | N/A |

## 6. Historical and licensing review

- USGS Landsat products are public-domain records; acknowledge USGS as the source. Product-specific acquisition, sensor, cloud and geometric metadata are in the individual source records.
- Modern OpenStreetMap references require attribution to OpenStreetMap contributors under ODbL and must not be presented as historical evidence.
- The modern Copernicus DEM is a surface model, not 1973 terrain or bathymetry; retain the licence notices recorded in its metadata.
- The existing historical map georeferencing remains unvalidated; do not infer precise locations from its pre-existing GCPs.

## 7. Risks and deferred work

- A modern satellite image with a specific acquisition date and a graphical historical-versus-modern comparison board remain uncompleted; the user chose not to perform further comparison or download steps now.
- Historical scenes cover different dates and have clouds, striping or geometric uncertainty; broad sample coverage is not proof of usable coverage.
- All downloaded images are pre-October 1973. Search results do not prove no other October imagery exists.
- Further full-resolution QA, independent checkpoints, and local alignment checks remain necessary before using imagery for precise placements. No later sprint should treat this report as validating such placements.
- No new imagery is required for the user to review this partial report. Keep local source archives and derived VRTs backed up together.

## 8. Recommendation

The user approved closing Sprint 4 **as partial** and starting Sprint 5. The terrain pipeline prototype should use the existing modern DEM as a labelled modern reference and preserve the historical evidence limitations above.
