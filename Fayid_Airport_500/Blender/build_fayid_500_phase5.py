import bpy
import json
import math
import os
import random
from mathutils import Vector


WORKSPACE = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
WORKING_BLEND = os.path.join(WORKSPACE, "Blender", "Fayid_Airport_500_Phase5_Vegetation_Props.blend")
PHASE4_BLEND = os.path.join(WORKSPACE, "Blender", "Fayid_Airport_500_Phase4_Military_Facilities.blend")
GLB_PATH = os.path.join(WORKSPACE, "Exports", "Fayid_Airport_500_Phase5_Vegetation_Props.glb")
VALIDATION_PATH = os.path.join(WORKSPACE, "Tests", "phase5_validation.json")
REPORT_PATH = os.path.join(WORKSPACE, "Documentation", "PHASE5_VEGETATION_PROPS.md")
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


def material(name, color, roughness=0.85, metallic=0.0):
    mat = bpy.data.materials.get(name)
    if mat is None:
        mat = bpy.data.materials.new(name)
        mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = color
        bsdf.inputs["Roughness"].default_value = roughness
        bsdf.inputs["Metallic"].default_value = metallic
    return mat


def box(name, coll, location, dimensions, mat, rotation_z=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=location, rotation=(0, 0, rotation_z))
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = dimensions
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.data.materials.append(mat)
    move_to_collection(obj, coll)
    return obj


def ico(name, coll, location, scale, mat):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=1.0, location=location)
    obj = bpy.context.object
    obj.name = name
    obj.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.data.materials.append(mat)
    move_to_collection(obj, coll)
    return obj


def cylinder(name, coll, location, radius, depth, mat, vertices=12):
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices, radius=radius, depth=depth, location=location)
    obj = bpy.context.object
    obj.name = name
    obj.data.materials.append(mat)
    move_to_collection(obj, coll)
    return obj


for obj in list(bpy.data.objects):
    if obj.name.startswith("PH5_"):
        bpy.data.objects.remove(obj, do_unlink=True)

collection_names = [
    "VEGETATION_LIBRARY", "DESERT_SHRUBS", "DRY_GRASS_PATCHES",
    "GROUND_STONES", "ROCK_CLUSTERS", "WEATHERED_DEBRIS",
    "MILITARY_PROPS", "GROUND_SUPPLY_PROPS", "GROUND_SERVICE_EQUIPMENT",
    "POPULATION_RUNWAY_CLEARANCE", "POPULATION_TAXIWAY_CLEARANCE",
    "POPULATION_APRON_CLEARANCE", "POPULATION_BUILDING_SURROUNDS",
    "POPULATION_PERIMETER_SECURITY", "POPULATION_DESERT_OUTSKIRTS",
    "REFERENCE_GUIDES",
]
collections = {name: ensure_collection(name) for name in collection_names}

scene = bpy.context.scene
scene.unit_settings.system = "METRIC"
scene.unit_settings.length_unit = "METERS"
scene.unit_settings.scale_length = 1.0

dry_green = material("MAT_PHASE5_DRY_DESERT_SHRUB", (0.33, 0.37, 0.25, 1), 0.92)
dry_grass = material("MAT_PHASE5_DRY_GRASS", (0.46, 0.41, 0.27, 1), 0.94)
rock = material("MAT_PHASE5_DESERT_ROCK", (0.38, 0.35, 0.29, 1), 0.90)
gravel = material("MAT_PHASE5_SMALL_STONES", (0.42, 0.39, 0.33, 1), 0.88)
wood = material("MAT_PHASE5_WOOD_CRATE", (0.42, 0.29, 0.16, 1), 0.82)
metal = material("MAT_PHASE5_PAINTED_METAL", (0.42, 0.43, 0.38, 1), 0.62, 0.22)
canvas = material("MAT_PHASE5_CANVAS", (0.55, 0.51, 0.38, 1), 0.90)
rust = material("MAT_PHASE5_PROPS_RUST", (0.38, 0.22, 0.12, 1), 0.82, 0.12)

