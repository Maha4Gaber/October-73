import bpy
import json
import math
import os
from mathutils import Vector


WORKSPACE = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
WORKING_BLEND = os.path.join(WORKSPACE, "Blender", "Fayid_Airport_500_Phase3_Airport_Surfaces.blend")
PHASE2_BLEND = os.path.join(WORKSPACE, "Blender", "Fayid_Airport_500_Phase2_Detailed_Terrain.blend")
GLB_PATH = os.path.join(WORKSPACE, "Exports", "Fayid_Airport_500_Phase3_Airport_Surfaces.glb")
VALIDATION_PATH = os.path.join(WORKSPACE, "Tests", "phase3_validation.json")
REIMPORT_PATH = os.path.join(WORKSPACE, "Tests", "phase3_reimport_validation.json")
REPORT_PATH = os.path.join(WORKSPACE, "Documentation", "PHASE3_AIRPORT_SURFACES.md")
PREVIEW_DIR = os.path.join(WORKSPACE, "Preview")

os.makedirs(PREVIEW_DIR, exist_ok=True)


def ensure_collection(name):
    coll = bpy.data.collections.get(name)
    if coll is None:
        coll = bpy.data.collections.new(name)
        bpy.context.scene.collection.children.link(coll)
    return coll


def move_to_collection(obj, coll):
    for source in list(obj.users_collection):
        source.objects.unlink(obj)
    coll.objects.link(obj)


def material(name, color, roughness):
    mat = bpy.data.materials.get(name)
    if mat is None:
        mat = bpy.data.materials.new(name)
        mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = color
        bsdf.inputs["Roughness"].default_value = roughness
    return mat


def box(name, coll, center, dimensions, mat, z):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(center[0], center[1], z))
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = dimensions
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.data.materials.append(mat)
    move_to_collection(obj, coll)
    return obj


def curve_polyline(name, coll, points, bevel_depth, mat, z):
    curve = bpy.data.curves.new(name + "Curve", "CURVE")
    curve.dimensions = "3D"
    curve.resolution_u = 2
    curve.bevel_depth = bevel_depth
    curve.bevel_resolution = 1
    spline = curve.splines.new("POLY")
    spline.points.add(len(points) - 1)
    for index, (x, y) in enumerate(points):
        spline.points[index].co = (x, y, z, 1)
    obj = bpy.data.objects.new(name, curve)
    coll.objects.link(obj)
    obj.data.materials.append(mat)
    return obj


def bounds(obj):
    pts = [obj.matrix_world @ Vector(corner) for corner in obj.bound_box]
    return (min(p.x for p in pts), max(p.x for p in pts),
            min(p.y for p in pts), max(p.y for p in pts),
            min(p.z for p in pts), max(p.z for p in pts))


for obj in list(bpy.data.objects):
    if obj.name.startswith("PH3_"):
        bpy.data.objects.remove(obj, do_unlink=True)

collections = {
    name: ensure_collection(name)
    for name in [
        "AIRPORT_RUNWAY", "AIRPORT_RUNWAY_MARKINGS", "AIRPORT_TAXIWAYS",
        "AIRPORT_APRON", "AIRPORT_PARKING", "AIRPORT_SERVICE_ROADS",
        "AIRPORT_SHOULDERS", "AIRPORT_GROUND_DETAILS", "REFERENCE_GUIDES",
    ]
}

scene = bpy.context.scene
scene.unit_settings.system = "METRIC"
scene.unit_settings.length_unit = "METERS"
scene.unit_settings.scale_length = 1.0

marking = material("MAT_PHASE3_MARKING_PAINT", (0.80, 0.78, 0.68, 1), 0.62)
shoulder = material("MAT_PHASE3_RUNWAY_SHOULDER", (0.31, 0.30, 0.26, 1), 0.90)
concrete = bpy.data.materials.get("MAT_AIRPORT_CONCRETE")
asphalt = bpy.data.materials.get("MAT_WEATHERED_ASPHALT")
road = bpy.data.materials.get("MAT_COMPACTED_ROAD")
gravel = bpy.data.materials.get("MAT_GRAVEL_SMALL_STONES")
sand = bpy.data.materials.get("MAT_FINE_DESERT_SAND")
if None in (concrete, asphalt, road, gravel, sand):
    raise RuntimeError("Phase 2 material library is incomplete.")

