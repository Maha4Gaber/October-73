# Satellite and map data coverage plan

## Intended research coverage

Prepare data references for Port Said, the Suez Canal south through the Gulf of Suez, and Sinai. On 2026-11-27 the user replaced the earlier rectangular game-world selection with a request for a geographically shaped extent including Sinai, the canal, the Gulf of Suez and both shores, with approximately 40 km of western land. The original Central Suez sector remains the core. A replacement draft is in `research/qgis/sinai_canal_gulf_world_boundary.geojson`; detailed playable areas and supporting data remain to be prepared. `research/qgis/expanded_world_boundary.geojson` is the superseded rectangular draft.

The broad search areas intentionally overlap and include some surrounding land and water so that scene footprints near the edges are not missed. They are search aids, not exact geographic boundaries.

| AOI file | Intended coverage | Status |
|---|---|---|
| `aoi_01_port_said_suez_canal.kml` | Port Said, the canal corridor, Ismailia, Great Bitter Lake, and Suez; approximate bounds 31.70–33.20°E, 29.45–31.55°N | Searched in EarthExplorer; 58 MSS metadata records exported. Actual usable coverage still needs review. |
| `aoi_02_north_sinai.kml` | North Sinai, Mediterranean coast, and eastern border vicinity; approximate bounds 32.20–35.10°E, 29.55–31.55°N | Searched in EarthExplorer; 68 MSS metadata records exported. Actual usable coverage still needs review. |
| `aoi_03_south_sinai.kml` | South Sinai through the southern peninsula and Ras Mohammed vicinity; approximate bounds 32.45–35.10°E, 27.30–29.80°N | Searched in EarthExplorer; 62 MSS metadata records exported. Actual usable coverage still needs review. |
| `aoi_04_gulf_of_suez_south.kml` | Gulf of Suez south of Suez and western South Sinai; approximate bounds 31.90–34.05°E, 27.00–29.80°N | Expanded and searched on 2026-11-27; 59 MSS metadata records exported. Actual usable coverage still needs review. |
| `central_suez_search_aoi.kml` | Existing narrow core corridor | Retained for focused Central Suez searches |

## Data to catalogue

| Data | Intended use | Date / resolution | Current status and constraints |
|---|---|---|---|
| Landsat 1-5 MSS Collection 2 Level-1 | Historical image candidates close to 1973; broad landscape context only | Search October 1973 first; nominal MSS ground resolution 80 m, delivered at 60 m pixels | USGS EarthExplorer account is user-controlled. Search each AOI and inspect each footprint, date, cloud metadata, preview, and product size. A search result is not proof it covers the study area or is suitable evidence. |
| Landsat 1-5 MSS scenes from 1972-1974 | Dated historical comparisons if October 1973 has no useful coverage | 1972-1974; delivered MSS pixel size typically 60 m | Record exact acquisition dates and any coverage gaps. Do not silently substitute a different year for October 1973 evidence. |
| NARA KH-9 archival imagery | Potential higher-detail historical source | Collection dates overlap 1973; item dates and regional coverage unverified | Investigate finding aids only if Landsat coverage is inadequate. Verify item-level access and reuse terms before obtaining or using imagery. |
| Sentinel-2 L1C/L2A | Dated modern reference, clearly separated from historical evidence | July 2015 onward; selected visible bands at 10 m | Search a specific usable date per AOI. Sentinel data are free/open under the applicable terms; include the required modified-data notice when applicable. Do not represent it as 1973. |
| Copernicus DEM GLO-30 | Modern surface-relief reference | Approximately 30 m; DSM, not bare-earth terrain or bathymetry | 23 tiles have been assembled into a local VRT and on-demand terrain derivatives displayed in QGIS; detailed pixel-level coverage checks remain pending. See `research/source-metadata/copernicus-dem-expanded-world.md`. |
| OpenStreetMap | Modern geography and orientation | Current data | ODbL attribution required. Not historical evidence. |

## Acquisition and storage rules

1. Search the four broad AOIs separately in EarthExplorer to keep result counts manageable and identify edge overlaps.
2. Begin with October 1-31, 1973 for Landsat MSS. If a date search is used in EarthExplorer, confirm its end-date behavior; include November 1 only if the interface treats the end as exclusive.
3. Before downloading, inspect the acquisition date, sensor, cloud metadata, footprint intersection, preview, product category, file size, and source metadata.
4. Download only relevant candidates. Preserve the original archive package and metadata together; make processed derivatives separately.
5. Keep historical imagery, modern imagery, elevation, and modern vector references in separate folders/layer groups and label each by evidence class and date.
6. Large imagery and raster data remain outside normal Git history. Store source/processing/license metadata and a catalogue in the repository instead.

## Current preparation status