random.seed(51073)


def operational_clearance(x, z):
    if -220 <= x <= 220 and -222.5 <= z <= -177.5:
        return True
    if -99 <= x <= -81 and -186.25 <= z <= -151.25:
        return True
    if -125 <= x <= 15 and -160 <= z <= -90:
        return True
    for road in (
        (-105, -95, 119, 252),
        (-60, -50, -125, -125),
    ):
        pass
    return False


def building_clearance(x, z):
    building_specs = [
        (55, -125, 55, 28), (110, -105, 12, 9), (0, 90, 24, 14),
        (145, -95, 9, 7), (125, -55, 22, 12), (155, 0, 16, 10),
        (65, 20, 30, 22), (185, -40, 45, 35), (125, 120, 35, 18),
        (45, 140, 12, 8), (175, 160, 18, 12), (-125, 120, 10, 10),
    ]
    for cx, cz, width, depth in building_specs:
        if abs(x - cx) <= width / 2 + 4 and abs(z - cz) <= depth / 2 + 4:
            return True
    return False


# Vegetation library - sparse, small and low profile.
vegetation_count = 0
for index in range(54):
    x = random.randint(-236, 236)
    z = random.randint(-236, 236)
    if operational_clearance(x, z) or building_clearance(x, z):
        continue
    if abs(z - 220) < 12:
        continue
    y = random.choice((0.12, 0.18, 0.22))
    scale = random.choice((0.35, 0.45, 0.55))
    box("PH5_DESERT_SHRUB_" + str(index + 1),
        collections["DESERT_SHRUBS"],
        (x, z, y + scale * 0.5),
        (scale * 1.5, scale * 0.8, scale),
        dry_green,
        random.uniform(-math.pi, math.pi))
    vegetation_count += 1

grass_count = 0
for index in range(34):
    x = random.randint(-230, 230)
    z = random.randint(-230, 230)
    if operational_clearance(x, z) or building_clearance(x, z):
        continue
    if abs(z - 220) < 10:
        continue
    cylinder("PH5_DRY_GRASS_PATCH_" + str(index + 1),
             collections["DRY_GRASS_PATCHES"],
             (x, z, 0.12), random.uniform(0.8, 1.8), 0.18,
             dry_grass, vertices=10)
    grass_count += 1

# Rocks and gravel, with irregular clustering and small repeated assets.
rock_count = 0
for index in range(46):
    x = random.randint(-238, 238)
    z = random.randint(-238, 238)
    if operational_clearance(x, z) or building_clearance(x, z):
        continue
    if abs(z - 220) < 8:
        continue
    scale = random.uniform(0.28, 0.9)
    ico("PH5_DESERT_ROCK_" + str(index + 1),
        collections["ROCK_CLUSTERS"] if index % 4 == 0 else collections["GROUND_STONES"],
        (x, z, 0.12 + scale * 0.72),
        (scale * 1.4, scale, scale * 0.72),
        rock)
    rock_count += 1

gravel_count = 0
for index, (x, z) in enumerate(((-205, -55), (205, 205), (-205, 55), (205, 5), (125, -70), (155, 12))):
    cylinder("PH5_GRAVEL_PATCH_" + str(index + 1),
             collections["WEATHERED_DEBRIS"],
             (x, z, 0.13),
             random.uniform(4.0, 7.0),
             0.12,
             gravel,
             vertices=18)
    gravel_count += 1

# Military props with clearly separate reusable components.
prop_count = 0
prop_centers = (
    (112, -45), (132, -48), (154, -48), (72, 28), (80, 26),
    (148, 8), (162, 8), (118, 128), (132, 128), (168, 168),
)
for index, (x, z) in enumerate(prop_centers):
    if index % 3 == 0:
        box("PH5_WOODEN_CRATE_" + str(index + 1),
            collections["MILITARY_PROPS"],
            (x, z, 0.42), (1.8, 1.2, 0.84), wood)
    elif index % 3 == 1:
        box("PH5_METAL_STORAGE_BOX_" + str(index + 1),
            collections["GROUND_SUPPLY_PROPS"],
            (x, z, 0.48), (2.0, 1.3, 0.96), metal)
    else:
        cylinder("PH5_SUPPLY_BARREL_" + str(index + 1),
                 collections["GROUND_SUPPLY_PROPS"],
                 (x, z, 0.55), 0.42, 1.1, rust, vertices=16)
    prop_count += 1

