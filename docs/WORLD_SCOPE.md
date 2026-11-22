# World Scope

## Locked
- Sector: Central Suez Canal Sector — Ismailia, Great Bitter Lake, Deversoir.
- Structure: one large world partitioned into regions and historically staged experiences.
- Perspective: Egyptian-side educational; the player is an Egyptian soldier.

## Provisional (defined in Sprint 1, to be drawn in QGIS in Sprint 2)
- Provisional extent (descriptive, no invented coordinates): the Central Suez Canal Sector from the Ismailia area in the north, along the canal axis southward past Deversoir, to the northern shore of the Great Bitter Lake; both east and west banks included. Named anchors: Ismailia, Deversoir, Great Bitter Lake (locked decisions; geography is modern reference until georeferenced).
- Playable boundary polygon: **not yet drawn — to be digitised in QGIS in Sprint 2 and reviewed before locking.**
- Canal axis, east/west banks, key locations: to be marked in QGIS (Sprint 2), sourced per `HISTORICAL_SOURCES.md`. Operational-map content (SRC-001/SRC-002) is overview-level only and must not be used to derive exact placements.

## Coordinate conventions
- GIS CRS: **EPSG:32636 (WGS 84 / UTM zone 36N) — confirmed in Sprint 2**; set as project CRS in `research/qgis/october-73.qgs`. Relative paths are used in the project file.
- Game units: 1 unit = 1 meter (finalised in Sprint 6).

## Out of scope for MVP
Combat, multiplayer, backend/database, accounts, complex AI.
