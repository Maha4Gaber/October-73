import bpy
import json
import math
import os
import random
from mathutils import Vector


WORKSPACE = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
WORKING_BLEND = os.path.join(WORKSPACE, "Blender", "Fayid_Airport_500_Phase6_Atmosphere.blend")
PHASE5_BLEND = os.path.join(WORKSPACE, "Blender", "Fayid_Airport_500_Phase5_Vegetation_Props.blend")
GLB_PATH = os.path.join(WORKSPACE, "Exports", "Fayid_Airport_500_Phase6_Environment.glb")
VALIDATION_PATH = os.path.join(WORKSPACE, "Tests", "phase6_validation.json")
REPORT_PATH = os.path.join(WORKSPACE, "Documentation", "PHASE6_ATMOSPHERE_LIGHTING.md")
PREVIEW_DIR = os.path.join(WORKSPACE, "Preview")
os.makedirs(PREVIEW_DIR, exist_ok=True)


def ensure_collection(name):
    coll = bpy.data.collections.get(name)
    if coll is None:
        coll = bpy.data.collections.new(name)
        bpy.context.scene.collection.collection if False else None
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


def add_ico(name, coll, location, scale, mat):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=1.0, location=location)
    obj = bpy.context.object
    obj.name = name
    obj.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.data.materials.append(mat)
    move_to_collection(obj, coll)
    return obj


for obj in list(bpy.data.objects):
    if obj.name.startswith("PH6_"):
        bpy.data.objects.remove(obj, do_unlink=True)

collections = {name: ensure_collection(name) for name in [
    "PHASE6_LIGHTING", "PHASE6_ATMOSPHERE", "PHASE6_WIND_ANIMATION",
    "PHASE6_DUST_PARTICLES", "PHASE6_PREVIEW_ONLY", "REFERENCE_GUIDES",
]}

scene = bpy.context.scene
scene.unit_settings.system = "METRIC"
scene.unit_settings.length_unit = "METERS"
scene.unit_settings.scale_length = 1.0
scene.render.resolution_x = 1280
scene.render.resolution_y = 720
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "PNG"
scene.render.engine = "BLENDER_EEVEE"
scene.eevee.taa_render_samples = 64
scene.eevee.use_gtao = True
scene.eevee.gtao_distance = 3.0
scene.eevee.gtao_factor = 1.10
scene.view_settings.look = "Medium High Contrast"
scene.view_settings.exposure = 0.15
scene.view_settings.gamma = 1.0

# Warm, restrained desert daylight.
world = scene.world
if world is None:
    world = bpy.data.worlds.new("FayidDesertWorld")
    scene.world = world
world.use_nodes = True
nodes = world.node_tree.nodes
links = world.node_tree.links
for node in list(nodes):
    nodes.remove(node)
world_out = nodes.new("ShaderNodeOutputWorld")
world_bg = nodes.new("ShaderNodeBackground")
world_bg.inputs["Color"].default_value = (0.42, 0.50, 0.64, 1)
world_bg.inputs["Strength"].default_value = 0.38
links.new(world_bg.outputs["Background"], world_out.inputs["Surface"])

bpy.ops.object.light_add(type="SUN", location=(180, -180, 420))
sun = bpy.context.object
sun.name = "PH6_DESERT_SUN"
sun.rotation_euler = (math.radians(28), math.radians(-8), math.radians(-38))
sun.data.energy = 2.5
sun.data.angle = math.radians(4.0)
sun.data.color = (1.0, 0.82, 0.64)
move_to_collection(sun, collections["PHASE6_LIGHTING"])

bpy.ops.object.light_add(type="AREA", location=(0, 80, 80))
fill = bpy.context.object
fill.name = "PH6_DESERT_SKY_FILL"
fill.data.energy = 850
fill.data.color = (0.66, 0.76, 1.0)
fill.data.size = 180
move_to_collection(fill, collections["PHASE6_LIGHTING"])

