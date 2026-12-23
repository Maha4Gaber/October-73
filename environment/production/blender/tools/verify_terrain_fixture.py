"""Re-import and verify a local diagnostic terrain candidate in clean Blender."""

import argparse
import hashlib
import json
import math
import re
import struct
import sys
from pathlib import Path

import bpy
from mathutils import Vector


def main():
    if "--" not in sys.argv:
        raise ValueError("Pass -- --name <candidate-name> after Blender arguments")
    parser = argparse.ArgumentParser()
    parser.add_argument("--name", required=True)
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1 :])
    if not bpy.app.background:
        raise RuntimeError("Run verification in a separate background Blender process")
    if not re.fullmatch(r"[a-z0-9][a-z0-9_-]{0,63}", args.name):
        raise ValueError("Invalid candidate name")
    environment = Path(__file__).resolve().parents[3]
    output = (environment / "exports" / "candidates" / args.name).resolve()
    candidates = (environment / "exports" / "candidates").resolve()
    if output.parent != candidates:
        raise ValueError("Candidate path must be directly inside exports/candidates")
    glb = output / "terrain.glb"
    metadata_path = output / "metadata.json"
    report_path = output / "validation.json"
    if not glb.is_file() or not metadata_path.is_file():
        raise FileNotFoundError("Candidate GLB or metadata is missing")
    if report_path.exists():
        raise FileExistsError("Validation report already exists; preserve the previous result")
    metadata = json.loads(metadata_path.read_text(encoding="utf-8"))
    if metadata.get("schemaVersion") != 1 or not isinstance(metadata.get("boundsBlender"), dict):
        raise ValueError("Unsupported or invalid candidate metadata")
    expected_bounds = metadata["boundsBlender"]
    for side in ("min", "max"):
        values = expected_bounds.get(side)
        if not isinstance(values, list) or len(values) != 3 or not all(
            isinstance(value, (int, float)) and math.isfinite(value) for value in values
        ):
            raise ValueError("Invalid candidate bounds")
    glb_data = glb.read_bytes()
    digest = hashlib.sha256(glb_data).hexdigest()
    if digest != metadata["glbSha256"]:
        raise ValueError("Candidate GLB hash does not match metadata")
    if len(glb_data) < 20:
        raise ValueError("Candidate GLB header is incomplete")
    magic, version, total_length = struct.unpack_from("<4sII", glb_data, 0)
    json_length, json_type = struct.unpack_from("<II", glb_data, 12)
    if magic != b"glTF" or version != 2 or total_length != len(glb_data) or json_type != 0x4E4F534A or 20 + json_length > len(glb_data):
        raise ValueError("Invalid GLB header or JSON chunk")
    gltf = json.loads(glb_data[20 : 20 + json_length].decode("utf-8"))
    nodes = gltf.get("nodes", [])
    if len(nodes) != 1 or any(key in nodes[0] for key in ("matrix", "translation", "rotation", "scale")):
        raise ValueError("Unexpected GLB node transforms")
    primitives = gltf["meshes"][0]["primitives"]
    if len(gltf["meshes"]) != 1 or len(primitives) != 1:
        raise ValueError("Expected one GLB mesh primitive")
    accessor = gltf["accessors"][primitives[0]["attributes"]["POSITION"]]
    source_min = expected_bounds["min"]
    source_max = expected_bounds["max"]
    expected_gltf = {
        "min": [source_min[0], source_min[2], -source_max[1]],
        "max": [source_max[0], source_max[2], -source_min[1]],
    }
    for side in ("min", "max"):
        values = accessor.get(side)
        if not isinstance(values, list) or len(values) != 3 or any(
            not isinstance(value, (int, float)) or not math.isfinite(value) or abs(value - expected) > 0.0001
            for value, expected in zip(values, expected_gltf[side])
        ):
            raise ValueError("GLB axes or bounds do not match Blender-to-glTF conversion")

    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(glb))
    meshes = [obj for obj in bpy.context.scene.objects if obj.type == "MESH"]
    if len(meshes) != 1:
        raise ValueError(f"Expected one imported mesh, found {len(meshes)}")
    obj = meshes[0]
    mesh = obj.data
    bpy.context.view_layer.update()
    corners = [obj.matrix_world @ Vector(corner) for corner in obj.bound_box]
    actual_bounds = {
        "min": [min(corner[axis] for corner in corners) for axis in range(3)],
        "max": [max(corner[axis] for corner in corners) for axis in range(3)],
    }
    for side in ("min", "max"):
        for actual, expected in zip(actual_bounds[side], metadata["boundsBlender"][side]):
            if abs(actual - expected) > 0.0001:
                raise ValueError(f"Imported bounds differ: {actual_bounds} versus {metadata['boundsBlender']}")
    if len(mesh.polygons) != metadata["triangles"] or len(mesh.uv_layers) < 1 or len(mesh.materials) < 1:
        raise ValueError("Imported triangle count, UVs or materials do not match the candidate")
    report = {
        "status": "technical re-import passed; visual review pending",
        "blenderVersion": bpy.app.version_string,
        "glbSha256": digest,
        "boundsBlender": actual_bounds,
        "boundsGltf": expected_gltf,
        "vertices": len(mesh.vertices),
        "triangles": len(mesh.polygons),
        "uvLayers": len(mesh.uv_layers),
        "materials": len(mesh.materials),
        "limitations": ["synthetic fixture", "no collision", "no LOD beyond LOD0", "no Viewer GLB re-import test"],
    }
    report_path.write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    print(f"Clean re-import verified: {report_path}", flush=True)


if __name__ == "__main__":
    main()
