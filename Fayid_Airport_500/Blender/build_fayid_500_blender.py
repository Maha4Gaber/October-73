import bpy
import json
import math
import os
from mathutils import Vector


WORKSPACE = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
BLEND_PATH = os.path.join(WORKSPACE, "Blender", "Fayid_Airport_500_Terrain_Foundation.blend")
EXPORT_PATH = os.path.join(WORKSPACE, "Exports", "Fayid_Airport_500_Terrain_Foundation.glb")
VALIDATION_PATH = os.path.join(WORKSPACE, "Tests", "validation_results.json")
REPORT_PATH = os.path.join(WORKSPACE, "Documentation", "BLENDER_TERRAIN_VALIDATION.md")
PREVIEW_PATH = os.path.join(WORKSPACE, "Preview", "Fayid_Airport_500_Terrain_Foundation.png")


def clear_scene():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    for datablocks in (bpy.data.meshes, bpy.data.curves, bpy.data.materials,
                       bpy.data.cameras, bpy.data.lights):
        for datablock in list(datablocks):
            if datablock.users == 0:
                datablocks.remove(datablock)


def collection(name):
    coll = bpy.data.collections.get(name)
    if coll is None:
        coll = bpy.data.collections.new(name)
        bpy.context.scene.collection.children.link(coll)
    return coll


def move_to_collection(obj, coll):
    for source in list(obj.users_collection):
        source.objects.unlink(obj)
    coll.objects.link(obj)


def material(name, rgba, roughness=0.75, metallic=0.0):
    mat = bpy.data.materials.get(name)
    if mat is None:
        mat = bpy.data.materials.new(name)
        mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = rgba
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    return mat


def create_grid(name, coll, size=500, segments=50, z_offset=0.0):
    verts = []
    faces = []
    for iy in range(segments + 1):
        y = -size / 2 + size * iy / segments
        for ix in range(segments + 1):
            x = -size / 2 + size * ix / segments
            edge = max(abs(x), abs(y))
            edge_factor = max(0.0, min(1.0, (edge - 190.0) / 60.0))
            edge_factor = edge_factor * edge_factor * (3.0 - 2.0 * edge_factor)
            waves = math.sin(x / 37.0 + y / 53.0) * 0.15 + math.sin(y / 21.0) * 0.08
            z = z_offset + edge_factor * max(0.35, 1.4 + waves * 2.4) - 0.10
            verts.append((x, y, z))
    row = segments + 1
    for iy in range(segments):
        for ix in range(segments):
            a = iy * row + ix
            faces.append((a, a + 1, a + 1 + row, a + row))
    mesh = bpy.data.meshes.new(name + "Mesh")
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    coll.objects.link(obj)
    return obj


def create_box(name, coll, location, dimensions, mat, bevel=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=location)
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = dimensions
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.data.materials.append(mat)
    if bevel > 0:
        modifier = obj.modifiers.new(name="EdgeSoftening", type="BEVEL")
        modifier.width = bevel
        modifier.segments = 2
    move_to_collection(obj, coll)
    return obj


def create_dune(name, coll, center, size, mat):
    bpy.ops.mesh.primitive_uv_sphere_add(
        segments=24,
        ring_count=12,
        radius=1.0,
        location=(center[0], center[1], center[2]),
    )
    obj = bpy.context.object
    obj.name = name
    obj.scale = (size[0], size[1], size[2])
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.data.materials.append(mat)
    move_to_collection(obj, coll)
    return obj


def get_bounds(obj):
    world_points = [obj.matrix_world @ Vector(corner) for corner in obj.bound_box]
    xs = [p.x for p in world_points]
    ys = [p.y for p in world_points]
    zs = [p.z for p in world_points]
    return (min(xs), max(xs), min(ys), max(ys), min(zs), max(zs))


clear_scene()

scene = bpy.context.scene
scene.unit_settings.system = "METRIC"
scene.unit_settings.length_unit = "METERS"
scene.unit_settings.scale_length = 1.0
scene.render.engine = "BLENDER_EEVEE"
scene.render.resolution_x = 1280
scene.render.resolution_y = 720
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "PNG"
scene.render.filepath = PREVIEW_PATH
scene.world.color = (0.24, 0.19, 0.13)

collections = {name: collection(name) for name in [
    "TERRAIN_BASE", "TERRAIN_SOIL", "TERRAIN_FORMATIONS",
    "AIRPORT_RUNWAY", "AIRPORT_TAXIWAYS", "AIRPORT_APRON",
    "AIRPORT_ROADS", "TERRAIN_MATERIALS", "GROUND_DRESSING",
    "REFERENCE_GUIDES",
]}

