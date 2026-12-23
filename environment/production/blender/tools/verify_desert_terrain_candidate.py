"""Reopen and verify a synthetic desert candidate without modifying it."""

import argparse
import json
import math
import re
import sys
from pathlib import Path

import bpy


def main():
    if "--" not in sys.argv:
        raise ValueError("Pass -- --name <candidate-name>")
    parser = argparse.ArgumentParser()
    parser.add_argument("--name", required=True)
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1 :])
    if not re.fullmatch(r"[a-z0-9][a-z0-9_-]{0,63}", args.name):
        raise ValueError("Invalid candidate name")
    root = (Path(__file__).resolve().parents[3] / "exports" / "candidates" / args.name).resolve()
    metadata = json.loads((root / "manifest.json").read_text(encoding="utf-8"))
    source = (root / metadata["source"]).resolve()
    if source.parent != root or not source.is_file():
        raise FileNotFoundError("Candidate Blender source is missing")
    bpy.ops.wm.open_mainfile(filepath=str(source))
    if bpy.context.scene.unit_settings.system != "METRIC" or bpy.context.scene.unit_settings.scale_length != 1.0:
        raise ValueError("Candidate units are not metres")
    collection = bpy.data.collections.get("ENV_DesertCandidate_Terrain")
    if collection is None or len(collection.objects) != 16:
        raise ValueError("Expected 16 terrain chunks")
    chunks = {}
    for obj in collection.objects:
        key = (obj.get("chunk_row"), obj.get("chunk_column"))
        if obj.type != "MESH" or key in chunks or not obj.data.has_custom_normals:
            raise ValueError(f"Invalid chunk: {obj.name}")
        if len(obj.data.vertices) != 97 * 97 or len(obj.data.polygons) != 96 * 96:
            raise ValueError(f"Invalid chunk topology: {obj.name}")
        if any(abs(obj.scale[i] - 1.0) > 1e-6 or abs(obj.rotation_euler[i]) > 1e-6 for i in range(3)):
            raise ValueError(f"Unsupported chunk transform: {obj.name}")
        if len(obj.data.materials) != 1 or not obj.data.uv_layers:
            raise ValueError(f"Missing material or UVs: {obj.name}")
        material = obj.data.materials[0]
        if material is None or material.node_tree is None or any(
            node.type == "TEX_IMAGE" for node in material.node_tree.nodes
        ):
            raise ValueError(f"Expected procedural material without image nodes: {obj.name}")
        chunks[key] = obj
    if set(chunks) != {(row, column) for row in range(4) for column in range(4)}:
        raise ValueError("Chunk positions are missing or duplicated")
    bpy.context.view_layer.update()
    coordinates = [
        obj.matrix_world @ obj.data.vertices[index].co
        for obj in chunks.values()
        for index in (0, 96, 96 * 97, 97 * 97 - 1)
    ]
    for axis in (0, 1):
        if abs(min(point[axis] for point in coordinates) + 4096) > 0.001 or abs(
            max(point[axis] for point in coordinates) - 4096
        ) > 0.001:
            raise ValueError("Candidate extent is not 8192 m")
    max_gap = 0.0
    max_angle = 0.0
    normal_maps = {}
    for key, obj in chunks.items():
        boundary = {i for i in range(97 * 97) if i < 97 or i >= 96 * 97 or i % 97 in (0, 96)}
        found = {}
        for loop in obj.data.loops:
            index = loop.vertex_index
            if index in boundary and index not in found:
                found[index] = obj.data.corner_normals[loop.index].vector.copy()
        if len(found) != len(boundary):
            raise ValueError(f"Missing boundary normals in {obj.name}")
        normal_maps[key] = found
    for row in range(4):
        for column in range(4):
            current = chunks[(row, column)]
            for other_key, left_index, right_index in [
                ((row, column + 1), lambda i: i * 97 + 96, lambda i: i * 97),
                ((row + 1, column), lambda i: 96 * 97 + i, lambda i: i),
            ]:
                if other_key not in chunks:
                    continue
                other = chunks[other_key]
                for i in range(97):
                    a = left_index(i)
                    b = right_index(i)
                    point_a = current.matrix_world @ current.data.vertices[a].co
                    point_b = other.matrix_world @ other.data.vertices[b].co
                    max_gap = max(max_gap, (point_a - point_b).length)
                    normal_a = normal_maps[(row, column)][a]
                    normal_b = normal_maps[other_key][b]
                    max_angle = max(max_angle, math.degrees(normal_a.angle(normal_b)))
    if max_gap > 0.001 or max_angle > 3.0:
        raise ValueError(f"Chunk seam tolerance exceeded: {max_gap} m, {max_angle} degrees")
    print(f"VERIFIED chunks=16 seam_samples={24 * 97} max_gap_m={max_gap:.8f} max_normal_degrees={max_angle:.6f}")
    print("VERIFIED material_nodes=procedural_only units=metres terrain=synthetic_candidate")


if __name__ == "__main__":
    main()
