"""Generate tileable soil maps and editable Blender source without external textures."""

import hashlib
import json
import math
import shutil
from array import array
from pathlib import Path

import bpy


SIZE = 1024
TILE_METERS = 256.0
OCTAVES = (4, 8, 16, 32, 64, 128, 256)
WEIGHTS = (0.31, 0.24, 0.17, 0.12, 0.08, 0.05, 0.03)
OUTPUT_ROOT = Path(__file__).resolve().parents[1] / "materials" / "procedural-soils-v1"
ENVIRONMENT_ROOT = Path(__file__).resolve().parents[3]
VIEWER_ASSETS = ENVIRONMENT_ROOT / "viewer" / "public" / "assets"
ARCHIVE_ROOT = ENVIRONMENT_ROOT / "production" / "source-assets" / "external-textures"
LEGACY_TEXTURES = {
    VIEWER_ASSETS / "sand-01": ARCHIVE_ROOT / "polyhaven-sand-01",
    VIEWER_ASSETS / "dirt-aerial-03": ARCHIVE_ROOT / "polyhaven-dirt-aerial-03",
}


def hash_grid(x, y, seed):
    value = (x * 0x1F123BB5) ^ (y * 0x5F356495) ^ seed
    value = (value ^ (value >> 16)) * 0x45D9F3B & 0xFFFFFFFF
    value = (value ^ (value >> 16)) * 0x45D9F3B & 0xFFFFFFFF
    value ^= value >> 16
    return value / 0xFFFFFFFF * 2.0 - 1.0


def smooth(value):
    return value * value * (3.0 - 2.0 * value)


def periodic_value_noise(x, y, frequency, seed):
    floor_x = math.floor(x)
    floor_y = math.floor(y)
    frac_x = smooth(x - floor_x)
    frac_y = smooth(y - floor_y)
    x0 = floor_x % frequency
    y0 = floor_y % frequency
    x1 = (x0 + 1) % frequency
    y1 = (y0 + 1) % frequency
    top = hash_grid(x0, y0, seed) * (1.0 - frac_x) + hash_grid(x1, y0, seed) * frac_x
    bottom = hash_grid(x0, y1, seed) * (1.0 - frac_x) + hash_grid(x1, y1, seed) * frac_x
    return top * (1.0 - frac_y) + bottom * frac_y


def fractal_noise(u, v, seed):
    total = 0.0
    for index, frequency in enumerate(OCTAVES):
        total += WEIGHTS[index] * periodic_value_noise(
            u * frequency, v * frequency, frequency, seed + index * 7919
        )
    return total / sum(WEIGHTS)


def make_maps(seed, palette, roughness_base):
    base = array("f")
    rough = array("f")
    height = array("f")
    for row in range(SIZE):
        v = row / SIZE
        for column in range(SIZE):
            u = column / SIZE
            broad = periodic_value_noise(u * 4, v * 4, 4, seed)
            medium = periodic_value_noise(u * 32, v * 32, 32, seed + 17)
            fine = fractal_noise(u, v, seed)
            ridges = abs(periodic_value_noise(u * 64, v * 64, 64, seed + 29))
            elevation = max(0.0, min(1.0, 0.5 + broad * 0.24 + medium * 0.15 + fine * 0.1))
            height_value = max(0.0, min(1.0, elevation * 0.86 + ridges * 0.14))
            roughness = max(0.0, min(1.0, roughness_base + medium * 0.045 + fine * 0.025))
            tonal = 0.72 + elevation * 0.28
            for component in palette:
                base.append(max(0.0, min(1.0, component * tonal + (fine * 0.025))))
            base.append(1.0)
            rough.extend((roughness, roughness, roughness, 1.0))
            height.extend((height_value, height_value, height_value, 1.0))

    normal = array("f")
    pixel_step = TILE_METERS / SIZE
    heights = height
    for row in range(SIZE):
        for column in range(SIZE):
            left = heights[(row * SIZE + (column - 1) % SIZE) * 4]
            right = heights[(row * SIZE + (column + 1) % SIZE) * 4]
            up = heights[((row - 1) % SIZE * SIZE + column) * 4]
            down = heights[((row + 1) % SIZE * SIZE + column) * 4]
            dx = (right - left) * 0.012 / (2.0 * pixel_step)
            dy = (down - up) * 0.012 / (2.0 * pixel_step)
            length = math.sqrt(dx * dx + dy * dy + 1.0)
            normal.extend((0.5 - dx / length * 0.5, 0.5 - dy / length * 0.5, 0.5 + 0.5 / length, 1.0))
    return base, normal, rough, height