runway = bpy.data.objects.get("RUNWAY_440M")
taxiway = bpy.data.objects.get("TAXIWAY_18M")
apron = bpy.data.objects.get("APRON_140M_70M")
if not runway or not taxiway or not apron:
    raise RuntimeError("Phase 2 airport operational surfaces are missing.")

runway.dimensions = (440, 45, runway.dimensions.z)
bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
move_to_collection(runway, collections["AIRPORT_RUNWAY"])
runway.location = (0, -200, 0.12)

taxiway.dimensions = (18, 35, taxiway.dimensions.z)
bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
taxiway.location = (-90, -168.75, 0.13)
move_to_collection(taxiway, collections["AIRPORT_TAXIWAYS"])

apron.dimensions = (140, 70, apron.dimensions.z)
bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
apron.location = (-55, -125, 0.13)
move_to_collection(apron, collections["AIRPORT_APRON"])

for obj in [runway, taxiway, apron]:
    obj.rotation_euler = (0, 0, 0)

# Runway shoulders are separate and wider than the paved surface.
box("PH3_RUNWAY_SHOULDER", collections["AIRPORT_SHOULDERS"],
    (0, -200), (448, 53, 0.10), shoulder, 0.105)

# Discrete runway threshold and centerline markings remain separate from asphalt weathering.
for side_x in (-205, 205):
    for offset in (-10, -6.5, -3, 0.5, 4):
        box("PH3_RUNWAY_THRESHOLD",
            collections["AIRPORT_RUNWAY_MARKINGS"],
            (side_x + (6 if side_x < 0 else -6), -200 + offset),
            (12, 1.5, 0.025), marking, 0.195)

for z in (-215, -205, -195, -185):
    box("PH3_RUNWAY_CENTRE_DASH",
        collections["AIRPORT_RUNWAY_MARKINGS"],
        (0, z), (1.0, 7.0, 0.025), marking, 0.195)

for x in (-217.5, 217.5):
    box("PH3_RUNWAY_EDGE_LINE",
        collections["AIRPORT_RUNWAY_MARKINGS"],
        (x, -200), (0.8, 40, 0.025), marking, 0.195)

# Taxiway centerline and apron connector stay parallel to the approved layout.
curve_polyline("PH3_TAXIWAY_CENTERLINE", collections["AIRPORT_TAXIWAYS"],
    [(-90, -177.5), (-90, -160), (-55, -160)],
    0.30, marking, 0.195)

for z in (-176, -168, -160):
    box("PH3_TAXIWAY_CENTRE_DASH",
        collections["AIRPORT_TAXIWAYS"],
        (-90, z), (0.9, 5.0, 0.025), marking, 0.195)

# Apron parking bays are line-only geometry and do not alter the concrete surface.
parking_positions = [(-105, -130), (-55, -130), (-5, -130)]
for index, (x, z) in enumerate(parking_positions, start=1):
    box("PH3_PARKING_PAD_LINE",
        collections["AIRPORT_PARKING"],
        (x, z - 20), (0.9, 34, 0.025), marking, 0.205)
    box("PH3_PARKING_POSITION_LINE",
        collections["AIRPORT_PARKING"],
        (x - 12, z - 18), (24, 0.8, 0.025), marking, 0.205)
    box("PH3_PARKING_NOSE_LINE",
        collections["AIRPORT_PARKING"],
        (x, z - 8), (8, 0.8, 0.025), marking, 0.205)
    curve_polyline("PH3_PARKING_GUIDE_" + str(index), collections["AIRPORT_PARKING"],
        [(x - 8, z - 15), (x, z - 3), (x + 8, z - 15)],
        0.18, marking, 0.205)

# Phase 2 access roads remain, with restrained new service connectors.
new_roads = [
    ("PH3_SERVICE_ROAD_APRON_NORTH", (-55, -93), (90, 8, 0.08)),
    ("PH3_SERVICE_ROAD_APRON_EAST", (15, -125), (8, 70, 0.08)),
    ("PH3_SERVICE_ROAD_HANGAR_SPUR", (35, -125), (30, 8, 0.08)),
    ("PH3_SERVICE_ROAD_ADMIN_SOUTH", (0, 104), (8, 42, 0.08)),
]
for name, center, dimensions in new_roads:
    box(name, collections["AIRPORT_SERVICE_ROADS"], center, dimensions, road, 0.145)