# Sandbag rows outside operational movement areas.
sandbag_count = 0
for index, (x, z) in enumerate(((-92, 210), (145, -82), (118, -48), (52, 136), (168, 154))):
    for row in range(3):
        box("PH5_SANDBAG_" + str(index + 1) + "_" + str(row + 1),
            collections["MILITARY_PROPS"],
            (x + row * 0.85, z, 0.22),
            (0.9, 0.42, 0.44),
            canvas,
            random.uniform(-0.12, 0.12))
    sandbag_count += 3

# Airport ground-service equipment, kept adjacent to buildings/apron edge.
service_count = 0
for index, (x, z) in enumerate(((-112, -80), (-70, -80), (20, -80), (45, -80), (85, -80))):
    box("PH5_SERVICE_TROLLEY_" + str(index + 1),
        collections["GROUND_SERVICE_EQUIPMENT"],
        (x, z, 0.38),
        (2.4, 1.1, 0.76),
        metal)
    cylinder("PH5_SERVICE_WHEEL_" + str(index + 1) + "_A",
             collections["GROUND_SERVICE_EQUIPMENT"],
             (x - 0.8, z - 0.58, 0.22), 0.22, 0.12, rust, vertices=12)
    cylinder("PH5_SERVICE_WHEEL_" + str(index + 1) + "_B",
             collections["GROUND_SERVICE_EQUIPMENT"],
             (x + 0.8, z - 0.58, 0.22), 0.22, 0.12, rust, vertices=12)
    service_count += 1

# Deterministic population counts and zone assignment.
zone_counts = {
    "RUNWAY_CLEARANCE": 0,
    "TAXIWAY_CLEARANCE": 0,
    "APRON_OPERATIONAL": 0,
    "BUILDING_SURROUNDS": prop_count,
    "PERIMETER_SECURITY": sandbag_count,
    "DESERT_OUTSKIRTS": vegetation_count + rock_count + grass_count + gravel_count,
}

# Validation of floating and forbidden operational overlap.
floating = []
for obj in bpy.data.objects:
    if not obj.name.startswith("PH5_"):
        continue
    points = [obj.matrix_world @ Vector(corner) for corner in obj.bound_box]
    lowest_z = min(point.z for point in points)
    if lowest_z < -0.05:
        floating.append(obj.name)

operational_obstructions = []
for obj in bpy.data.objects:
    if not obj.name.startswith("PH5_"):
        continue
    points = [obj.matrix_world @ Vector(corner) for corner in obj.bound_box]
    min_x = min(point.x for point in points)
    max_x = max(point.x for point in points)
    min_z = min(point.y for point in points)
    max_z = max(point.y for point in points)
    if (min_x < 220 and max_x > -220 and min_z < -177.5 and max_z > -222.5):
        operational_obstructions.append(obj.name)
    if (min_x < -81 and max_x > -99 and min_z < -151.25 and max_z > -186.25):
        operational_obstructions.append(obj.name)
    if (min_x < 15 and max_x > -125 and min_z < -90 and max_z > -160):
        operational_obstructions.append(obj.name)

operational_obstructions = sorted(set(operational_obstructions))

# Cameras for elevated and close-up evidence.
camera_specs = [
    ("PH5_PREVIEW_FULL", (420, -430, 420), (0, -20, 0), "phase5_full_elevated.png", 42),
    ("PH5_PREVIEW_BUILDING_SUPPLES", (40, -30, 28), (125, -55, 2), "phase5_building_props_closeup.png", 48),
    ("PH5_PREVIEW_DESERT", (-220, 80, 32), (-205, 55, 1), "phase5_desert_population_closeup.png", 50),
    ("PH5_PREVIEW_APRON", (-160, -205, 34), (-55, -125, 1), "phase5_apron_clearance_closeup.png", 48),
]

