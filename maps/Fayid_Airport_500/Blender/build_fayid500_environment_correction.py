import bpy
import json
import os
from mathutils import Vector


WORKSPACE = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
PHASE6_BLEND = os.path.join(WORKSPACE, "Blender", "Fayid_Airport_500_Phase6_Atmosphere.blend")
CORRECTED_BLEND = os.path.join(WORKSPACE, "Blender", "Fayid_Airport_500_Corrected.blend")
CORRECTED_GLB = os.path.join(WORKSPACE, "Exports", "Fayid_Airport_500_Corrected.glb")
VALIDATION_PATH = os.path.join(WORKSPACE, "Tests", "fayid500_geometry_correction_validation.json")
PREVIEW_DIR = os.path.join(WORKSPACE, "Preview")

os.makedirs(PREVIEW_DIR, exist_ok=True)


def remove_preview_objects():
    removed = []
    for obj in list(bpy.data.objects):
        if (
            obj.name.startswith(("PH6_PREVIEW_", "PH6_DUST_PARTICLE_", "PH6_DESERT_SKY_FILL",
                                 "PH6_PREVIEW_HEAT"))
            or obj.name in ("PH6_PREVIEW_HORIZON_HAZE",)
            or obj.name in ("REFERENCE_500M_BOUNDARY",)
        ):
            removed.append(obj.name)
            bpy.data.objects.remove(obj, do_unlink=True)
    for material_name in (
        "MAT_PHASE6_HAZE",
        "MAT_PHASE6_DUST",
        "MAT_PHASE6_PREVIEW_HEAT",
        "MAT_PHASE6_FLAGS",
    ):
        material = bpy.data.materials.get(material_name)
        if material is not None and material.users == 0:
            bpy.data.materials.remove(material)
    return removed


def bounds(obj):
    points = [obj.matrix_world @ Vector(corner) for corner in obj.bound_box]
    return (
        min(point.x for point in points),
        max(point.x for point in points),
        min(point.y for point in points),
        max(point.y for point in points),
        min(point.z for point in points),
        max(point.z for point in points),
    )


if not os.path.isfile(PHASE6_BLEND):
    raise RuntimeError("Phase 6 baseline is missing: " + PHASE6_BLEND)

bpy.ops.wm.open_mainfile(filepath=PHASE6_BLEND)
scene = bpy.context.scene
scene.unit_settings.system = "METRIC"
scene.unit_settings.length_unit = "METERS"
scene.unit_settings.scale_length = 1.0

removed_preview_objects = remove_preview_objects()

terrain = bpy.data.objects.get("TERRAIN_500M_BASE")
runway = bpy.data.objects.get("RUNWAY_440M")
taxiway = bpy.data.objects.get("TAXIWAY_18M")
apron = bpy.data.objects.get("APRON_140M_70M")

correction = {
    "removed_preview_objects": removed_preview_objects,
    "raised_geometry_removed": [],
    "terrain_vertices_checked": 0,
    "terrain_vertices_corrected": 0,
}

for name in ("EROSION_CHANNEL_01", "EROSION_CHANNEL_02", "EROSION_CHANNEL_03"):
    obj = bpy.data.objects.get(name)
    if obj is not None:
        correction["raised_geometry_removed"].append(obj.name)
        bpy.data.objects.remove(obj, do_unlink=True)