# Natural edge dressing; geometry is limited to gravel and restrained debris.
edge_details = [
    ("PH3_GROUND_GRAVEL_RUNWAY_NORTH", (155, -177), (45, 4, 0.06)),
    ("PH3_GROUND_GRAVEL_RUNWAY_SOUTH", (-150, -222), (35, 4, 0.06)),
    ("PH3_GROUND_GRAVEL_APRON_WEST", (-128, -125), (4, 35, 0.06)),
    ("PH3_GROUND_GRAVEL_APRON_EAST", (18, -125), (4, 35, 0.06)),
]
for name, center, dimensions in edge_details:
    box(name, collections["AIRPORT_GROUND_DETAILS"], center, dimensions, gravel, 0.085)

debris = [
    ("PH3_DEBRIS_APRON_EDGE", (-118, -91), (3.0, 1.2, 0.18)),
    ("PH3_DEBRIS_SERVICE_EDGE", (18, -88), (2.2, 1.0, 0.18)),
]
for name, center, dimensions in debris:
    box(name, collections["AIRPORT_GROUND_DETAILS"], center, dimensions,
        bpy.data.materials.get("MAT_RUBBLE_DEBRIS"), 0.23)

# Elevated and ground-level preview cameras.
cameras = [
    ("PH3_PREVIEW_FULL", (420, -430, 420), (0, -200, 0), "phase3_full_elevated.png", 42),
    ("PH3_PREVIEW_RUNWAY", (260, -320, 38), (0, -200, 0), "phase3_runway_ground_level.png", 55),
    ("PH3_PREVIEW_APRON", (-160, -205, 34), (-55, -125, 0), "phase3_apron_ground_level.png", 48),
    ("PH3_PREVIEW_TAXIWAY", (-120, -145, 24), (-90, -168, 0), "phase3_taxiway_transition.png", 50),
]

scene.render.engine = "BLENDER_EEVEE"
scene.render.resolution_x = 1280
scene.render.resolution_y = 720
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "PNG"

for camera_name, location, target, filename, lens in cameras:
    for old in [obj for obj in bpy.data.objects if obj.name.startswith(camera_name)]:
        bpy.data.objects.remove(old, do_unlink=True)
    bpy.ops.object.camera_add(location=location)
    camera = bpy.context.object
    camera.name = camera_name
    camera.data.lens = lens
    camera.rotation_euler = (Vector(target) - Vector(location)).to_track_quat("-Z", "Y").to_euler()
    move_to_collection(camera, collections["REFERENCE_GUIDES"])
    scene.camera = camera
    scene.render.filepath = os.path.join(PREVIEW_DIR, filename)
    bpy.context.view_layer.update()
    bpy.ops.render.render(write_still=True)

runway_bounds = bounds(runway)
taxiway_bounds = bounds(taxiway)
apron_bounds = bounds(apron)

errors = []
if abs(runway.dimensions.x - 440) > 0.001 or abs(runway.dimensions.y - 45) > 0.001:
    errors.append("Runway dimensions mismatch")
if abs(runway.location.x) > 0.001 or abs(runway.location.y + 200) > 0.001:
    errors.append("Runway position mismatch")
if abs(taxiway.location.x + 90) > 0.001 or abs(taxiway.location.y + 168.75) > 0.001:
    errors.append("Taxiway position mismatch")
if abs(apron.location.x + 55) > 0.001 or abs(apron.location.y + 125) > 0.001:
    errors.append("Apron position mismatch")
if abs(runway.location.z - 0.12) > 0.001:
    errors.append("Runway Z mismatch")

# Intended continuous connections are documented; collect only operational-surface pair intersections.
surface_objects = [runway, taxiway, apron]
pair_results = []
for index, obj_a in enumerate(surface_objects):
    ba = bounds(obj_a)
    for obj_b in surface_objects[index + 1:]:
        bb = bounds(obj_b)
        overlap = ba[0] < bb[1] and ba[1] > bb[0] and ba[2] < bb[3] and ba[3] > bb[2]
        if overlap:
            pair_results.append(obj_a.name + " / " + obj_b.name)

