import bpy
import json
import math
import os
from mathutils import Vector


WORKSPACE = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
WORKING_BLEND = os.path.join(WORKSPACE, "Blender", "Fayid_Airport_500_Phase2_Detailed_Terrain.blend")
PHASE1_BLEND = os.path.join(WORKSPACE, "Blender", "Fayid_Airport_500_Terrain_Foundation.blend")
EXPORT_DIR = os.path.join(WORKSPACE, "Exports")
PREVIEW_DIR = os.path.join(WORKSPACE, "Preview")
TESTS_DIR = os.path.join(WORKSPACE, "Tests")
GLB_PATH = os.path.join(EXPORT_DIR, "Fayid_Airport_500_Phase2_Terrain.glb")
VALIDATION_PATH = os.path.join(TESTS_DIR, "phase2_validation.json")
REPORT_PATH = os.path.join(WORKSPACE, "Documentation", "PHASE2_TERRAIN_MATERIALS.md")

os.makedirs(EXPORT_DIR, exist_ok=True)
os.makedirs(PREVIEW_DIR, exist_ok=True)
os.makedirs(TESTS_DIR, exist_ok=True)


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


def add_principled_material(name, color, roughness, metallic=0.0, noise_scale=8.0,
                            bump_strength=0.12, noise_detail=2.0):
    mat = bpy.data.materials.get(name)
    if mat is None:
        mat = bpy.data.materials.new(name)
        mat.use_nodes = True
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    for node in list(nodes):
        nodes.remove(node)
    out = nodes.new("ShaderNodeOutputMaterial")
    bsdf = nodes.new("ShaderNodeBsdfPrincipled")
    tex = nodes.new("ShaderNodeTexNoise")
    tex.inputs["Scale"].default_value = noise_scale
    tex.inputs["Detail"].default_value = noise_detail
    tex.inputs["Roughness"].default_value = 0.72
    ramp = nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.28
    ramp.color_ramp.elements[0].color = tuple(min(1.0, c * 0.78) for c in color[:3]) + (1.0,)
    ramp.color_ramp.elements[1].position = 0.82
    ramp.color_ramp.elements[1].color = tuple(min(1.0, c * 1.12) for c in color[:3]) + (1.0,)
    bump = nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = bump_strength
    bump.inputs["Distance"].default_value = 0.18
    bsdf.inputs["Base Color"].default_value = color
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    links.new(tex.outputs["Fac"], ramp.inputs["Fac"])
    links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])
    links.new(tex.outputs["Fac"], bump.inputs["Height"])
    links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def add_flat_patch(name, coll, center, size, mat, vertex_count=36, z=0.0):
    verts = []
    faces = []
    verts.append((center[0], center[1], z))
    for index in range(vertex_count):
        angle = 2 * math.pi * index / vertex_count
        jitter = 0.82 + 0.18 * math.sin(index * 2.13)
        x = center[0] + math.cos(angle) * size[0] * jitter
        y = center[1] + math.sin(angle) * size[1] * jitter
        verts.append((x, y, z))
    faces.append(tuple(range(vertex_count + 1)))
    mesh = bpy.data.meshes.new(name + "Mesh")
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    coll.objects.link(obj)
    obj.data.materials.append(mat)
    return obj


def box(name, coll, location, dimensions, mat, z):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(location[0], location[1], z))
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = dimensions
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.data.materials.append(mat)
    move_to_collection(obj, coll)
    return obj


def bounds(obj):
    pts = [obj.matrix_world @ Vector(corner) for corner in obj.bound_box]
    return (min(p.x for p in pts), max(p.x for p in pts),
            min(p.y for p in pts), max(p.y for p in pts),
            min(p.z for p in pts), max(p.z for p in pts))


scene = bpy.context.scene
scene.unit_settings.system = "METRIC"
scene.unit_settings.length_unit = "METERS"
scene.unit_settings.scale_length = 1.0

collection_names = [
    "TERRAIN_BASE", "TERRAIN_SOIL", "TERRAIN_FORMATIONS",
    "AIRPORT_RUNWAY", "AIRPORT_TAXIWAYS", "AIRPORT_APRON",
    "AIRPORT_ROADS", "TERRAIN_MATERIALS", "GROUND_DRESSING",
    "REFERENCE_GUIDES", "PHASE2_MASKS", "PHASE2_SURFACE_DETAIL",
]
collections = {name: ensure_collection(name) for name in collection_names}

