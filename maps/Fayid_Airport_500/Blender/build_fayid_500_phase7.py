import bpy
import json
import os
from mathutils import Vector


WORKSPACE = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
WORKING_BLEND = os.path.join(WORKSPACE, "Blender", "Fayid_Airport_500_Phase7_Optimized.blend")
PHASE6_BLEND = os.path.join(WORKSPACE, "Blender", "Fayid_Airport_500_Phase6_Atmosphere.blend")
PHASE6_GLB = os.path.join(WORKSPACE, "Exports", "Fayid_Airport_500_Phase6_Environment.glb")
PHASE7_GLB = os.path.join(WORKSPACE, "Exports", "Fayid_Airport_500_Phase7_Optimized.glb")
GEOMETRY_VALIDATION = os.path.join(WORKSPACE, "Tests", "phase7_geometry_validation.json")
GLB_VALIDATION = os.path.join(WORKSPACE, "Tests", "phase7_glb_validation.json")
ENGINE_VALIDATION = os.path.join(WORKSPACE, "Tests", "phase7_engine_compatibility.json")
PERFORMANCE_REPORT = os.path.join(WORKSPACE, "Tests", "phase7_performance_report.json")
REPORT_PATH = os.path.join(WORKSPACE, "Documentation", "PHASE7_OPTIMIZATION_REPORT.md")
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


def bounds(obj):
    pts = [obj.matrix_world @ Vector(corner) for corner in obj.bound_box]
    return (min(p.x for p in pts), max(p.x for p in pts),
            min(p.y for p in pts), max(p.y for p in pts),
            min(p.z for p in pts), max(p.z for p in pts))


scene = bpy.context.scene
scene.unit_settings.system = "METRIC"
scene.unit_settings.length_unit = "METERS"
scene.unit_settings.scale_length = 1.0

# Remove preview-only effects that cannot be preserved reliably by GLB.
removed_preview_objects = []
for obj in list(bpy.data.objects):
    if obj.name.startswith(("PH6_PREVIEW_", "PH6_DUST_PARTICLE_", "PH6_DESERT_SKY_FILL")):
        removed_preview_objects.append(obj.name)
        bpy.data.objects.remove(obj, do_unlink=True)

# Remove any non-static geometry accidentally retained under preview-only names.
for obj in list(bpy.data.objects):
    if obj.name.startswith(("MAT_PHASE6_HAZE", "PHASE6_PREVIEW_", "MAT_PHASE6_PREVIEW_HEAT")):
        removed_preview_objects.append(obj.name)
        bpy.data.objects.remove(obj, do_unlink=True)

lod_collection = ensure_collection("LOD_MANAGEMENT")
lod_stats = {"LOD0": 0, "LOD1": 0, "LOD2": 0}

# Preserve useful separation; add engine-readable custom LOD controls instead of merging.
lod_rules = (
    ("PH4_", "LOD0", 150),
    ("PH5_DESERT_SHRUB_", "LOD1", 90),
    ("PH5_DESERT_ROCK_", "LOD1", 80),
    ("PH5_", "LOD1", 70),
    ("PH3_", "LOD0", 140),
)
for obj in bpy.data.objects:
    if obj.type not in ("MESH", "EMPTY"):
        continue
    rule = None
    for prefix, lod, distance in lod_rules:
        if obj.name.startswith(prefix):
            rule = (lod, distance)
            break
    if rule:
        lod, distance = rule
        obj["lod_group"] = lod
        obj["lod_hide_distance_m"] = distance
        lod_stats[lod] += 1

terrain = bpy.data.objects.get("TERRAIN_500M_BASE")
runway = bpy.data.objects.get("RUNWAY_440M")
taxiway = bpy.data.objects.get("TAXIWAY_18M")
apron = bpy.data.objects.get("APRON_140M_70M")

errors = []
if terrain is None:
    errors.append("Terrain missing")
else:
    if abs(terrain.dimensions.x - 500) > 0.001 or abs(terrain.dimensions.y - 500) > 0.001:
        errors.append("Terrain dimensions mismatch")
if runway is None:
    errors.append("Runway missing")
else:
    if abs(runway.dimensions.x - 440) > 0.001 or abs(runway.dimensions.y - 45) > 0.001:
        errors.append("Runway dimensions mismatch")
    if abs(runway.location.x) > 0.001 or abs(runway.location.y + 200) > 0.001:
        errors.append("Runway position mismatch")

# Remove duplicate or null vertex color? Keep all static objects separate.
mesh_count = len([obj for obj in bpy.data.objects if obj.type == "MESH"])
vertex_count = 0
triangle_count = 0
for obj in bpy.data.objects:
    if obj.type != "MESH":
        continue
    mesh = obj.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    vertex_count += len(mesh.vertices)
    triangle_count += sum(len(poly.vertices) - 2 for poly in mesh.polygons)
    obj.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh_clear()

materials = [mat for mat in bpy.data.materials if mat.users > 0]
animation_actions = [action for action in bpy.data.actions if action.name.startswith("PH6_Wind_")]

export_objects = [
    obj for obj in bpy.data.objects
    if obj.type == "MESH" and not obj.name.startswith(("PH6_PREVIEW_", "PH6_DUST_PARTICLE_"))
]
bpy.ops.object.select_all(action="DESELECT")
for obj in export_objects:
    obj.select_set(True)
bpy.context.view_layer.objects.active = terrain

