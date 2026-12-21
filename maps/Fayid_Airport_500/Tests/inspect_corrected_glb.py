import json
import struct
import sys


path = sys.argv[1]
with open(path, "rb") as handle:
    magic, version, length = struct.unpack("<4sII", handle.read(12))
    if magic != b"glTF":
        raise RuntimeError("Not a GLB file")
    chunk_length, chunk_type = struct.unpack("<I4s", handle.read(8))
    document = json.loads(handle.read(chunk_length).decode("utf-8"))

print(json.dumps({
    "nodes": [
        {"name": node.get("name"), "mesh": node.get("mesh"), "extras": node.get("extras")}
        for node in document.get("nodes", [])
        if "TERRAIN" in node.get("name", "") or "PREVIEW" in node.get("name", "") or "HAZE" in node.get("name", "")
    ],
    "terrain_meshes": [
        mesh.get("name")
        for mesh in document.get("meshes", [])
        if "TERRAIN" in mesh.get("name", "")
    ],
    "materials": [
        {
            "name": material.get("name"),
            "baseColorFactor": material.get("pbrMetallicRoughness", {}).get("baseColorFactor"),
            "alphaMode": material.get("alphaMode"),
        }
        for material in document.get("materials", [])
    ],
}, indent=2))
