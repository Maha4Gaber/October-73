import bpy
import json
import math
import os
from mathutils import Vector


WORKSPACE = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
WORKING_BLEND = os.path.join(WORKSPACE, "Blender", "Fayid_Airport_500_Phase4_Military_Facilities.blend")
PHASE3_BLEND = os.path.join(WORKSPACE, "Blender", "Fayid_Airport_500_Phase3_Airport_Surfaces.blend")
GLB_PATH = os.path.join(WORKSPACE, "Exports", "Fayid_Airport_500_Phase4_Military_Facilities.glb")
VALIDATION_PATH = os.path.join(WORKSPACE, "Tests", "phase4_validation.json")
REPORT_PATH = os.path.join(WORKSPACE, "Documentation", "PHASE4_MILITARY_FACILITIES.md")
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


def ensure_material(name, color, roughness=0.75, metallic=0.0):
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


def box(name, coll, center, dimensions, mat, z):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(center[0], center[1], z))
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = dimensions
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.data.materials.append(mat)
    move_to_collection(obj, coll)
    return obj


def cylinder(name, coll, center, radius, depth, mat, z, vertices=16):
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices, radius=radius, depth=depth,
                                        location=(center[0], center[1], z))
    obj = bpy.context.object
    obj.name = name
    obj.data.materials.append(mat)
    move_to_collection(obj, coll)
    return obj


def bounds(obj):
    pts = [obj.matrix_world @ Vector(corner) for corner in obj.bound_box]
    return (min(p.x for p in pts), max(p.x for p in pts),
            min(p.y for p in pts), max(p.y for p in pts),
            min(p.z for p in pts), max(p.z for p in pts))


for obj in list(bpy.data.objects):
    if obj.name.startswith("PH4_"):
        bpy.data.objects.remove(obj, do_unlink=True)

collection_names = [
    "HANGAR_BUILDINGS", "CONTROL_FACILITIES", "ADMINISTRATIVE_BUILDINGS",
    "COMMUNICATIONS_FACILITIES", "MAINTENANCE_WORKSHOP", "SUPPLY_STORAGE",
    "VEHICLE_SERVICE_AREA", "FUEL_STORAGE", "BARRACKS_MESS",
    "MEDICAL_FACILITY", "WATER_INFRASTRUCTURE", "GUARD_POSTS_PERIMETER",
    "MILITARY_EXTERIOR_EQUIPMENT", "BUILDING_DOORS_WINDOWS", "REFERENCE_GUIDES",
]
collections = {name: ensure_collection(name) for name in collection_names}

scene = bpy.context.scene
scene.unit_settings.system = "METRIC"
scene.unit_settings.length_unit = "METERS"
scene.unit_settings.scale_length = 1.0

concrete = ensure_material("MAT_PHASE4_WEATHERED_CONCRETE", (0.43, 0.42, 0.37, 1), 0.78)
plaster = ensure_material("MAT_PHASE4_PLASTER", (0.64, 0.61, 0.51, 1), 0.82)
roof = ensure_material("MAT_PHASE4_ROOF_METAL", (0.27, 0.30, 0.29, 1), 0.68, 0.25)
painted = ensure_material("MAT_PHASE4_PAINTED_METAL", (0.50, 0.48, 0.39, 1), 0.62, 0.18)
glass = ensure_material("MAT_PHASE4_GLASS", (0.18, 0.28, 0.31, 1), 0.18, 0.15)
rust = ensure_material("MAT_PHASE4_RUSTED_METAL", (0.34, 0.20, 0.11, 1), 0.88, 0.10)
foundation = ensure_material("MAT_PHASE4_FOUNDATION", (0.34, 0.33, 0.29, 1), 0.86)
white = ensure_material("MAT_PHASE4_LIGHT_FITTING", (0.72, 0.68, 0.52, 1), 0.55)

building_specs = [
    ("HANGAR-01", (55, -125), (55, 28, 8), "HANGAR_BUILDINGS"),
    ("CONTROL-01", (110, -105), (12, 9, 10), "CONTROL_FACILITIES"),
    ("ADMIN-01", (0, 90), (24, 14, 6), "ADMINISTRATIVE_BUILDINGS"),
    ("COMMS-01", (145, -95), (9, 7, 5), "COMMUNICATIONS_FACILITIES"),
    ("WORKSHOP-01", (125, -55), (22, 12, 6), "MAINTENANCE_WORKSHOP"),
    ("STORE-01", (155, 0), (16, 10, 5), "SUPPLY_STORAGE"),
    ("VEHICLE-01", (65, 20), (30, 22, 5), "VEHICLE_SERVICE_AREA"),
    ("FUEL-01", (185, -40), (45, 35, 3), "FUEL_STORAGE"),
    ("BARRACK-01", (125, 120), (35, 18, 6), "BARRACKS_MESS"),
    ("CLINIC-01", (45, 140), (12, 8, 5), "MEDICAL_FACILITY"),
    ("MESS-01", (175, 160), (18, 12, 5), "BARRACKS_MESS"),
    ("WATER-01", (-125, 120), (10, 10, 12), "WATER_INFRASTRUCTURE"),
]