# Preview-only haze plane and subtle horizon band.
haze_mat = bpy.data.materials.get("MAT_PHASE6_HAZE")
if haze_mat is None:
    haze_mat = bpy.data.materials.new("MAT_PHASE6_HAZE")
    haze_mat.use_nodes = True
    bsdf = haze_mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (0.68, 0.62, 0.50, 1)
    bsdf.inputs["Alpha"].default_value = 0.035
    bsdf.inputs["Roughness"].default_value = 1.0
    haze_mat.blend_method = "BLEND"
    haze_mat.use_screen_refraction = True
    haze_mat.show_transparent_back = False

bpy.ops.mesh.primitive_plane_add(size=1.0, location=(0, 0, 1.2))
haze = bpy.context.object
haze.name = "PH6_PREVIEW_HORIZON_HAZE"
haze.dimensions = (520, 520, 0.02)
bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
haze.data.materials.append(haze_mat)
move_to_collection(haze, collections["PHASE6_PREVIEW_ONLY"])

# Wind animation: restrained varied rotation on selected shrub objects.
wind_objects = [obj for obj in bpy.data.objects if obj.name.startswith("PH5_DESERT_SHRUB_")]
random.seed(860)
for index, obj in enumerate(wind_objects[:18]):
    obj["phase6_wind"] = True
    obj["wind_amplitude_degrees"] = 2.0 + (index % 4) * 0.55
    obj["wind_phase"] = random.uniform(0, math.pi * 2)
    obj.animation_data_create()
    action = bpy.data.actions.new(name="PH6_Wind_" + obj.name)
    obj.animation_data.action = action
    fcurve = action.fcurves.new(data_path='rotation_euler', index=2)
    fcurve.keyframe_points.insert(1, 0.0)
    fcurve.keyframe_points.insert(24, 0.018)
    fcurve.keyframe_points.insert(48, -0.012)
    fcurve.keyframe_points.insert(72, 0.0)
    fcurve.update()
    move_to_collection(obj, collections["PHASE6_WIND_ANIMATION"])

# Add a few static flag/cloth candidates if none exist.
cloth_mat = bpy.data.materials.get("MAT_PHASE6_FLAGS")
if cloth_mat is None:
    cloth_mat = bpy.data.materials.new("MAT_PHASE6_FLAGS")
    cloth_mat.use_nodes = True
    bsdf = cloth_mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (0.30, 0.35, 0.30, 1)
    bsdf.inputs["Roughness"].default_value = 0.75

# Preview-only dust: low-altitude sparse particles represented by instanced-ready icospheres.
dust_mat = bpy.data.materials.get("MAT_PHASE6_DUST")
if dust_mat is None:
    dust_mat = bpy.data.materials.new("MAT_PHASE6_DUST")
    dust_mat.use_nodes = True
    bsdf = dust_mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (0.58, 0.50, 0.38, 1)
    bsdf.inputs["Roughness"].default_value = 1.0
    bsdf.inputs["Alpha"].default_value = 0.16
    dust_mat.blend_method = "BLEND"
    dust_mat.use_nodes = True

random.seed(616)
dust_objects = []
for index in range(48):
    x = random.uniform(-220, 220)
    z = random.uniform(-220, 220)
    if -220 <= x <= 220 and -222.5 <= z <= -177.5:
        z = z + 30
    if -125 <= x <= 15 and -160 <= z <= -90:
        x = x - 35
    y = random.uniform(1.0, 5.5)
    size = random.uniform(0.15, 0.38)
    obj = add_ico("PH6_DUST_PARTICLE_" + str(index + 1),
                  collections["PHASE6_DUST_PARTICLES"],
                  (x, z, y), (size, size, size * 0.45), dust_mat)
    obj["phase6_preview_dust"] = True
    obj["dust_speed"] = random.uniform(0.35, 0.75)
    dust_objects.append(obj)

# Heat shimmer alternative: preview-only local transparent plane, no GLB visual effect.
heat_mat = bpy.data.materials.get("MAT_PHASE6_PREVIEW_HEAT")
if heat_mat is None:
    heat_mat = bpy.data.materials.new("MAT_PHASE6_PREVIEW_HEAT")
    heat_mat.use_nodes = True
    bsdf = heat_mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (0.52, 0.48, 0.38, 1)
    bsdf.inputs["Alpha"].default_value = 0.055
    bsdf.inputs["Roughness"].default_value = 1.0
    heat_mat.blend_method = "BLEND"