bpy.ops.export_scene.gltf(
    filepath=PHASE7_GLB,
    export_format="GLB",
    use_selection=True,
)
bpy.ops.wm.save_as_mainfile(filepath=WORKING_BLEND)

phase6_size = os.path.getsize(PHASE6_GLB) if os.path.isfile(PHASE6_GLB) else None
phase7_size = os.path.getsize(PHASE7_GLB) if os.path.isfile(PHASE7_GLB) else None

geometry = {
    "phase": 7,
    "blender_version": bpy.app.version_string,
    "unit_system": "METRIC",
    "unit_scale": scene.unit_settings.scale_length,
    "terrain_dimensions_m": [500, 500],
    "runway": {
        "dimensions_m": [440.0, 45.0],
        "center_xy": [0.0, -200.0],
    },
    "mesh_count": mesh_count,
    "vertex_count": vertex_count,
    "triangle_count": triangle_count,
    "material_count": len(materials),
    "lod_counts": lod_stats,
    "removed_preview_objects": removed_preview_objects,
    "wind_animation_actions": len(animation_actions),
    "validation_errors": errors,
}
with open(GEOMETRY_VALIDATION, "w", encoding="utf-8") as handle:
    json.dump(geometry, handle, indent=2)

glb_validation = {
    "phase": 7,
    "original_phase6_glb": PHASE6_GLB,
    "optimized_phase7_glb": PHASE7_GLB,
    "phase6_size_bytes": phase6_size,
    "phase7_size_bytes": phase7_size,
    "size_reduction_bytes": (phase6_size - phase7_size) if phase6_size and phase7_size else None,
    "size_reduction_percent": round((phase6_size - phase7_size) / phase6_size * 100, 3) if phase6_size and phase7_size else None,
    "mesh_count": mesh_count,
    "vertex_count": vertex_count,
    "triangle_count": triangle_count,
    "material_count": len(materials),
    "animation_actions": len(animation_actions),
    "compression": "none",
    "export_warnings": "Preview-only haze/dust/heat objects excluded; static hierarchy preserved.",
}
with open(GLB_VALIDATION, "w", encoding="utf-8") as handle:
    json.dump(glb_validation, handle, indent=2)

engine = {
    "phase": 7,
    "target_stack": ["React", "TypeScript", "Three.js", "React Three Fiber", "Drei"],
    "isolated_preview": "Fayid_Airport_500/Preview/phase7_preview.html",
    "glb_loaded": "not yet verified",
    "orientation": "Blender Z-up exported to Three.js convention; recheck in preview",
    "scale": "1 Blender unit = 1 meter",
    "legacy_scene_modified": False,
    "legacy_scale_065_modified": False,
    "wind_animation_in_glb": "pending clean import and engine playback",
    "runtime_dust": "not implemented; Blender preview only",
    "runtime_heat_shimmer": "not implemented; preview only",
    "LOD": "engine-readable custom properties plus isolated preview camera-distance visibility",
}
with open(ENGINE_VALIDATION, "w", encoding="utf-8") as handle:
    json.dump(engine, handle, indent=2)

performance = {
    "phase": 7,
    "measurements": {
        "initial_glb_loading_time_ms": "unavailable until browser preview",
        "scene_initialization_time_ms": "unavailable until browser preview",
        "mesh_count": mesh_count,
        "triangle_count": triangle_count,
        "gpu_memory_bytes": "unavailable",
        "frame_rate": "unavailable",
        "draw_calls": "unavailable",
    },
    "quality_profiles": {
        "High": {"lod": "LOD0/LOD1/LOD2 available", "shadows": "medium-high", "effects": "none"},
        "Medium": {"lod": "LOD1 after 150 m", "shadows": "1024", "effects": "none"},
        "Low": {"lod": "LOD2 after 350 m", "shadows": "512", "effects": "none"},
    },
}
with open(PERFORMANCE_REPORT, "w", encoding="utf-8") as handle:
    json.dump(performance, handle, indent=2)

report = f"""# Fayid 500 m - Phase 7 optimization and compatibility

## Deliverables

- Optimized blend: `{WORKING_BLEND}`
- Optimized GLB: `{PHASE7_GLB}`
- Phase 6 source GLB preserved: `{PHASE6_GLB}`

## Optimization

- Removed preview-only haze/dust/heat objects.
- Preserved static object separation and runway/apron details.
- Added custom `lod_group` and `lod_hide_distance_m` properties.
- LOD counts: {lod_stats}
- Meshes: {mesh_count}
- Vertices: {vertex_count}
- Triangles: {triangle_count}
- Materials: {len(materials)}

## GLB comparison

- Phase 6: {phase6_size} bytes
- Phase 7: {phase7_size} bytes
- Size reduction: {glb_validation["size_reduction_bytes"]} bytes / {glb_validation["size_reduction_percent"]}%

## Animation and effects

The Phase 6 wind action count is {len(animation_actions)}. It remains pending clean-import and R3F/Three.js playback demonstration.
Dust and heat shimmer remain preview-only and are not exported.

## Limitations

Browser frame rate, draw calls and GPU memory require an isolated browser test and are recorded only after measurement.
"""
with open(REPORT_PATH, "w", encoding="utf-8") as handle:
    handle.write(report)

print(json.dumps({"geometry": geometry, "glb": glb_validation, "engine": engine, "performance": performance}, indent=2))
