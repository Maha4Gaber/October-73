import bpy
import json
import os


WORKSPACE = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
BLEND_PATH = os.path.join(WORKSPACE, "Blender", "Fayid_Airport_500_Phase5_Vegetation_Props.blend")
GLB_PATH = os.path.join(WORKSPACE, "Exports", "Fayid_Airport_500_Phase5_Vegetation_Props.glb")
RESULT_PATH = os.path.join(WORKSPACE, "Tests", "phase5_reimport_validation.json")

reopened = {
    "blend_exists": os.path.isfile(BLEND_PATH),
    "glb_exists": os.path.isfile(GLB_PATH),
    "unit_system": bpy.context.scene.unit_settings.system,
    "unit_scale": bpy.context.scene.unit_settings.scale_length,
    "mesh_count": len([obj for obj in bpy.context.scene.objects if obj.type == "MESH"]),
    "ph5_object_count": len([obj for obj in bpy.data.objects if obj.name.startswith("PH5_")]),
    "ph5_collection_count": len([coll for coll in bpy.data.collections if coll.name.startswith("POPULATION_") or coll.name in ("DESERT_SHRUBS", "DRY_GRASS_PATCHES", "GROUND_STONES", "ROCK_CLUSTERS", "MILITARY_PROPS")]),
}

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.gltf(filepath=GLB_PATH)

imported_meshes = [obj for obj in bpy.context.scene.objects if obj.type == "MESH"]
required = [
    "TERRAIN_500M_BASE", "RUNWAY_440M", "TAXIWAY_18M", "APRON_140M_70M",
]
required = required + [name for name in [
    "PH5_DESERT_SHRUB_1", "PH5_DRY_GRASS_PATCH_1", "PH5_DESERT_ROCK_1",
    "PH5_GRAVEL_PATCH_1", "PH5_WOODEN_CRATE_1", "PH5_METAL_STORAGE_BOX_2",
    "PH5_SUPPLY_BARREL_3", "PH5_SANDBAG_1_1", "PH5_SERVICE_TROLLEY_1",
] if name in bpy.data.objects]

reimported = {
    "glb_import_succeeded": len(imported_meshes) > 0,
    "imported_mesh_count": len(imported_meshes),
    "required_objects_present": all(name in bpy.data.objects for name in required),
    "imported_ph5_object_count": len([obj for obj in bpy.data.objects if obj.name.startswith("PH5_")]),
    "imported_objects_sample": sorted(obj.name for obj in imported_meshes)[:60],
}

with open(RESULT_PATH, "w", encoding="utf-8") as handle:
    json.dump({"reopened_phase5_blend": reopened, "reimported_phase5_glb": reimported}, handle, indent=2)
print(json.dumps({"reopened_phase5_blend": reopened, "reimported_phase5_glb": reimported}, indent=2))