def make_image(name, pixels, non_color, path):
    image = bpy.data.images.new(name, width=SIZE, height=SIZE, alpha=True, float_buffer=False)
    image.colorspace_settings.name = "Non-Color" if non_color else "sRGB"
    image.pixels.foreach_set(pixels)
    image.filepath_raw = str(path)
    image.file_format = "PNG"
    image.save()
    image.pack()
    return image


def assemble_material(name, base, normal, rough, height):
    material = bpy.data.materials.new(f"ENV_SOIL_{name}_v1")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    links = material.node_tree.links
    principled = nodes.get("Principled BSDF")
    principled.inputs["Roughness"].default_value = 0.92
    output = nodes.get("Material Output")

    tex_coord = nodes.new("ShaderNodeTexCoord")
    mapping = nodes.new("ShaderNodeVectorMath")
    mapping.operation = "SCALE"
    mapping.inputs["Scale"].default_value = 1.0 / TILE_METERS
    links.new(tex_coord.outputs["Object"], mapping.inputs[0])

    base_node = nodes.new("ShaderNodeTexImage")
    base_node.image = base
    base_node.label = "Generated base color (sRGB)"
    links.new(mapping.outputs["Vector"], base_node.inputs["Vector"])
    links.new(base_node.outputs["Color"], principled.inputs["Base Color"])

    rough_node = nodes.new("ShaderNodeTexImage")
    rough_node.image = rough
    rough_node.label = "Generated roughness (linear)"
    links.new(mapping.outputs["Vector"], rough_node.inputs["Vector"])
    links.new(rough_node.outputs["Color"], principled.inputs["Roughness"])

    normal_node = nodes.new("ShaderNodeTexImage")
    normal_node.image = normal
    normal_node.label = "Generated OpenGL normal (linear)"
    links.new(mapping.outputs["Vector"], normal_node.inputs["Vector"])
    normal_map = nodes.new("ShaderNodeNormalMap")
    normal_map.space = "TANGENT"
    links.new(normal_node.outputs["Color"], normal_map.inputs["Color"])
    links.new(normal_map.outputs["Normal"], principled.inputs["Normal"])

    material["source"] = "Project-authored Blender Python procedural generator; no downloaded textures."
    material["tile_meters"] = TILE_METERS
    material["normal_convention"] = "OpenGL tangent space"
    material["height_image"] = height.name
    material["map_resolution"] = SIZE
    return material


def make_material(name, maps, material_folder):
    base = make_image(f"{name}_BaseColor", maps[0], False, material_folder / f"{name}_basecolor.png")
    normal = make_image(f"{name}_Normal_OpenGL", maps[1], True, material_folder / f"{name}_normal.png")
    rough = make_image(f"{name}_Roughness", maps[2], True, material_folder / f"{name}_roughness.png")
    height = make_image(f"{name}_Height", maps[3], True, material_folder / f"{name}_height.png")
    return assemble_material(name, base, normal, rough, height)


def load_material(name, folder):
    channels = {
        "basecolor": ("sRGB", f"{name}_basecolor.png"),
        "normal": ("Non-Color", f"{name}_normal.png"),
        "roughness": ("Non-Color", f"{name}_roughness.png"),
        "height": ("Non-Color", f"{name}_height.png"),
    }
    images = {}
    for channel, (color_space, filename) in channels.items():
        image = bpy.data.images.load(str(folder / filename), check_existing=False)
        image.colorspace_settings.name = color_space
        image.pack()
        images[channel] = image
    return assemble_material(name, images["basecolor"], images["normal"], images["roughness"], images["height"])