sand = material("MAT_SAND_LOOSE", (0.48, 0.38, 0.24, 1), 0.95)
soil = material("MAT_SOIL_COMPACTED", (0.34, 0.26, 0.17, 1), 0.90)
gravel = material("MAT_GRAVEL_SUBGRADE", (0.42, 0.38, 0.31, 1), 0.82)
asphalt = material("MAT_ASPHALT", (0.09, 0.105, 0.11, 1), 0.88)
concrete = material("MAT_CONCRETE", (0.47, 0.45, 0.39, 1), 0.80)
dune_mat = material("MAT_DUNE_SAND", (0.56, 0.44, 0.25, 1), 0.95)
rock_mat = material("MAT_DESERT_ROCK", (0.34, 0.30, 0.24, 1), 0.92)
guide_mat = material("MAT_REFERENCE_GUIDE", (0.25, 0.65, 0.90, 1), 0.55)

terrain = create_grid("TERRAIN_500M_BASE", collections["TERRAIN_BASE"], 500, 50)
terrain.data.materials.append(sand)

subgrade_objects = [
    create_box("SOIL_RUNWAY_SUBGRADE", collections["TERRAIN_SOIL"], (0, -200, 0.01), (456, 61, 0.15), soil),
    create_box("SOIL_APRON_SUBGRADE", collections["TERRAIN_SOIL"], (-55, -125, 0.01), (156, 86, 0.12), gravel),
]

runway = create_box("RUNWAY_440M", collections["AIRPORT_RUNWAY"], (0, -200, 0.12), (440, 45, 0.12), asphalt)
taxiway = create_box("TAXIWAY_18M", collections["AIRPORT_TAXIWAYS"], (-90, -168.75, 0.13), (18, 35, 0.10), asphalt)
apron = create_box("APRON_140M_70M", collections["AIRPORT_APRON"], (-55, -125, 0.13), (140, 70, 0.10), concrete)

roads = [
    create_box("ROAD_ACCESS_MAIN", collections["AIRPORT_ROADS"], (-100, 184.5, 0.14), (10, 131, 0.09), asphalt),
    create_box("ROAD_SERVICE_NORTH_SOUTH", collections["AIRPORT_ROADS"], (85, 20, 0.14), (10, 180, 0.09), asphalt),
    create_box("ROAD_APRON_CONNECTOR", collections["AIRPORT_ROADS"], (-15, -125, 0.14), (80, 8, 0.09), asphalt),
]

create_dune("FORMATION_DUNE_NORTHWEST", collections["TERRAIN_FORMATIONS"], (-175, 150, 0.05), (42, 18, 2.2), dune_mat)
create_dune("FORMATION_DUNE_NORTHEAST", collections["TERRAIN_FORMATIONS"], (190, 175, 0.05), (35, 14, 1.7), dune_mat)
create_dune("FORMATION_DUNE_SOUTHEAST", collections["TERRAIN_FORMATIONS"], (175, -30, 0.03), (30, 12, 1.4), dune_mat)

rock_specs = [
    ("ROCK_01", (-210, -50, 0.75), (4.0, 2.4, 1.5)),
    ("ROCK_02", (215, 85, 0.75), (3.2, 2.0, 1.2)),
    ("ROCK_03", (-195, 210, 0.75), (2.8, 1.8, 1.1)),
]
for name, position, scale in rock_specs:
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=1.0, location=position)
    obj = bpy.context.object
    obj.name = name
    obj.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.data.materials.append(rock_mat)
    move_to_collection(obj, collections["GROUND_DRESSING"])

guide = create_box("REFERENCE_500M_BOUNDARY", collections["REFERENCE_GUIDES"], (0, 0, 0.20), (500, 500, 0.03), guide_mat)
guide.hide_render = True

bpy.ops.object.camera_add(location=(420, -430, 420))
camera = bpy.context.object
camera.name = "PREVIEW_CAMERA"
camera.rotation_euler = (math.radians(48), 0, math.radians(44))
move_to_collection(camera, collections["REFERENCE_GUIDES"])
scene.camera = camera

bpy.ops.object.light_add(type="SUN", location=(150, -100, 400))
sun = bpy.context.object
sun.name = "DESERT_SUN"
sun.rotation_euler = (math.radians(28), 0, math.radians(-35))
sun.data.energy = 3.0
move_to_collection(sun, collections["REFERENCE_GUIDES"])

terrain_bounds = get_bounds(terrain)
runway_bounds = get_bounds(runway)
apron_bounds = get_bounds(apron)
taxiway_bounds = get_bounds(taxiway)

expected_bound = (-250.0, 250.0, -250.0, 250.0)
errors = []
if abs(terrain_bounds[0] - expected_bound[0]) > 0.001 or abs(terrain_bounds[1] - expected_bound[1]) > 0.001:
    errors.append("Terrain X boundary mismatch")