- Four broad regional KML search areas are prepared, with overlap between adjacent areas.
- The fourth search rectangle was expanded in place to cover western and southern gaps identified against the revised geographic world boundary. Search AOIs include surrounding areas and do not imply that imagery has been obtained.
- The original focused Central Suez KML is retained.
- One Landsat 1 MSS image, acquired 1973-05-09, was downloaded for the canal region. The original bundle, extracted bands and false-colour QGIS VRT are stored locally; the VRT renders in the user's QGIS screenshot. Detailed alignment and local cloud checks remain pending. See `research/source-metadata/landsat1-mss-189039-19730509.md`.
- A second Landsat 1 MSS image, acquired 1973-09-29, was downloaded for part of the North Sinai coast. Its bundle and false-colour VRT are stored locally; the VRT renders in a user QGIS screenshot, while local quality and alignment remain to be checked. See `research/source-metadata/landsat1-mss-188038-19730929.md`.
- An adjacent Landsat 1 MSS image from the same date was downloaded for part of central Sinai. Its bundle and false-colour VRT are stored locally; the VRT renders in a user QGIS screenshot, while local quality and alignment remain to be checked. See `research/source-metadata/landsat1-mss-188039-19730929.md`.
- A further adjacent image from the same date was downloaded for part of south Sinai and the Gulf of Suez. Its bundle and false-colour VRT are stored locally; the VRT renders in a user QGIS screenshot, while local quality and alignment remain to be checked. See `research/source-metadata/landsat1-mss-188040-19730929.md`.
- A Landsat 1 MSS image from 1973-09-28 was downloaded for the southern tip of Sinai and displayed in QGIS. Lines are visible, especially over water; local quality and alignment remain to be checked. See `research/source-metadata/landsat1-mss-187041-19730928.md`.
- An adjacent 1973-09-29 Landsat 1 MSS image was downloaded for part of the western Gulf of Suez shore. Its bundle and false-colour VRT are stored locally; the VRT renders in a user QGIS screenshot, while local quality and alignment remain to be checked. See `research/source-metadata/landsat1-mss-188041-19730929.md`.
- A 1973-05-09 Landsat 1 MSS image was downloaded for part of the western Gulf of Suez region. Its bundle and false-colour VRT are stored locally and the VRT renders in a user QGIS screenshot; reported scene cloud cover is 34%, and local quality and alignment remain to be checked. See `research/source-metadata/landsat1-mss-189040-19730509.md`.
- A 1973-06-30 Landsat 1 MSS image was downloaded for part of eastern Sinai and the Gulf of Aqaba. The bundle and false-colour VRT are stored locally, and the VRT renders in a user QGIS screenshot. Reported model RMSE is 104.579 m; local quality and alignment remain to be checked. See `research/source-metadata/landsat1-mss-187040-19730630.md`.
- A coarse 300 m sampling of nonzero B5 pixels from the eight downloaded scenes indicates approximately 99.4% of the planning-boundary cells have a value. The screen combines dates and includes water; it ignores clouds, other bands, quality flags and alignment. The largest remaining sampled gap is in eastern Sinai, with smaller northern gaps near Port Said. See `research/notes/sprint-04-imagery-search.md`; full-resolution usable coverage remains unverified.
- A ninth scene, from 1973-01-19, was downloaded to address the eastern gap identified by the earlier coarse screen. Its bundle and false-colour VRT are stored locally, and the VRT renders in a user QGIS screenshot; valid pixels, local quality and alignment remain to be checked. See `research/source-metadata/landsat1-mss-187039-19730119.md`.
- A 1973-05-09 scene was downloaded for the Port Said area. Its bundle and false-colour VRT are stored locally, and the VRT renders in a user QGIS screenshot; coverage of the northern gaps, local quality and alignment remain to be checked. See `research/source-metadata/landsat1-mss-189038-19730509.md`.
- The coarse 300 m B5 screen was repeated after adding both scenes: every sampled planning-boundary cell had a nonzero B5 value in at least one of the ten scenes. This combines dates and includes water; it is not a full-resolution or cloud, quality, alignment or usable-coverage assessment. See `research/notes/sprint-04-imagery-search.md`.
- The 23 one-degree Copernicus DEM tiles intersecting the expanded world planning extent have been assembled in a modern-reference VRT. This is not a finished game terrain or bathymetry; see `research/source-metadata/copernicus-dem-expanded-world.md`.
- EarthExplorer metadata for 58 first-region Landsat records is preserved locally as `landsat_mss_aoi01_1972_1974_metadata.zip`; see `research/notes/sprint-04-imagery-search.md` for search and candidate details.
- The October 1, 1973 LandsatLook scene is north of the core corridor and has not been selected for download.