def save_preview(scene, material, output):
    bpy.ops.mesh.primitive_plane_add(size=64.0, location=(0.0, 0.0, 0.0))
    plane = bpy.context.object
    plane.name = "ENV_PREVIEW_64m"
    plane.data.name = "ENV_PREVIEW_64m_mesh"
    plane.data.materials.append(material)
    uv = plane.data.uv_layers.active
    for loop in plane.data.loops:
        uv.data[loop.index].uv = (plane.data.vertices[loop.vertex_index].co.x / 64.0,
                                  plane.data.vertices[loop.vertex_index].co.y / 64.0)

    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x = 1024
    scene.render.resolution_y = 768
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.filepath = str(output / "preview_sand.png")
    if scene.world is None:
        scene.world = bpy.data.worlds.new("ENV_ProceduralSoils_World")
    scene.world.color = (0.25, 0.25, 0.25)
    bpy.ops.object.camera_add(location=(50.0, -55.0, 48.0))
    camera = bpy.context.object
    direction = -camera.location
    camera.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    camera.data.lens = 42
    scene.camera = camera
    bpy.ops.object.light_add(type="AREA", location=(0.0, -20.0, 40.0))
    light = bpy.context.object
    light.data.energy = 5000
    light.data.shape = "DISK"
    light.data.size = 32
    light.rotation_euler = (0.5, 0.0, 0.0)
    base_image = next(
        node.image for node in material.node_tree.nodes
        if node.label == "Generated base color (sRGB)"
    )
    preview_material = bpy.data.materials.new("ENV_PREVIEW_BaseColor")
    preview_material.use_nodes = True
    preview_nodes = preview_material.node_tree.nodes
    preview_nodes.clear()
    preview_output = preview_nodes.new("ShaderNodeOutputMaterial")
    emission = preview_nodes.new("ShaderNodeEmission")
    texture = preview_nodes.new("ShaderNodeTexImage")
    texture.image = base_image
    preview_coordinates = preview_nodes.new("ShaderNodeTexCoord")
    preview_material.node_tree.links.new(preview_coordinates.outputs["UV"], texture.inputs["Vector"])
    preview_material.node_tree.links.new(texture.outputs["Color"], emission.inputs["Color"])
    preview_material.node_tree.links.new(emission.outputs["Emission"], preview_output.inputs["Surface"])
    plane.data.materials.clear()
    plane.data.materials.append(preview_material)
    bpy.ops.render.render(write_still=True)
    plane.data.materials.clear()
    plane.data.materials.append(material)
    bpy.data.materials.remove(preview_material)
    plane.select_set(True)
    bpy.context.view_layer.objects.active = plane
    bpy.ops.wm.save_as_mainfile(filepath=str(output / "procedural_soils.blend"), check_existing=False)


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main(*, descriptions=None, viewer_folders=None, legacy_textures=None,
         version="1.0.0", generator_script="create_procedural_soils.py"):
    if not bpy.app.background:
        raise RuntimeError("Run procedural soil generation in a separate background Blender process")
    bpy.ops.wm.read_factory_settings(use_empty=True)
    output = OUTPUT_ROOT.resolve()
    if viewer_folders is None:
        viewer_folders = {
            "sand": VIEWER_ASSETS / "procedural-sand-v1",
            "compacted_soil": VIEWER_ASSETS / "procedural-compacted-soil-v1",
        }
    if legacy_textures is None:
        legacy_textures = LEGACY_TEXTURES
    resume = output.exists()
    archive_conflict = any(source.exists() and target.exists() for source, target in legacy_textures.items())
    if archive_conflict or \
            (not resume and any(folder.exists() for folder in viewer_folders.values())):
        raise FileExistsError("Procedural soil output already exists; preserve it and choose a new version before regenerating")
    if resume:
        expected = [
            output / name / f"{name}_{suffix}.png"
            for name in ("sand", "compacted_soil")
            for suffix in ("basecolor", "normal", "roughness", "height")
        ]
        if any(not path.is_file() for path in expected):
            raise FileNotFoundError("Partial Blender output is missing one or more generated maps; inspect it before retrying")
        previous_manifest = output / "generation_manifest.json"
        preview = output / "preview_sand.png"
        blend = output / "procedural_soils.blend"
        if preview.exists() or blend.exists():
            if not previous_manifest.is_file():
                raise FileExistsError("Existing Blender preview or source has no manifest; preserve it before retrying")
            previous = json.loads(previous_manifest.read_text(encoding="utf-8"))
            for entry in previous["materials"].values():
                for item in entry["files"]:
                    path = output / item["path"]
                    if not path.is_file() or path.stat().st_size != item["bytes"] or digest(path) != item["sha256"]:
                        raise ValueError(f"Existing generated map failed its manifest check: {path}")
            for item in (previous["blend"], previous["preview"]):
                path = output / item["path"]
                if not path.is_file() or path.stat().st_size != item["bytes"] or digest(path) != item["sha256"]:
                    raise ValueError(f"Existing generated output failed its manifest check: {path}")
    else:
        output.mkdir(parents=True, exist_ok=False)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.scale_length = 1.0

    if descriptions is None:
        descriptions = {
            "sand": {"seed": 1973, "palette": (0.48, 0.345, 0.205), "roughness": 0.91},
            "compacted_soil": {"seed": 19731, "palette": (0.29, 0.215, 0.145), "roughness": 0.83},
        }
    records = {}
    materials = []
    viewer_manifests = {}
    for name, config in descriptions.items():
        folder = output / name
        folder.mkdir(exist_ok=resume)
        material = load_material(name, folder) if resume else make_material(
            name, make_maps(config["seed"], config["palette"], config["roughness"]), folder
        )
        materials.append(material)
        filenames = [f"{name}_{suffix}.png" for suffix in ("basecolor", "normal", "roughness", "height")]
        records[name] = {
            "id": f"project-procedural-{name}",
            "version": version,
            "generator": generator_script,
            "seed": config["seed"],
            "resolution": [SIZE, SIZE],
            "tileMeters": TILE_METERS,
            "normalConvention": "OpenGL tangent space",
            "colorSpaces": {"basecolor": "sRGB", "normal": "linear", "roughness": "linear", "height": "linear"},
            "files": [{"path": f"{name}/{filename}", "bytes": (output / name / filename).stat().st_size,
                       "sha256": digest(output / name / filename)} for filename in filenames],
        }
        viewer_folder = viewer_folders[name]
        viewer_folder.mkdir(parents=True, exist_ok=resume)
        viewer_files = []
        for suffix in ("basecolor", "normal", "roughness"):
            filename = f"{name}_{suffix}.png"
            source_path = folder / filename
            viewer_path = viewer_folder / filename
            if viewer_path.exists():
                if digest(viewer_path) != digest(source_path):
                    raise ValueError(f"Existing Viewer texture does not match Blender output: {viewer_path}")
            else:
                shutil.copyfile(source_path, viewer_path)
            viewer_files.append({
                "path": filename,
                "bytes": source_path.stat().st_size,
                "sha256": digest(source_path),
            })
        viewer_manifests[name] = {
            "schemaVersion": 1,
            "id": f"project-procedural-{name.replace('_', '-')}",
            "version": version,
            "kind": "textures",
            "entrypoint": f"{name}_basecolor.png",
            "source": "Project-authored Blender procedural generator",
            "license": "project-authored; no third-party texture incorporated",
            "tileMeters": TILE_METERS,
            "generator": {
                "script": f"environment/production/blender/tools/{generator_script}",
                "seed": config["seed"],
                "blenderVersion": bpy.app.version_string,
                "resolution": [SIZE, SIZE],
                "normalConvention": "OpenGL tangent space",
                "colorSpaces": {"basecolor": "sRGB", "normal": "linear", "roughness": "linear"},
            },
            "externalTextureSources": [],
            "files": viewer_files,
        }

    save_preview(scene, materials[0], output)
    source = output / "procedural_soils.blend"
    manifest = {
        "schemaVersion": 1,
        "generator": "project-authored Blender Python procedural noise",
        "blenderVersion": bpy.app.version_string,
        "externalTextureSources": [],
        "license": "project-authored; no third-party texture incorporated",
        "tileMeters": TILE_METERS,
        "materials": records,
        "blend": {"path": source.name, "bytes": source.stat().st_size, "sha256": digest(source)},
        "preview": {"path": "preview_sand.png", "bytes": (output / "preview_sand.png").stat().st_size,
                    "sha256": digest(output / "preview_sand.png")},
    }
    (output / "generation_manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    for name, viewer_manifest in viewer_manifests.items():
        path = viewer_folders[name] / "manifest.json"
        if path.exists():
            if path.read_text(encoding="utf-8") != json.dumps(viewer_manifest, indent=2) + "\n":
                raise ValueError(f"Existing Viewer manifest differs from Blender output: {path}")
        else:
            path.write_text(json.dumps(viewer_manifest, indent=2) + "\n", encoding="utf-8")
    archived = [(source, target) for source, target in legacy_textures.items() if source.exists()]
    if archived:
        ARCHIVE_ROOT.mkdir(parents=True, exist_ok=True)
        for source, target in archived:
            shutil.move(str(source), str(target))
    print(f"Generated Blender-authored soils at {output}", flush=True)


if __name__ == "__main__":
    main()