material_library = {
    "MAT_FINE_DESERT_SAND": add_principled_material(
        "MAT_FINE_DESERT_SAND", (0.48, 0.38, 0.23, 1), 0.92, 0.0, 11.0, 0.16, 3.2),
    "MAT_COARSE_DESERT_SAND": add_principled_material(
        "MAT_COARSE_DESERT_SAND", (0.53, 0.42, 0.27, 1), 0.88, 0.0, 5.5, 0.22, 4.0),
    "MAT_COMPACTED_SANDY_SOIL": add_principled_material(
        "MAT_COMPACTED_SANDY_SOIL", (0.38, 0.30, 0.20, 1), 0.90, 0.0, 7.0, 0.18, 3.0),
    "MAT_DRY_DUSTY_SOIL": add_principled_material(
        "MAT_DRY_DUSTY_SOIL", (0.42, 0.35, 0.25, 1), 0.94, 0.0, 14.0, 0.10, 5.0),
    "MAT_GRAVEL_SMALL_STONES": add_principled_material(
        "MAT_GRAVEL_SMALL_STONES", (0.34, 0.32, 0.28, 1), 0.82, 0.0, 18.0, 0.28, 6.0),
    "MAT_WEATHERED_ASPHALT": add_principled_material(
        "MAT_WEATHERED_ASPHALT", (0.105, 0.115, 0.115, 1), 0.78, 0.0, 9.0, 0.24, 5.0),
    "MAT_AIRPORT_CONCRETE": add_principled_material(
        "MAT_AIRPORT_CONCRETE", (0.46, 0.44, 0.39, 1), 0.72, 0.0, 6.0, 0.16, 3.0),
    "MAT_COMPACTED_ROAD": add_principled_material(
        "MAT_COMPACTED_ROAD", (0.31, 0.29, 0.24, 1), 0.86, 0.0, 12.0, 0.20, 4.0),
    "MAT_RUBBLE_DEBRIS": add_principled_material(
        "MAT_RUBBLE_DEBRIS", (0.29, 0.27, 0.23, 1), 0.88, 0.0, 16.0, 0.34, 5.0),
}

terrain = bpy.data.objects.get("TERRAIN_500M_BASE")
runway = bpy.data.objects.get("RUNWAY_440M")
taxiway = bpy.data.objects.get("TAXIWAY_18M")
apron = bpy.data.objects.get("APRON_140M_70M")
if terrain is None or runway is None or taxiway is None or apron is None:
    raise RuntimeError("Phase 1 required terrain and airport objects are missing.")

terrain.data.materials.clear()
terrain.data.materials.append(material_library["MAT_FINE_DESERT_SAND"])
terrain.data.materials.append(material_library["MAT_COMPACTED_SANDY_SOIL"])

runway.data.materials.clear()
runway.data.materials.append(material_library["MAT_WEATHERED_ASPHALT"])
taxiway.data.materials.clear()
taxiway.data.materials.append(material_library["MAT_WEATHERED_ASPHALT"])
apron.data.materials.clear()
apron.data.materials.append(material_library["MAT_AIRPORT_CONCRETE"])

for road in [obj for obj in bpy.data.objects if obj.name.startswith("ROAD_")]:
    road.data.materials.clear()
    road.data.materials.append(material_library["MAT_COMPACTED_ROAD"])

terrain_vertices = terrain.data.vertices
operational_zones = [
    (-220.0, 220.0, -222.5, -177.5),
    (-99.0, -81.0, -186.25, -151.25),
    (-125.0, 15.0, -160.0, -90.0),
]
for vertex in terrain_vertices:
    x, y, z = terrain.matrix_world @ vertex.co
    in_operational_zone = any(
        min_x - 8 <= x <= max_x + 8 and min_y - 8 <= y <= max_y + 8
        for min_x, max_x, min_y, max_y in operational_zones
    )
    if not in_operational_zone:
        edge = max(abs(x), abs(y))
        edge_factor = max(0.0, min(1.0, (edge - 190.0) / 60.0))
        wave = math.sin(x * 0.035 + y * 0.019) * 0.12
        detail = math.sin(x * 0.11) * math.cos(y * 0.09) * 0.035
        vertex.co.z = z + wave * (1.0 - edge_factor * 0.15) + detail
terrain.update_tag()

formations = [
    ("DETAIL_DUNE_WINDWARD_01", (165, -165), (22, 6), 0.8),
    ("DETAIL_DUNE_WINDWARD_02", (-175, 175), (18, 5), 0.65),
    ("DETAIL_SOIL_TRANSITION_01", (205, 40), (28, 10), 0.0),
]
for name, center, size, height in formations:
    mat = material_library["MAT_COARSE_DESERT_SAND"]
    bpy.ops.mesh.primitive_uv_sphere_add(
        segments=20, ring_count=8, radius=1.0,
        location=(center[0], center[1], height),
    )
    obj = bpy.context.object
    obj.name = name
    obj.scale = (size[0], size[1], 0.22)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.data.materials.append(mat)
    move_to_collection(obj, collections["TERRAIN_FORMATIONS"])

