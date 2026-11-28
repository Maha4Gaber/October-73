# Source metadata — Copernicus DEM GLO-30, N30 E032

| Field | Value |
|---|---|
| Local file | `research/qgis/copernicus_dem_glo30_N30_E032.tif` (not in Git; GeoTIFF files are ignored) |
| Product | Copernicus DEM GLO-30, tile N30 E032, 2021 release |
| Publisher / distributor | European Space Agency / Copernicus Programme; cloud-optimized GeoTIFF distributed by Sinergise on AWS |
| Source register ID | DATA-001 (`docs/HISTORICAL_SOURCES.md`) |
| Downloaded from | https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_N30_00_E032_00_DEM/Copernicus_DSM_COG_10_N30_00_E032_00_DEM.tif |
| Download date | 2026-11-23 |
| Format | Cloud-optimized GeoTIFF; 3600 x 3600 Float32; 1 arc-second; EPSG:4326 horizontal coordinates; elevations in metres referenced to EGM2008 |
| Coverage | 32°E–33°E, 30°N–31°N; covers the expanded map footprint |
| Licence | Copernicus DEM licence: https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM |
| File size | 46,774,078 bytes |
| SHA-256 | `624a6d62e87ea02b718efab427859914115f1ad82aaa40eea62705fd9dcc9f5f` |
| Derived slope layer | `research/qgis/central_suez_slope_degrees.tif` (local, ignored by Git) |
| Derived aspect layer | `research/qgis/central_suez_aspect_degrees.tif` (local, ignored by Git) |

## Use and limitations

- This is a digital surface model (DSM), not a bare-earth terrain model; buildings and vegetation may affect elevations.
- The source surface represents radar acquisitions from 2011–2015. It is modern terrain context only, not evidence of 1973 ground conditions, vegetation, buildings, or military earthworks.
- The map footprint is a subset of this one-degree tile. Clip to the expanded map polygon in QGIS if a smaller project raster is needed.
- The derived slope layer uses centered differences on the reprojected 28.735 m grid; slope values are in degrees. Cells without valid center-and-neighbour elevations are marked NoData.
- The derived aspect layer uses the same grid and reports downslope direction clockwise from north in degrees; cells with slope below 0.1 degrees and cells without valid neighbours are NoData.
- If redistributing the DEM, follow the Copernicus DEM licence conditions, including its required liability notice.

## Sprint 5 Central Suez prototype

- Derived file: `public/assets/terrain/central_suez_prototype.f32`, 264,196 bytes, SHA-256 `68133c55936acac5243355746caed01e0297846f16366f0f2a6f54e87a0494f0`. This is a local prototype, not the full planned world.
- Source: `research/qgis/central_suez_dem_utm36n.tif`, EPSG:32636, pixel offset (719, 826), window 512 x 512 pixels. GDAL Translate resampled that window to 257 x 257 Float32 samples using `average`, followed by row-major little-endian float32 export. The source and derived data are modern DSM, not historical ground or bathymetry.
- Output geotransform: `(433791.3688232855, 57.246382419094786, 0, 3366132.470635714, 0, -57.246382419094786)`. Pixel centres span easting 433819.9920144951 to 448475.0659137833 m and northing 3351448.7735452163 to 3366103.8474445045 m. The mesh spans 14,655.0738992882 m between extreme centres.
- Rows run north to south, columns west to east. Three.js uses metres, X east, Z south, and Y elevation; the grid is centred horizontally. The viewport defaults to 10x vertical exaggeration and provides a control for 1x to 30x. Its uniform sand colour and lighting are illustrative, not imagery or a water mask.
- Separate north-up reference: `public/assets/terrain/central_suez_hillshade_reference.png`, 257 x 257 pixels, SHA-256 `a4d0b5aea43088062ee43c0d8ae1de6f99632efc5af1d422dea273e21e5f1ea3`. GDAL 3.13.3 averaged the same 512 x 512 window of `central_suez_hillshade.tif` to the height grid dimensions and geotransform recorded above; its PNG transparency represents hillshade NoData 0, although all 66,049 reference samples in this window are valid. The transform is recorded here rather than embedded in the PNG. The hillshade was computed before resampling, so its appearance is not an exact match for the exaggerated mesh. Visual comparison remains unverified.
- A user screenshot on 2026-11-27 shows the prototype rendering non-flat relief in a browser at 26x vertical exaggeration, with the displayed FPS at 60. This is a single observed reading, not a sustained performance benchmark. The user subsequently confirmed testing a full 360-degree rotation.
- Attribution for adapted data: produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.
- Liability notice: The organisations in charge of the Copernicus programme by law or by delegation do not incur any liability for any use of the Copernicus WorldDEM-30.
- Licence and attribution: [Copernicus DEM product page](https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM); [GLO-30 licence](https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_N22_00_E108_00_DEM/INFO/eula_F.pdf). Review the full licence before public distribution.
