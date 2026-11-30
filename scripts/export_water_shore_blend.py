"""Prepare an approximate shoreline blend inside the existing water polygons."""

import json
from pathlib import Path

from export_water_surfaces import load_geometries

import numpy as np
import shapely
from shapely.geometry import LineString, box, shape

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "public" / "assets" / "terrain"
BLEND_METRES = 30
TILE_METRES = 5000


def water_boundary():
    water = load_geometries("gulf_of_suez_water_modern.geojson")
    water += load_geometries("canal_lakes_modern_reference.geojson")
    water += load_geometries("little_bitter_lake_modern.geojson")
    water += [geometry.Buffer(156.5) for geometry in load_geometries("suez_canal_full_modern_reference.geojson")]
    merged = water[0]
    for geometry in water[1:]:
        merged = merged.Union(geometry)
    merged = merged.SimplifyPreserveTopology(10)
    return shapely.from_wkb(bytes(merged.ExportToWkb())).boundary


def polygon_parts(geometry):
    if geometry.is_empty:
        return []
    if geometry.geom_type == "Polygon":
        return [geometry]
    if geometry.geom_type in ("MultiPolygon", "GeometryCollection"):
        return [part for child in geometry.geoms for part in polygon_parts(child)]
    if geometry.area == 0:
        return []
    raise ValueError(f"Unexpected geometry: {geometry.geom_type}")


def lines(geometry):
    if geometry.geom_type in ("LineString", "LinearRing"):
        coords = list(geometry.coords)
        return [LineString([a, b]) for a, b in zip(coords, coords[1:]) if a != b]
    return [segment for child in geometry.geoms for segment in lines(child)]


def tile_parts(geometry):
    west, south, east, north = geometry.bounds
    for x in range(int(west // TILE_METRES), int(east // TILE_METRES) + 1):
        for y in range(int(south // TILE_METRES), int(north // TILE_METRES) + 1):
            tile = box(x * TILE_METRES, y * TILE_METRES, (x + 1) * TILE_METRES, (y + 1) * TILE_METRES)
            for polygon in polygon_parts(geometry.intersection(tile)):
                yield polygon


def export(name, boundary, tree):
    source = json.loads((OUTPUT / f"water_surface_{name}.json").read_text(encoding="utf-8"))
    if source["crs"] != "EPSG:32636":
        raise ValueError(f"Unexpected water CRS for {name}")
    water = shapely.union_all([shape({"type": "Polygon", "coordinates": polygon}) for polygon in source["polygons"]])
    if water.is_empty or not water.is_valid:
        raise ValueError(f"Invalid water geometry for {name}")

    band = water.intersection(boundary.buffer(BLEND_METRES, quad_segs=4))
    core = water.difference(band)
    if not band.is_valid or not core.is_valid:
        raise ValueError(f"Invalid shoreline geometry for {name}")

    polygons = []
    blend = []
    for part in (core, band):
        for polygon in tile_parts(part):
            rings = [polygon.exterior, *polygon.interiors]
            polygon_coords = []
            polygon_blend = []
            for ring in rings:
                coordinates = list(ring.coords)
                polygon_coords.append([[round(x, 6), round(y, 6)] for x, y in coordinates])
                points = shapely.points(np.array(coordinates))
                indices, distances = tree.query_nearest(points, return_distance=True, all_matches=False)
                if indices.shape != (2, len(points)) or not np.array_equal(indices[0], np.arange(len(points))):
                    raise ValueError(f"Cannot calculate shoreline distances for {name}")
                polygon_blend.append([round(min(float(distance) / BLEND_METRES, 1), 5) for distance in distances])
            polygons.append(polygon_coords)
            blend.append(polygon_blend)

    rounded = [shape({"type": "Polygon", "coordinates": polygon}) for polygon in polygons]
    if not rounded or any(not polygon.is_valid for polygon in rounded):
        raise ValueError(f"Invalid rounded shoreline geometry for {name}")
    combined = shapely.union_all(rounded)
    tolerance = water.area * 1e-8
    if (water.symmetric_difference(combined).area > tolerance or
            abs(sum(polygon.area for polygon in rounded) - combined.area) > tolerance):
        raise ValueError(f"Shoreline geometry changes water coverage for {name}")

    output = OUTPUT / f"water_shore_blend_{name}.json"
    output.write_text(json.dumps({"crs": source["crs"], "polygons": polygons, "shoreBlend": blend}, separators=(",", ":")), encoding="utf-8")
    print(f"{name}: {len(polygons)} polygons, {output.stat().st_size} bytes")


def main():
    for name in ("overview", "central"):
        output = OUTPUT / f"water_shore_blend_{name}.json"
        if output.exists():
            raise FileExistsError(f"Refusing to overwrite {output}")
    boundary = water_boundary()
    tree = shapely.STRtree(lines(boundary))
    for name in ("overview", "central"):
        export(name, boundary, tree)


if __name__ == "__main__":
    main()