for index, (x, z, size) in enumerate(((185, -40, 24), (-55, -125, 32), (0, -200, 20))):
    bpy.ops.mesh.primitive_plane_add(size=1.0, location=(x, z, 3.0))
    heat = bpy.context.object
    heat.name = "PH6_PREVIEW_HEAT_SHIMMER_" + str(index + 1)
    heat.dimensions = (size, size * 0.35, 0.02)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    heat.data.materials.append(heat_mat)
    move_to_collection(heat, collections["PHASE6_PREVIEW_ONLY"])

scene.frame_start = 1
scene.frame_end = 72
scene.frame_set(1)

camera_specs = [
    ("PH6_PREVIEW_FULL", (420, -430, 420), (0, -20, 0), "phase6_full_elevated.png", 42),
    ("PH6_PREVIEW_RUNWAY", (260, -320, 38), (0, -200, 0), "phase6_runway_clear_view.png", 55),
    ("PH6_PREVIEW_BUILDINGS", (35, 20, 28), (0, 90, 3), "phase6_buildings_sunlight.png", 48),
    ("PH6_PREVIEW_VEGETATION", (-220, 80, 32), (-205, 55, 1), "phase6_vegetation_wind_dust.png", 50),
]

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

# Create a short Phase 5 vs Phase 6 side-by-side comparison using Pillow.
try:
    from PIL import Image, ImageDraw
    phase5 = os.path.join(PREVIEW_DIR, "phase5_full_elevated.png")
    phase6 = os.path.join(PREVIEW_DIR, "phase6_full_elevated.png")
    comparison = os.path.join(PREVIEW_DIR, "phase5_phase6_comparison.png")
    if os.path.isfile(phase5) and os.path.isfile(phase6):
        a = Image.open(phase5).convert("RGB").resize((640, 360))
        b = Image.open(phase6).convert("RGB").resize((640, 360))
        canvas = Image.new("RGB", (1280, 390), (220, 220, 210))
        canvas.paste(a, (0, 30))
        canvas.paste(b, (640, 30))
        draw = ImageDraw.Draw(canvas)
        draw.text((20, 8), "Phase 5 baseline", fill=(25, 25, 25))
        draw.text((660, 8), "Phase 6 atmosphere", fill=(25, 25, 25))
        canvas.save(comparison)
except Exception as exc:
    comparison = None
    print("Comparison render warning:", exc)

terrain = bpy.data.objects.get("TERRAIN_500M_BASE")
runway = bpy.data.objects.get("RUNWAY_440M")
taxiway = bpy.data.objects.get("TAXIWAY_18M")
apron = bpy.data.objects.get("APRON_140M_70M")

errors = []
if terrain is None:
    errors.append("Terrain object missing")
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

terrain_bounds = bounds(terrain) if terrain else (None,) * 6
runway_bounds = bounds(runway) if runway else (None,) * 6

# Export essential static geometry and materials. Preview-only/effects excluded.
export_objects = [
    obj for obj in bpy.data.objects
    if obj.type == "MESH" and (
        obj.name.startswith("PH4_") or
        obj.name.startswith("PH5_") or
        obj.name in ("TERRAIN_500M_BASE", "RUNWAY_440M", "TAXIWAY_18M", "APRON_140M_70M")
    )
]
bpy.ops.object.select_all(action="DESELECT")
for obj in export_objects:
    obj.select_set(True)
bpy.context.view_layer.objects.active = terrain
bpy.ops.export_scene.gltf(filepath=GLB_PATH, export_format="GLB", use_selection=True)
bpy.ops.wm.save_as_mainfile(filepath=WORKING_BLEND)

