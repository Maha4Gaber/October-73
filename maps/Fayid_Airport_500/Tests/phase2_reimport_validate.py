import bpy
import json
import os


WORKSPACE = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
BLEND_PATH = os.path.join(WORKSPACE, "Blender", "Fayid_Airport_500_Phase2_Detailed_Terrain.blend")
GLB_PATH = os.path.join(WORKSPACE, "Exports", "Fayid_Airport_500_Phase2_Terrain.glb")
RESULT_PATH = os.path.join(WORKSPACE, "Tests", "phase2_reimport_validation.json")

reopened = {
    "blend_exists": os.path.isfile(BLEND_PATH),
    "glb_exists": os.path.isfile(GLB_PATH),
    "unit_system": bpy.context.scene.unit_settings.system,
    "unit_scale": bpy.context.scene.unit_settings.scale_length,
    "mesh_count": len([obj for obj in bpy.context.scene.objects if obj.type == "MESH"]),
}

terrain = bpy.data.objects.get("TERRAIN_500M_BASE")
runway = bpy.data.objects.get("RUNWAY_440M")
apron = bpy.data.objects.get("APRON_140M_70M")
taxiway = bpy.data.objects.get("TAXIWAY_18M")

reopened["terrain_dimensions_m"] = [round(terrain.dimensions.x, 3), round(terrain.dimensions.y, 3)] if terrain else None
reopened["runway_dimensions_m"] = [round(runway.dimensions.x, 3), round(runway.dimensions.y, 3)] if runway else None
reopened["apron_dimensions_m"] = [round(apron.dimensions.x, 3), round(apron.dimensions.y, 3)] if apron else None
reopened["taxiway_dimensions_m"] = [round(taxiway.dimensions.x, 3), round(taxiway.dimensions.y, 3)] if taxiway else None

material_names = sorted([mat.name for mat in bpy.data.materials if mat.name.startswith("MAT_")])
reopened["material_count"] = len(material_names)
reopened["materials"] = material_names

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.gltf(filepath=GLB_PATH)

imported_meshes = [obj for obj in bpy.context.scene.objects if obj.type == "MESH"]
imported_names = sorted(obj.name for obj in imported_meshes)
reimported = {
    "glb_import_succeeded": len(imported_meshes) > 0,
    "imported_mesh_count": len(imported_meshes),
    "required_objects_present": all(name in bpy.data.objects for name in [
        "TERRAIN_500M_BASE", "RUNWAY_440M", "TAXIWAY_18M",
        "APRON_140M_70M", "GRAVEL_PATCH_NW",
        "SOIL_PATCH_W", "RUBBLE_PATCH_WORKSHOP",
    ]),
    "imported_objects": imported_names,
}

with open(RESULT_PATH, "w", encoding="utf-8") as handle:
    json.dump({"reopened_phase2_blend": reopened, "reimported_phase2_glb": reimported}, handle, indent=2)

print(json.dumps({"reopened_phase2_blend": reopened, "reimported_phase2_glb": reimported}, indent=2))