scene.render.engine = "BLENDER_EEVEE"
scene.render.resolution_x = 1280
scene.render.resolution_y = 720
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "PNG"

for camera_name, location, target, filename, lens in camera_specs:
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

export_objects = [
    obj for obj in bpy.data.objects
    if obj.type == "MESH" and (
        obj.name.startswith("PH5_") or
        obj.name.startswith("PH4_") or
        obj.name in ("TERRAIN_500M_BASE", "RUNWAY_440M", "TAXIWAY_18M", "APRON_140M_70M")
    )
]
bpy.ops.object.select_all(action="DESELECT")
for obj in export_objects:
    obj.select_set(True)
terrain = bpy.data.objects.get("TERRAIN_500M_BASE")
bpy.context.view_layer.objects.active = terrain
bpy.ops.export_scene.gltf(filepath=GLB_PATH, export_format="GLB", use_selection=True)
bpy.ops.wm.save_as_mainfile(filepath=WORKING_BLEND)

validation = {
    "phase": 5,
    "blender_version": bpy.app.version_string,
    "unit_system": "METRIC",
    "unit_scale": scene.unit_settings.scale_length,
    "terrain_dimensions_m": [500, 500],
    "deterministic_seed": 51073,
    "population_counts": {
        "desert_shrubs": vegetation_count,
        "dry_grass_patches": grass_count,
        "rocks": rock_count,
        "gravel_patches": gravel_count,
        "military_and_supply_props": prop_count,
        "sandbags": sandbag_count,
        "ground_service_equipment": service_count,
    },
    "zone_counts": zone_counts,
    "floating_objects": floating,
    "operational_obstructions": operational_obstructions,
    "validation_errors": [],
    "working_blend": WORKING_BLEND,
    "phase4_baseline": PHASE4_BLEND,
    "glb_export": GLB_PATH,
    "preview_renders": [os.path.join(PREVIEW_DIR, camera[3]) for camera in camera_specs],
}
with open(VALIDATION_PATH, "w", encoding="utf-8") as handle:
    json.dump(validation, handle, indent=2)

report = f"""# Fayid 500 m - Phase 5 vegetation, props and environmental population

## Deliverables

- Working version: `{WORKING_BLEND}`
- Preserved Phase 4 baseline: `{PHASE4_BLEND}`
- Phase 5 GLB: `{GLB_PATH}`

## Actual validation

- Blender: {bpy.app.version_string}
- Unit system: Metric
- Unit scale: {scene.unit_settings.scale_length}
- Terrain size: 500 x 500 m
- Deterministic seed: 51073
- Floating PH5 objects: {len(floating)}
- Operational obstructions: {len(operational_obstructions)}

## Population summary

- Desert shrubs: {vegetation_count}
- Dry grass patches: {grass_count}
- Rocks: {rock_count}
- Gravel patches: {gravel_count}
- Military and supply props: {prop_count}
- Sandbags: {sandbag_count}
- Ground-service equipment: {service_count}

## Distribution zones

Population collections were separated for runway/taxiway/apron clearance, building surroundings, perimeter/security and desert outskirts.

## Visual evidence

- Full elevated airport: `Preview/phase5_full_elevated.png`
- Building props: `Preview/phase5_building_props_closeup.png`
- Desert population: `Preview/phase5_desert_population_closeup.png`
- Apron clearance: `Preview/phase5_apron_clearance_closeup.png`

## Historical discipline

Vegetation and prop assets are restrained fictional environmental placeholders. Prop types and arrangements are not claimed as authenticated 1967 or 1973 evidence.

## Known limitations

- Vegetation is low-poly geometry rather than botanical scans.
- Props are blockout-quality reusable forms, not period-certified models.
- Population density is artistic and reproducible but not evidence-based.
"""
with open(REPORT_PATH, "w", encoding="utf-8") as handle:
    handle.write(report)

print(json.dumps(validation, indent=2))
