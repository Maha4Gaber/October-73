"""Index of published datasets for the viewer and the extraction tools."""

from .common import PUBLISHED, log, read_json, write_json

FAMILY_ORDER = ["desert", "agricultural", "coastal", "modern-city", "historic-city"]


def write_index():
    entries = []
    for folder in sorted(PUBLISHED.iterdir()) if PUBLISHED.is_dir() else []:
        manifest_path = folder / "manifest.json"
        if not manifest_path.is_file():
            continue
        manifest = read_json(manifest_path)
        entries.append({
            "id": manifest["id"],
            "kind": manifest["kind"],
            "family": manifest["variantOf"] or manifest["id"],
            "version": manifest["version"],
            "title": manifest["title"],
            "extentMeters": manifest["extentMeters"],
            "spacingMeters": manifest["spacingMeters"],
            "releaseStatus": manifest["releaseStatus"],
            "evidence": manifest["evidence"],
            "seaLevel": manifest["seaLevel"],
            "instanceCount": manifest["instances"]["count"],
            "roadLengthMeters": manifest["roads"]["totalLengthMeters"],
            "bytes": sum(item["bytes"] for item in manifest["files"]),
        })
    entries.sort(key=lambda item: (FAMILY_ORDER.index(item["family"]) if item["family"] in FAMILY_ORDER else 99,
                                   item["kind"] != "master", item["id"]))
    write_json(PUBLISHED / "index.json", {"schemaVersion": 1, "environments": entries})
    log(f"index: {len(entries)} datasets")
    return entries
