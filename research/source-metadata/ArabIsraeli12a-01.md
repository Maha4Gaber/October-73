# Source metadata — ArabIsraeli12a-01.jpg

| Field | Value |
|---|---|
| Local file | `research/historical-maps/ArabIsraeli12a-01.jpg` (NOT in Git — reprint permission required) |
| Title | Suez Canal Area, 1973 — Campaign in Sinai; Egyptian Crossing/Reinforcement Phase 1, Israeli Counterattacks, 6–13 October 1973 (Map 12a) |
| Creator / publisher | USMA Department of History, Digital History Center |
| Source register ID | SRC-001 (`docs/HISTORICAL_SOURCES.md`) |
| Downloaded from | https://dhc.westpoint.edu/atlases/ (Arab-Israeli Wars atlas) |
| Download date | 2026-11-22 (by user, browser) |
| Format | JPEG, 300 dpi export per DHC |
| Licence / use | Courtesy USMA Department of History. **Reprint/redistribution requires permission** (DHC contact). Study/reference use only; never shown in-game without permission. |
| Evidence class | Secondary (campaign atlas); operational overview |

## Content notes (from visual inspection, 2026-11-22)
- Coverage: whole canal front, Port Said (N) to Suez (S); Mediterranean Sea at top; includes Ismailia and the Great Bitter Lake mid-map.
- Cartography: scale-of-miles bar; elevation tinting in feet (0–1000–2000–over); unit symbols for Egyptian (red) and Israeli (blue) formations; dated movement arrows (6–13 Oct).
- Scale/precision: small-scale theatre overview, not a survey. **Not suitable for precise placement of terrain, structures, or unit positions.**
- Georeferencing: the on-disk `ArabIsraeli12a-01.jpg.points` checked on 2026-11-23 contains five enabled control points that were already present; their author is unknown. The QGIS Georeferencer table screenshot on 2026-11-23 labels residuals in pixels and shows values from 44.12 to 179.51 px. These are large fitted-point residuals, not independent accuracy checks. The file declares EPSG:32636, and its map-coordinate magnitudes are plausible for UTM zone 36N in Egypt; this does not verify the point matches, transformation, or output alignment. The active QGIS project may contain unsaved edits, so these notes describe only the on-disk points file and the provided screenshot.
- An earlier estimate of ±1–3 km accuracy for the original estimated points was unsupported. A preliminary affine fit to those original points produced residuals of roughly 1–3 km; fitted-point residuals are not independent accuracy measurements and cannot establish an error bound. No independent checkpoint assessment has been recorded.
- The output is experimental only. Review matching features, CRS, transformation, independent checkpoints, and alignment before using the overlay; retain it locally, not as evidence of exact 1973 positions. Do not edit or replace the user's points file without permission.