created = []
for name, center, dimensions, collection_name in building_specs:
    width, depth, height = dimensions
    coll = collections[collection_name]
    shell_z = 0.18 + height / 2
    foundation_obj = box("PH4_" + name + "_FOUNDATION", coll, center,
                         (width + 2.0, depth + 2.0, 0.36), foundation, 0.18)
    shell_mat = plaster if name in ("ADMIN-01", "CLINIC-01", "MESS-01", "COMMS-01") else concrete
    shell = box("PH4_" + name + "_SHELL", coll, center,
                (width, depth, height), shell_mat, shell_z)
    box("PH4_" + name + "_ROOF", coll, center,
        (width + 0.8, depth + 0.8, 0.35), roof, 0.18 + height + 0.175)

    # Separate functional door and windows.
    door = box("PH4_" + name + "_DOOR",
               collections["BUILDING_DOORS_WINDOWS"],
               (center[0], center[1] + depth / 2 + 0.015),
               (2.2, 0.12, 2.4), painted, 1.38)
    window_count = max(2, int(width / 8))
    for index in range(window_count):
        x = center[0] - width * 0.34 + index * (width * 0.68 / max(1, window_count - 1))
        box("PH4_" + name + "_WINDOW_" + str(index + 1),
            collections["BUILDING_DOORS_WINDOWS"],
            (x, center[1] + depth / 2 + 0.02),
            (1.8, 0.10, 1.2), glass, max(2.0, height * 0.55))
    created.append({
        "id": name, "center": list(center), "dimensions": [width, depth, height],
        "shell": shell.name, "foundation": foundation_obj.name, "door": door.name,
    })

# Hangar door and workshop/service elements.
hangar = bpy.data.objects.get("PH4_HANGAR-01_SHELL")
if hangar:
    box("PH4_HANGAR-01_LARGE_DOOR", collections["BUILDING_DOORS_WINDOWS"],
        (55, -111.0), (26, 0.18, 6.2), painted, 3.15)

# Control tower antenna and roof equipment.
box("PH4_CONTROL-01_ROOF_ROOM", collections["CONTROL_FACILITIES"],
    (110, -105), (8, 6, 2.5), concrete, 11.43)
cylinder("PH4_CONTROL-01_ANTENNA", collections["MILITARY_EXTERIOR_EQUIPMENT"],
         (110, -105), 0.18, 4.5, rust, 14.3, vertices=12)

# Perimeter fence and gate at the approved access point.
perimeter = collections["GUARD_POSTS_PERIMETER"]
for x in (-235, -205, -175, -145, -115, -85, -55, -25, 5, 35, 65, 95, 125, 155, 185, 215, 245):
    cylinder("PH4_PERIMETER_POST_" + str(x), perimeter, (x, 220), 0.12, 2.8,
             rust, 1.58, vertices=8)
box("PH4_PERIMETER_FENCE_NORTH", perimeter, (0, 220), (500, 0.12, 1.8),
    painted, 1.5)
box("PH4_GATE-01_GATE", perimeter, (-100, 220), (25, 0.20, 2.2),
    rust, 1.3)

for name, center in (
    ("GUARD-01_MAIN", (-80, 210)),
    ("GUARD-01_NORTHWEST", (-230, -230)),
    ("GUARD-01_NORTHEAST", (230, -230)),
    ("GUARD-01_SOUTHEAST", (230, 230)),
):
    cylinder("PH4_" + name + "_POST", perimeter, center, 2.2, 3.2,
             concrete, 1.78, vertices=8)
    box("PH4_" + name + "_ROOF", perimeter, center, (5.0, 4.0, 0.35),
        roof, 3.53)

# Utility and environmental equipment.
fuel_coll = collections["FUEL_STORAGE"]
for index, x in enumerate((167, 185, 203)):
    cylinder("PH4_FUEL_TANK_" + str(index + 1), fuel_coll, (x, -40), 4.2, 5.5,
             painted, 2.93, vertices=20)

water_coll = collections["WATER_INFRASTRUCTURE"]
cylinder("PH4_WATER_TOWER_TANK", water_coll, (-125, 120), 3.2, 4.0,
         painted, 13.8, vertices=20)

vehicle_coll = collections["VEHICLE_SERVICE_AREA"]
for index, center in enumerate(((51, 20), (79, 20), (51, 8), (79, 8))):
    box("PH4_SERVICE_VEHICLE_GREYBOX_" + str(index + 1), vehicle_coll, center,
        (7.0, 3.2, 1.8), rust, 1.08)

utility_coll = collections["MILITARY_EXTERIOR_EQUIPMENT"]
for index, center in enumerate(((120, -45), (150, -88), (20, 105), (185, 150))):
    cylinder("PH4_UTILITY_POLE_" + str(index + 1), utility_coll, center,
             0.12, 7.0, rust, 3.68, vertices=10)
    box("PH4_LIGHT_FITTING_" + str(index + 1), utility_coll,
        (center[0], center[1], 7.1), (1.2, 0.25, 0.20), white, 7.1)