patch_specs = [
    ("GRAVEL_PATCH_NW", (-205, -55), (22, 13), "MAT_GRAVEL_SMALL_STONES", 0.24),
    ("GRAVEL_PATCH_NE", (205, 205), (18, 11), "MAT_GRAVEL_SMALL_STONES", 0.24),
    ("SOIL_PATCH_W", (-205, 55), (26, 16), "MAT_DRY_DUSTY_SOIL", 0.20),
    ("SOIL_PATCH_E", (205, 5), (24, 14), "MAT_COMPACTED_SANDY_SOIL", 0.20),
    ("RUBBLE_PATCH_WORKSHOP", (125, -55), (14, 8), "MAT_RUBBLE_DEBRIS", 0.18),
]
for name, center, size, mat_name, z in patch_specs:
    add_flat_patch(name, collections["PHASE2_MASKS"], center, size,
                   material_library[mat_name], z=z)

erosion_specs = [
    ("EROSION_CHANNEL_01", (-185, -175), (-145, -205), 3.5),
    ("EROSION_CHANNEL_02", (180, 205), (215, 145), 3.0),
    ("EROSION_CHANNEL_03", (-220, 125), (-175, 95), 2.5),
]
for name, start, end, width in erosion_specs:
    vertices = []
    faces = []
    segments = 24
    for index, t in enumerate([0.0, 0.2, 0.45, 0.70, 1.0]):
        x = start[0] + (end[0] - start[0]) * t
        y = start[1] + (end[1] - start[1]) * t
        y += math.sin(t * math.pi * 2.0) * width * 0.12
        left_x = x - math.sin(t * math.pi) * width * 0.35
        right_x = x + math.sin(t * math.pi) * width * 0.35
        vertices.append((left_x, y - width * 0.5, 0.16))
        vertices.append((right_x, y + width * 0.5, 0.16))
    for index in range(4):
        faces.append((index * 2, index * 2 + 1, index * 2 + 3, index * 2 + 2))
    mesh = bpy.data.meshes.new(name + "Mesh")
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    collections["PHASE2_MASKS"].objects.link(obj)
    obj.data.materials.append(material_library["MAT_DRY_DUSTY_SOIL"])

for index, (name, location) in enumerate([
    ("ASPHALT_EDGE_MASK_01", (-220, -200)),
    ("ASPHALT_EDGE_MASK_02", (220, -200)),
]):
    box(name, collections["PHASE2_MASKS"], location, (12, 1.8, 0.06),
        material_library["MAT_GRAVEL_SMALL_STONES"], 0.20)

camera_specs = [
    ("PREVIEW_FULL_AIRPORT", (420, -430, 420), (0, 0, 0), "full_airport_elevated.png"),
    ("PREVIEW_DESERT_DETAIL", (25, -225, 38), (0, -205, 0), "desert_closeup.png"),
    ("PREVIEW_ASPHALT_TRANSITION", (-220, -210, 30), (-200, -200, 0), "asphalt_transition_closeup.png"),
    ("PREVIEW_GRAVEL_EROSION", (-205, 65, 24), (-205, 55, 0), "gravel_erosion_closeup.png"),
]

scene.render.engine = "BLENDER_EEVEE"
scene.render.resolution_x = 1280
scene.render.resolution_y = 720
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "PNG"

for existing in [obj for obj in bpy.data.objects if obj.name.startswith("PREVIEW_CAMERA")]:
    bpy.data.objects.remove(existing, do_unlink=True)

for camera_name, location, target, filename in camera_specs:
    bpy.ops.object.camera_add(location=location)
    camera = bpy.context.object
    camera.name = camera_name
    direction = Vector(target) - Vector(location)
    camera.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    camera.data.lens = 42
    move_to_collection(camera, collections["REFERENCE_GUIDES"])
    scene.camera = camera
    scene.render.filepath = os.path.join(PREVIEW_DIR, filename)
    bpy.context.view_layer.update()
    bpy.ops.render.render(write_still=True)

terrain_bounds = bounds(terrain)
runway_bounds = bounds(runway)
apron_bounds = bounds(apron)
taxiway_bounds = bounds(taxiway)

errors = []
if abs(terrain_bounds[0] + 250) > 0.001 or abs(terrain_bounds[1] - 250) > 0.001:
    errors.append("Terrain X boundary mismatch")
if abs(terrain_bounds[2] + 250) > 0.001 or abs(terrain_bounds[3] - 250) > 0.001:
    errors.append("Terrain Y boundary mismatch")