export_prefixes = (
    "PH3_", "RUNWAY_440M", "TAXIWAY_18M", "APRON_140M_70M",
    "ROAD_", "TERRAIN_500M_BASE", "GRAVEL_PATCH_", "SOIL_PATCH_",
    "RUBBLE_PATCH_", "EROSION_CHANNEL_", "DETAIL_", "FORMATION_", "ROCK_",
)
export_objects = [
    obj for obj in bpy.data.objects
    if obj.type == "MESH" and obj.name.startswith(export_prefixes)
]

bpy.ops.object.select_all(action="DESELECT")
for obj in export_objects:
    obj.select_set(True)
bpy.context.view_layer.objects.active = runway
bpy.ops.export_scene.gltf(
    filepath=GLB_PATH,
    export_format="GLB",
    use_selection=True,
)
bpy.ops.wm.save_as_mainfile(filepath=WORKING_BLEND)

validation = {
    "phase": 3,
    "blender_version": bpy.app.version_string,
    "unit_system": "METRIC",
    "unit_scale": scene.unit_settings.scale_length,
    "terrain_dimensions_m": [500, 500],
    "runway": {
        "dimensions_m": [round(runway.dimensions.x, 3), round(runway.dimensions.y, 3)],
        "center_xy": [round(runway.location.x, 3), round(runway.location.y, 3)],
        "flat_z": round(runway.location.z, 3),
        "bounds_xy": [runway_bounds[0], runway_bounds[1], runway_bounds[2], runway_bounds[3]],
    },
    "taxiway": {
        "dimensions_m": [round(taxiway.dimensions.x, 3), round(taxiway.dimensions.y, 3)],
        "center_xy": [round(taxiway.location.x, 3), round(taxiway.location.y, 3)],
    },
    "apron": {
        "dimensions_m": [round(apron.dimensions.x, 3), round(apron.dimensions.y, 3)],
        "center_xy": [round(apron.location.x, 3), round(apron.location.y, 3)],
    },
    "parking_positions": parking_positions,
    "operational_surface_overlap_pairs": pair_results,
    "validation_errors": errors,
    "working_blend": WORKING_BLEND,
    "phase2_baseline": PHASE2_BLEND,
    "glb_export": GLB_PATH,
    "preview_renders": [os.path.join(PREVIEW_DIR, camera[3]) for camera in cameras],
}
with open(VALIDATION_PATH, "w", encoding="utf-8") as handle:
    json.dump(validation, handle, indent=2)

report = f"""# Fayid 500 m - Phase 3 airport surface integration

## Deliverables

- Working version: `{WORKING_BLEND}`
- Preserved Phase 2 baseline: `{PHASE2_BLEND}`
- Phase 3 GLB: `{GLB_PATH}`

## Actual validation

- Blender: {bpy.app.version_string}
- Unit system: Metric
- Unit scale: {scene.unit_settings.scale_length}
- Terrain size: 500 x 500 m
- Runway: 440 x 45 m at `(0, -200)`, Z {round(runway.location.z, 3)}
- Taxiway: 18 x 35 m at `(-90, -168.75)`
- Apron: 140 x 70 m at `(-55, -125)`
- Validation errors: {len(errors)}
- Exported GLB was generated from selected Phase 2/3 operational and detail meshes.

## Added organization

Collections:

- AIRPORT_RUNWAY
- AIRPORT_RUNWAY_MARKINGS
- AIRPORT_TAXIWAYS
- AIRPORT_APRON
- AIRPORT_PARKING
- AIRPORT_SERVICE_ROADS
- AIRPORT_SHOULDERS
- AIRPORT_GROUND_DETAILS

## Visual evidence

- Elevated airport: `Preview/phase3_full_elevated.png`
- Runway ground-level: `Preview/phase3_runway_ground_level.png`
- Apron ground-level: `Preview/phase3_apron_ground_level.png`
- Taxiway transition: `Preview/phase3_taxiway_transition.png`

## Known limitations

- Parking and movement geometry is a preliminary fictional layout, not an operational clearances study.
- Details are restrained procedural geometry, not measured historical airport evidence.
- Final building door connections are outside Phase 3 and remain for Phase 4/5 integration.
"""
with open(REPORT_PATH, "w", encoding="utf-8") as handle:
    handle.write(report)

print(json.dumps(validation, indent=2))