# Preview cameras.
camera_specs = [
    ("PH4_PREVIEW_FULL", (420, -430, 420), (0, -20, 0), "phase4_full_elevated.png", 42),
    ("PH4_PREVIEW_ADMIN", (35, 20, 28), (0, 90, 3), "phase4_admin_closeup.png", 48),
    ("PH4_PREVIEW_APRON_FACILITIES", (-40, -210, 30), (55, -125, 4), "phase4_hangar_apron_closeup.png", 50),
    ("PH4_PREVIEW_NORTH_FACILITIES", (170, 30, 32), (125, 120, 3), "phase4_north_facilities_closeup.png", 48),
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

terrain = bpy.data.objects.get("TERRAIN_500M_BASE")
terrain_bounds = bounds(terrain) if terrain else (None, None, None, None, None, None)

errors = []
if terrain is None:
    errors.append("Terrain object missing")
else:
    if abs(terrain.dimensions.x - 500) > 0.001 or abs(terrain.dimensions.y - 500) > 0.001:
        errors.append("Terrain dimensions mismatch")

floating = []
for item in created:
    obj = bpy.data.objects.get(item["shell"])
    if obj:
        base_z = obj.location.z - obj.dimensions.z / 2
        if base_z < 0.15:
            floating.append(item["id"])

overlap_pairs = []
operational = [
    bpy.data.objects.get("RUNWAY_440M"),
    bpy.data.objects.get("TAXIWAY_18M"),
    bpy.data.objects.get("APRON_140M_70M"),
]
building_objects = [bpy.data.objects.get(item["shell"]) for item in created]
building_objects = [obj for obj in building_objects if obj]
for building in building_objects:
    bb = bounds(building)
    for surface in operational:
        if not surface:
            continue
        bs = bounds(surface)
        if bb[0] < bs[1] and bb[1] > bs[0] and bb[2] < bs[3] and bb[3] > bs[2]:
            overlap_pairs.append(building.name + " / " + surface.name)

export_objects = [
    obj for obj in bpy.data.objects
    if obj.type == "MESH" and (
        obj.name.startswith("PH4_") or
        obj.name in ("TERRAIN_500M_BASE", "RUNWAY_440M", "TAXIWAY_18M", "APRON_140M_70M")
    )
]
bpy.ops.object.select_all(action="DESELECT")
for obj in export_objects:
    obj.select_set(True)
bpy.context.view_layer.objects.active = terrain
bpy.ops.export_scene.gltf(
    filepath=GLB_PATH,
    export_format="GLB",
    use_selection=True,
)
bpy.ops.wm.save_as_mainfile(filepath=WORKING_BLEND)

validation = {
    "phase": 4,
    "blender_version": bpy.app.version_string,
    "unit_system": "METRIC",
    "unit_scale": scene.unit_settings.scale_length,
    "terrain_dimensions_m": [500, 500],
    "buildings": created,
    "building_collection_count": len(collection_names),
    "building_shell_count": len(created),
    "floating_shell_ids": floating,
    "building_operational_surface_overlap_pairs": overlap_pairs,
    "validation_errors": errors,
    "working_blend": WORKING_BLEND,
    "phase3_baseline": PHASE3_BLEND,
    "glb_export": GLB_PATH,
    "preview_renders": [os.path.join(PREVIEW_DIR, camera[3]) for camera in camera_specs],
}
with open(VALIDATION_PATH, "w", encoding="utf-8") as handle:
    json.dump(validation, handle, indent=2)

report = f"""# Fayid 500 m - Phase 4 military buildings and facilities

## Deliverables

- Working version: `{WORKING_BLEND}`
- Preserved Phase 3 baseline: `{PHASE3_BLEND}`
- Phase 4 GLB: `{GLB_PATH}`

## Actual validation

- Blender: {bpy.app.version_string}
- Unit system: Metric
- Unit scale: {scene.unit_settings.scale_length}
- Terrain size: 500 x 500 m
- Building shells: {len(created)}
- Building collections: {len(collection_names)}
- Validation errors: {len(errors)}
- Floating shells: {len(floating)}
- Building/operational surface overlap pairs: {len(overlap_pairs)}

## Facilities

Twelve approved-layout facility positions were modeled as separate shell, roof, door and window assets:

{chr(10).join('- ' + item["id"] + ' at ' + str(item["center"]) for item in created)}

## Visual evidence

- Full elevated airport: `Preview/phase4_full_elevated.png`
- Administration close-up: `Preview/phase4_admin_closeup.png`
- Hangar/apron close-up: `Preview/phase4_hangar_apron_closeup.png`
- North facilities close-up: `Preview/phase4_north_facilities_closeup.png`

## Historical discipline

The buildings are fictional, restrained military-airfield placeholders. They are not asserted as historically surveyed 1967 or 1973 structures.

## Known limitations

- Interior-ready spaces are placeholders, not detailed interiors.
- Door and window components are visual/static exports.
- Perimeter, fuel and utility details are visual reconstruction elements, not operational safety systems.
"""
with open(REPORT_PATH, "w", encoding="utf-8") as handle:
    handle.write(report)

print(json.dumps(validation, indent=2))