if abs(terrain_bounds[2] - expected_bound[2]) > 0.001 or abs(terrain_bounds[3] - expected_bound[3]) > 0.001:
    errors.append("Terrain Y boundary mismatch")
if abs(runway.dimensions.x - 440.0) > 0.001 or abs(runway.dimensions.y - 45.0) > 0.001:
    errors.append("Runway dimensions mismatch")

intersections = []
airport_objects = [runway, taxiway, apron] + roads
for index, obj_a in enumerate(airport_objects):
    bounds_a = get_bounds(obj_a)
    for obj_b in airport_objects[index + 1:]:
        bounds_b = get_bounds(obj_b)
        overlaps_xy = bounds_a[0] < bounds_b[1] and bounds_a[1] > bounds_b[0] and bounds_a[2] < bounds_b[3] and bounds_a[3] > bounds_b[2]
        if overlaps_xy:
            intersections.append(f"{obj_a.name} / {obj_b.name}")

bpy.ops.wm.save_as_mainfile(filepath=BLEND_PATH)

export_selected = [terrain, runway, taxiway, apron] + roads + subgrade_objects
bpy.ops.object.select_all(action="DESELECT")
for obj in export_selected:
    obj.select_set(True)
bpy.context.view_layer.objects.active = terrain
bpy.ops.export_scene.gltf(
    filepath=EXPORT_PATH,
    export_format="GLB",
    use_selection=True,
)

bpy.ops.render.render(write_still=True)
bpy.ops.wm.save_as_mainfile(filepath=BLEND_PATH)

validation = {
    "blender_version": bpy.app.version_string,
    "unit_system": "METRIC",
    "unit_scale": scene.unit_settings.scale_length,
    "terrain_dimensions_m": [500, 500],
    "terrain_bounds_xy": {
        "min_x": terrain_bounds[0], "max_x": terrain_bounds[1],
        "min_y": terrain_bounds[2], "max_y": terrain_bounds[3],
    },
    "runway": {
        "object": runway.name,
        "center_xy": [0, -200],
        "dimensions_m": [round(runway.dimensions.x, 3), round(runway.dimensions.y, 3)],
        "bounds_xy": [runway_bounds[0], runway_bounds[1], runway_bounds[2], runway_bounds[3]],
    },
    "taxiway": {
        "object": taxiway.name,
        "dimensions_m": [round(taxiway.dimensions.x, 3), round(taxiway.dimensions.y, 3)],
        "bounds_xy": [taxiway_bounds[0], taxiway_bounds[1], taxiway_bounds[2], taxiway_bounds[3]],
    },
    "apron": {
        "object": apron.name,
        "dimensions_m": [round(apron.dimensions.x, 3), round(apron.dimensions.y, 3)],
        "bounds_xy": [apron_bounds[0], apron_bounds[1], apron_bounds[2], apron_bounds[3]],
    },
    "planned_airport_surface_overlap_pairs": intersections,
    "validation_errors": errors,
    "blend_file": BLEND_PATH,
    "glb_file": EXPORT_PATH,
    "preview_file": PREVIEW_PATH,
}

with open(VALIDATION_PATH, "w", encoding="utf-8") as handle:
    json.dump(validation, handle, indent=2)

report = f"""# Fayid 500 m Blender terrain validation

## Workspace

Independent workspace: `Fayid_Airport_500`

This foundation does not modify or replace the existing game scene.

## Actual Blender validation

- Blender: {bpy.app.version_string}
- Unit system: Metric
- Unit scale: {scene.unit_settings.scale_length}
- Terrain size: 500 x 500 m
- Terrain bounds: X -250..250, Y -250..250
- Runway: 440 x 45 m, center (0, -200)
- Taxiway: 18 x 35 m preliminary surface
- Apron: 140 x 70 m, center (-55, -125)
- Validation errors: {len(errors)}

## Surface overlap check

The result reports planned airport surface overlap pairs. Separate top/bottom meshes are intentional only where subgrade or construction surfaces overlap vertically; arbitrary XY overlap between airport operational surfaces requires visual review.

## Generated files

- Blend: `{BLEND_PATH}`
- GLB export: `{EXPORT_PATH}`
- Preview: `{PREVIEW_PATH}`
- Validation JSON: `{VALIDATION_PATH}`

## Known limitations

- The terrain and formations are an editable foundation, not an evidence-backed site reconstruction.
- Surface weathering, masks and detailed runway markings are not included in this first phase.
- The GLB is a technical foundation export; re-import and R3F compatibility remain to be tested separately.
"""
with open(REPORT_PATH, "w", encoding="utf-8") as handle:
    handle.write(report)

print(json.dumps(validation, indent=2))
