"""Index of published datasets for the viewer and the extraction tools."""

from .common import CATALOG, PUBLISHED, ensure_dir, log, read_json, sha256_file, write_json

FAMILY_ORDER = ["desert", "agricultural", "coastal", "modern-city", "historic-city"]


def write_index(index_name="index.json"):
    index = PUBLISHED / index_name
    if index_name != "index.json" and index.exists():
        raise FileExistsError(f"Refusing to overwrite index: {index}")
    entries = []
    for folder in sorted(PUBLISHED.iterdir()) if PUBLISHED.is_dir() else []:
        manifest_path = folder / "manifest.json"
        if not manifest_path.is_file():
            continue
        manifest = read_json(manifest_path)
        entries.append({
            "id": manifest["id"],
            "kind": manifest["kind"],
            "family": manifest.get("family") or manifest["variantOf"] or manifest["id"],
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
    if index_name == "index.json" and index.is_file():
        archive = ensure_dir(CATALOG / "index-history") / f"{sha256_file(index)}.json"
        if not archive.exists():
            archive.write_bytes(index.read_bytes())
    write_json(index, {"schemaVersion": 1, "environments": entries})
    log(f"index: {len(entries)} datasets")
    return entries