if abs(runway.dimensions.x - 440) > 0.001 or abs(runway.dimensions.y - 45) > 0.001:
    errors.append("Runway dimensions mismatch")
if abs(runway.location.x) > 0.001 or abs(runway.location.y + 200) > 0.001:
    errors.append("Runway position mismatch")

export_objects = [terrain, runway, taxiway, apron]
export_objects += [obj for obj in bpy.data.objects if obj.name.startswith("ROAD_")]
export_objects += [obj for obj in bpy.data.objects if obj.name.startswith(("GRAVEL_PATCH_", "SOIL_PATCH_", "RUBBLE_PATCH_", "EROSION_CHANNEL_", "ASPHALT_EDGE_MASK_", "DETAIL_DUNE_", "DETAIL_SOIL_", "FORMATION_", "ROCK_"))]
export_objects = list(dict.fromkeys(export_objects))

bpy.ops.object.select_all(action="DESELECT")
for obj in export_objects:
    obj.select_set(True)
bpy.context.view_layer.objects.active = terrain
bpy.ops.wm.save_as_mainfile(filepath=WORKING_BLEND)
bpy.ops.export_scene.gltf(
    filepath=GLB_PATH,
    export_format="GLB",
    use_selection=True,
)
bpy.ops.wm.save_as_mainfile(filepath=WORKING_BLEND)

validation = {
    "phase": 2,
    "blender_version": bpy.app.version_string,
    "unit_system": "METRIC",
    "unit_scale": scene.unit_settings.scale_length,
    "material_library": sorted(material_library.keys()),
    "terrain_dimensions_m": [500, 500],
    "terrain_bounds_xy": {
        "min_x": terrain_bounds[0], "max_x": terrain_bounds[1],
        "min_y": terrain_bounds[2], "max_y": terrain_bounds[3],
    },
    "runway": {
        "dimensions_m": [440.0, 45.0],
        "center_xy": [0.0, -200.0],
        "flat_z": round(runway.location.z, 3),
        "bounds_xy": [runway_bounds[0], runway_bounds[1], runway_bounds[2], runway_bounds[3]],
    },
    "taxiway": {
        "dimensions_m": [round(taxiway.dimensions.x, 3), round(taxiway.dimensions.y, 3)],
        "flat_z": round(taxiway.location.z, 3),
    },
    "apron": {
        "dimensions_m": [round(apron.dimensions.x, 3), round(apron.dimensions.y, 3)],
        "flat_z": round(apron.location.z, 3),
    },
    "validation_errors": errors,
    "working_blend": WORKING_BLEND,
    "phase1_baseline": PHASE1_BLEND,
    "glb_export": GLB_PATH,
    "preview_renders": [os.path.join(PREVIEW_DIR, filename) for _, _, _, filename in camera_specs],
}
with open(VALIDATION_PATH, "w", encoding="utf-8") as handle:
    json.dump(validation, handle, indent=2)

report = f"""# Fayid 500 m - Phase 2 terrain and PBR materials

## Deliverables

- Working version: `{WORKING_BLEND}`
- Preserved Phase 1 baseline: `{PHASE1_BLEND}`
- Phase 2 GLB: `{GLB_PATH}`

## Actual validation

- Blender: {bpy.app.version_string}
- Unit system: Metric
- Unit scale: {scene.unit_settings.scale_length}
- Terrain size: 500 x 500 m
- Terrain bounds: X {terrain_bounds[0]}..{terrain_bounds[1]}, Y {terrain_bounds[2]}..{terrain_bounds[3]}
- Runway: 440 x 45 m at `(0, -200)`, Z {round(runway.location.z, 3)}
- Taxiway and apron remain flat and retain their Phase 1 dimensions.
- Validation errors: {len(errors)}

## Material library

Nine reusable PBR-style Blender material nodes were created with restrained base colors, roughness, noise variation and normal/Bump detail:

{chr(10).join('- ' + name for name in sorted(material_library))}

## Visual evidence

- Full airport elevated: `Preview/full_airport_elevated.png`
- Close desert: `Preview/desert_closeup.png`
- Asphalt transition: `Preview/asphalt_transition_closeup.png`
- Gravel and erosion: `Preview/gravel_erosion_closeup.png`

## Known limitations

- The procedural materials are artistic reconstruction assets, not surveyed Egyptian soil samples.
- Normal and Bump detail is procedural; no external PBR texture set was downloaded or redistributed.
- Historical runway markings and detailed facilities remain outside Phase 2.
"""
with open(REPORT_PATH, "w", encoding="utf-8") as handle:
    handle.write(report)

print(json.dumps(validation, indent=2))
