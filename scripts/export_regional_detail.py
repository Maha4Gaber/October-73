"""Export modern, tiled terrain samples for the browser's regional detail preview."""

import hashlib
import os
from pathlib import Path

import numpy as np
from osgeo import gdal

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "research" / "qgis" / "sinai_canal_gulf_dem_utm36n.vrt"
OUTPUT = ROOT / "public" / "assets" / "terrain" / "regional_detail.f32"
TEMP = OUTPUT.with_suffix(".f32.tmp")

OVERVIEW_WIDTH = 513
OVERVIEW_HEIGHT = 889
SPACING_X = 567.8362573099415
SPACING_Z = 566.8616422947131
WEST = 393530.85878844105
NORTH = 3500045.0139830206
SCALE = 10
TILE_CELLS_X = 16
TILE_CELLS_Z = 24
NO_DATA = -9999.0


def main():
    gdal.UseExceptions()
    if OUTPUT.exists() or TEMP.exists():
        raise FileExistsError("Output or temporary file already exists; do not overwrite it.")
    source = gdal.Open(str(SOURCE), gdal.GA_ReadOnly)
    if source is None:
        raise RuntimeError(f"Unable to open {SOURCE}")

    width = (OVERVIEW_WIDTH - 1) * SCALE + 1
    height = (OVERVIEW_HEIGHT - 1) * SCALE + 1
    dx = SPACING_X / SCALE
    dz = SPACING_Z / SCALE
    west = WEST - dx / 2
    north = NORTH + dz / 2
    raster = gdal.Warp(
        "", source, format="MEM", dstSRS="EPSG:32636",
        outputBounds=(west, north - height * dz, west + width * dx, north),
        width=width, height=height, resampleAlg="average",
        srcNodata=NO_DATA, dstNodata=NO_DATA, outputType=gdal.GDT_Float32,
    )
    if raster is None:
        raise RuntimeError("Unable to create regional detail grid.")
    tile_width = TILE_CELLS_X * SCALE + 1
    tile_height = TILE_CELLS_Z * SCALE + 1
    columns = (OVERVIEW_WIDTH - 1) // TILE_CELLS_X
    rows = (OVERVIEW_HEIGHT - 1) // TILE_CELLS_Z
    digest = hashlib.sha256()
    valid_count = 0
    temp_created = False
    try:
        with TEMP.open("xb") as output:
            temp_created = True
            for row in range(rows):
                for column in range(columns):
                    tile = raster.ReadAsArray(
                        column * TILE_CELLS_X * SCALE,
                        row * TILE_CELLS_Z * SCALE,
                        tile_width, tile_height,
                    )
                    if tile is None or tile.shape != (tile_height, tile_width) or not np.isfinite(tile).all():
                        raise RuntimeError(f"Invalid tile at row {row}, column {column}.")
                    valid_count += int(np.count_nonzero(tile != NO_DATA))
                    data = np.asarray(tile, dtype="<f4").tobytes(order="C")
                    output.write(data)
                    digest.update(data)
        if valid_count == 0:
            raise RuntimeError("The export contains no valid elevation samples.")
        expected = rows * columns * tile_width * tile_height * 4
        if TEMP.stat().st_size != expected:
            raise RuntimeError("Unexpected export size.")
        os.rename(TEMP, OUTPUT)
    except Exception:
        if temp_created and TEMP.exists():
            TEMP.unlink()
        raise
    print(f"Tiles: {rows} x {columns}; tile: {tile_width} x {tile_height} samples")
    print(f"Bytes: {expected}; valid samples including shared borders: {valid_count}")
    print(f"SHA-256: {digest.hexdigest()}")


if __name__ == "__main__":
    main()
