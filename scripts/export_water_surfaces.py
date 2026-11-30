"""Export modern, approximate water polygons for the two terrain previews."""

import json
from pathlib import Path

from osgeo import ogr, osr

ogr.UseExceptions()

ROOT = Path(__file__).resolve().parents[1]
SOURCES = ROOT / "research" / "qgis"
OUTPUT = ROOT / "public" / "assets" / "terrain"


def project_geometry(geometry):
    source = osr.SpatialReference()
    source.ImportFromEPSG(4326)
    source.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
    target = osr.SpatialReference()
    target.ImportFromEPSG(32636)
    target.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
    projected = geometry.Clone()
    projected.Transform(osr.CoordinateTransformation(source, target))
    return projected


def load_geometries(filename):
    dataset = ogr.Open(str(SOURCES / filename))
    if dataset is None:
        raise RuntimeError(f"Cannot open {filename}")
    return [project_geometry(feature.GetGeometryRef()) for feature in dataset.GetLayer()]


def rectangle(west, south, east, north):
    ring = ogr.Geometry(ogr.wkbLinearRing)
    for x, y in ((west, south), (east, south), (east, north), (west, north), (west, south)):
        ring.AddPoint_2D(x, y)
    polygon = ogr.Geometry(ogr.wkbPolygon)
    polygon.AddGeometry(ring)
    return polygon


def polygons(geometry):
    if geometry.IsEmpty():
        return []
    if geometry.GetGeometryName() == "POLYGON":
        return [[
            [[round(ring.GetX(i), 2), round(ring.GetY(i), 2)] for i in range(ring.GetPointCount())]
            for ring in geometry
        ]]
    if geometry.GetGeometryName() in ("MULTIPOLYGON", "GEOMETRYCOLLECTION"):
        return [polygon for child in geometry for polygon in polygons(child)]
    raise RuntimeError(f"Unexpected water geometry: {geometry.GetGeometryName()}")


def main():
    views = {
        "overview": (393530.8587884411, 2996671.875624627, 684263.0225311309, 3500045.0139830206),
        "central": (433819.9920144951, 3351448.7735452163, 448475.0659137833, 3366103.8474445045),
    }
    for name in views:
        output = OUTPUT / f"water_surface_{name}.json"
        if output.exists():
            raise FileExistsError(f"Refusing to overwrite {output}")

    water = load_geometries("gulf_of_suez_water_modern.geojson")
    water += load_geometries("canal_lakes_modern_reference.geojson")
    water += load_geometries("little_bitter_lake_modern.geojson")
    water += [geometry.Buffer(156.5) for geometry in load_geometries("suez_canal_full_modern_reference.geojson")]

    merged = water[0]
    for geometry in water[1:]:
        merged = merged.Union(geometry)
    merged = merged.SimplifyPreserveTopology(10)
    boundary = load_geometries("sinai_canal_gulf_world_boundary.geojson")[0]
    merged = merged.Intersection(boundary)
    if not merged.IsValid():
        raise RuntimeError("The clipped water geometry is invalid")

    for name, bounds in views.items():
        output = OUTPUT / f"water_surface_{name}.json"
        clipped = merged.Intersection(rectangle(*bounds))
        if not clipped.IsValid():
            raise RuntimeError(f"Invalid water geometry for {name}")
        result = {"crs": "EPSG:32636", "polygons": polygons(clipped)}
        if not result["polygons"]:
            raise RuntimeError(f"No water geometry for {name}")
        for polygon in result["polygons"]:
            rounded = ogr.CreateGeometryFromJson(json.dumps({"type": "Polygon", "coordinates": polygon}))
            if not rounded.IsValid():
                raise RuntimeError(f"Rounded water geometry is invalid for {name}")
        output.write_text(json.dumps(result, separators=(",", ":")), encoding="utf-8")
        print(f"{name}: {len(result['polygons'])} polygons, {output.stat().st_size} bytes")


if __name__ == "__main__":
    main()