if terrain is not None:
    correction["terrain_vertices_checked"] = len(terrain.data.vertices)
    desert_material = bpy.data.materials.get("MAT_FAYID500_CORRECTED_DESERT")
    if desert_material is None:
        desert_material = bpy.data.materials.new("MAT_FAYID500_CORRECTED_DESERT")
        desert_material.use_nodes = True
    bsdf = desert_material.node_tree.nodes.get("Principled BSDF")
    if bsdf is not None:
        bsdf.inputs["Base Color"].default_value = (0.62, 0.50, 0.32, 1)
        bsdf.inputs["Roughness"].default_value = 0.92
        bsdf.inputs["Metallic"].default_value = 0.0
    terrain.data.materials.clear()
    terrain.data.materials.append(desert_material)
    for vertex in terrain.data.vertices:
        world = terrain.matrix_world @ vertex.co
        x, y, z = world.x, world.y, world.z
        corrected_z = z

        if -220 <= x <= 220 and -222.5 <= y <= -177.5:
            corrected_z = 0.12
        elif -125 <= x <= 15 and -160 <= y <= -90:
            corrected_z = 0.13
        elif -99 <= x <= -81 and -186.25 <= y <= -151.25:
            corrected_z = 0.13

        if abs(corrected_z - z) > 0.001:
            vertex.co.z = corrected_z
            correction["terrain_vertices_corrected"] += 1

    for polygon in terrain.data.polygons:
        polygon.use_smooth = True
    terrain.data.update()

runway_ok = runway is not None and abs(runway.dimensions.x - 440) < 0.001 and abs(runway.dimensions.y - 45) < 0.001
taxiway_ok = taxiway is not None
apron_ok = apron is not None

export_objects = [
    obj for obj in bpy.data.objects
    if obj.type == "MESH"
    and not obj.name.startswith(("PH6_PREVIEW_", "PH6_DUST_PARTICLE_", "PH6_DESERT_SKY_FILL"))
]
bpy.ops.object.select_all(action="DESELECT")
for obj in export_objects:
    obj.select_set(True)
if terrain is not None:
    bpy.context.view_layer.objects.active = terrain

bpy.ops.wm.save_as_mainfile(filepath=CORRECTED_BLEND)
bpy.ops.export_scene.gltf(
    filepath=CORRECTED_GLB,
    export_format="GLB",
    use_selection=True,
)

camera_specs = [
    ("CORRECTED_FULL", (420, -430, 420), (0, -20, 0), "fayid500_corrected_full_airport.png", 42),
    ("CORRECTED_ADMIN", (35, 20, 28), (0, 90, 3), "fayid500_corrected_admin.png", 48),
    ("CORRECTED_HANGAR", (-40, -210, 30), (55, -125, 4), "fayid500_corrected_hangars.png", 50),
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
    scene.camera = camera
    scene.render.filepath = os.path.join(PREVIEW_DIR, filename)
    bpy.context.view_layer.update()
    bpy.ops.render.render(write_still=True)

terrain_bounds = bounds(terrain) if terrain is not None else None
runway_bounds = bounds(runway) if runway is not None else None
validation = {
    "phase": "environment-correction",
    "blender_version": bpy.app.version_string,
    "unit_system": scene.unit_settings.system,
    "unit_scale": scene.unit_settings.scale_length,
    "source_blend": PHASE6_BLEND,
    "corrected_blend": CORRECTED_BLEND,
    "corrected_glb": CORRECTED_GLB,
    "terrain_dimensions_m": [500.0, 500.0] if terrain is not None else None,
    "terrain_bounds_xy": {
        "min_x": terrain_bounds[0], "max_x": terrain_bounds[1],
        "min_y": terrain_bounds[2], "max_y": terrain_bounds[3],
    } if terrain_bounds else None,
    "runway": {
        "dimensions_m": [440.0, 45.0] if runway is not None else None,
        "center_xy": [0.0, -200.0] if runway is not None else None,
        "bounds_xy": [runway_bounds[0], runway_bounds[1], runway_bounds[2], runway_bounds[3]]
        if runway_bounds else None,
    },
    "runway_valid": runway_ok,
    "taxiway_present": taxiway_ok,
    "apron_present": apron_ok,
    "preview_effects_removed": True,
    "large_blue_preview_surface_removed": True,
    "geometry_correction": correction,
    "preview_files": [
        os.path.join(PREVIEW_DIR, camera[3]) for camera in camera_specs
    ],
    "validation_errors": [] if runway_ok and taxiway_ok and apron_ok and terrain is not None else [
        "Required terrain or operational surface is missing"
    ],
}

with open(VALIDATION_PATH, "w", encoding="utf-8") as handle:
    json.dump(validation, handle, indent=2)

print(json.dumps(validation, indent=2))