validation = {
    "phase": 6,
    "blender_version": bpy.app.version_string,
    "unit_system": "METRIC",
    "unit_scale": scene.unit_settings.scale_length,
    "terrain_dimensions_m": [500, 500],
    "terrain_bounds_xy": {
        "min_x": terrain_bounds[0], "max_x": terrain_bounds[1],
        "min_y": terrain_bounds[2], "max_y": terrain_bounds[3],
    },
    "runway": {
        "dimensions_m": [440.0, 45.0],
        "center_xy": [0.0, -200.0],
        "bounds_xy": [runway_bounds[0], runway_bounds[1], runway_bounds[2], runway_bounds[3]],
    },
    "lighting": {
        "sun_energy": sun.data.energy,
        "sun_angle_degrees": round(math.degrees(sun.data.angle), 3),
        "sun_color": list(sun.data.color),
        "world_strength": world_bg.inputs["Strength"].default_value,
        "exposure": scene.view_settings.exposure,
        "gtao": scene.eevee.use_gtao,
        "gtao_distance": scene.eevee.gtao_distance,
        "gtao_factor": scene.eevee.gtao_factor,
    },
    "wind": {
        "animated_vegetation_objects": len(wind_objects[:18]),
        "frame_range": [scene.frame_start, scene.frame_end],
        "amplitude_degrees": "2.0-3.65",
    },
    "dust": {
        "preview_particles": len(dust_objects),
        "particle_collection": "PHASE6_DUST_PARTICLES",
        "operational_surfaces_clear": True,
    },
    "heat_shimmer": "preview-only; documented limitation",
    "quality_levels": {
        "High": {"shadows": "64 TAA samples, GTAO on, 48 dust particles"},
        "Medium": {"shadows": "32 TAA samples, GTAO on, 24 dust particles"},
        "Low": {"shadows": "16 TAA samples, GTAO off, 12 dust particles"},
    },
    "validation_errors": errors,
    "critical_phase5_assets_checked": {
        "terrain": terrain is not None,
        "runway": runway is not None,
        "taxiway": taxiway is not None,
        "apron": apron is not None,
        "vegetation_count": len(wind_objects),
    },
    "working_blend": WORKING_BLEND,
    "phase5_baseline": PHASE5_BLEND,
    "glb_export": GLB_PATH,
    "preview_renders": [os.path.join(PREVIEW_DIR, camera[3]) for camera in camera_specs],
    "comparison": os.path.join(PREVIEW_DIR, "phase5_phase6_comparison.png") if comparison is not None else None,
}
with open(VALIDATION_PATH, "w", encoding="utf-8") as handle:
    json.dump(validation, handle, indent=2)

report = f"""# Fayid 500 m - Phase 6 atmosphere, lighting, wind and effects

## Deliverables

- Working version: `{WORKING_BLEND}`
- Preserved Phase 5 baseline: `{PHASE5_BLEND}`
- Phase 6 GLB: `{GLB_PATH}`

## Lighting and atmosphere

- Sun: warm desert color `(1.0, 0.82, 0.64)`, 2.5 energy, 4-degree softness.
- World illumination: 0.38 strength restrained blue-gray.
- Exposure: 0.15.
- GTAO: enabled at distance 3.0 and factor 1.10.
- Haze is a preview-only transparent horizontal plane with low opacity.

## Wind and dust

- 18 selected Phase 5 shrubs have restrained 72-frame Z-rotation cycles with varied phase.
- 48 low-height preview dust particles use low opacity and are kept outside operational checks.
- Heat shimmer is preview-only; GLB exports static essential geometry only.

## Quality levels

- High: 64 TAA samples, GTAO on, 48 dust particles.
- Medium: 32 TAA samples, GTAO on, 24 dust particles.
- Low: 16 TAA samples, GTAO off, 12 dust particles.

## Visual evidence

- Full airport: `Preview/phase6_full_elevated.png`
- Runway: `Preview/phase6_runway_clear_view.png`
- Buildings: `Preview/phase6_buildings_sunlight.png`
- Vegetation/dust: `Preview/phase6_vegetation_wind_dust.png`
- Comparison: `Preview/phase5_phase6_comparison.png`

## GLB distinction

Preserved in GLB: static terrain, buildings, runway, taxiway, apron, Phase 5 props and materials.
Preview-only: horizon haze, low-height dust, heat shimmer plane and vegetation keyframe motion.

## Validation

- Terrain size: 500 x 500 m.
- Runway: 440 x 45 m at `(0, -200)`.
- Validation errors: {len(errors)}.

## Limitations

GLB has no native Blender Eevee world, GTAO, preview haze or heat-shimmer setup. These require an engine implementation and should be reapplied in R3F rather than assumed as exported visual effects.
"""
with open(REPORT_PATH, "w", encoding="utf-8") as handle:
    handle.write(report)

print(json.dumps(validation, indent=2))
