"""Shared paths, logging and file helpers for the Environment Library pipeline."""

import hashlib
import json
import time
from pathlib import Path

TOOLS = Path(__file__).resolve().parents[1]
ENV_ROOT = Path(__file__).resolve().parents[4]
VIEWER_PUBLIC = ENV_ROOT / "viewer" / "public"
PUBLISHED = VIEWER_PUBLIC / "environments"
MATERIALS_PUBLIC = VIEWER_PUBLIC / "materials"
ASSETS_PUBLIC = VIEWER_PUBLIC / "library"
LIBRARY = ENV_ROOT / "library"
PRODUCTION = ENV_ROOT / "production"
EXPORTS = ENV_ROOT / "exports"
CATALOG = ENV_ROOT / "catalog"
PREVIEWS = ENV_ROOT / "previews"

_START = time.time()


def log(message):
    print(f"[envlib +{time.time() - _START:7.1f}s] {message}", flush=True)


def inside_environment(path):
    """Return the resolved path, refusing anything outside ``environment/``."""
    resolved = Path(path).resolve()
    if ENV_ROOT not in resolved.parents and resolved != ENV_ROOT:
        raise PermissionError(f"Refusing to write outside environment/: {resolved}")
    return resolved


def ensure_dir(path):
    path = inside_environment(path)
    path.mkdir(parents=True, exist_ok=True)
    return path


def sha256_file(path):
    digest = hashlib.sha256()
    with open(path, "rb") as handle:
        for block in iter(lambda: handle.read(1 << 20), b""):
            digest.update(block)
    return digest.hexdigest()


def sha256_bytes(data):
    return hashlib.sha256(data).hexdigest()


def write_json(path, data, compact=False):
    path = inside_environment(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    text = json.dumps(data, separators=(",", ":")) if compact else json.dumps(data, indent=2)
    path.write_bytes((text + "\n").encode("utf-8"))
    return path


def read_json(path):
    return json.loads(Path(path).read_text(encoding="utf-8"))


def write_bytes(path, data):
    path = inside_environment(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(data)
    return {"bytes": len(data), "sha256": sha256_bytes(data)}


def file_record(root, path):
    path = Path(path)
    return {
        "path": path.relative_to(root).as_posix(),
        "bytes": path.stat().st_size,
        "sha256": sha256_file(path),
    }


def release_guard(folder):
    """Refuse to overwrite a dataset that was frozen as a release."""
    manifest = Path(folder) / "manifest.json"
    if manifest.is_file():
        status = read_json(manifest).get("releaseStatus")
        if status == "RELEASED":
            raise FileExistsError(f"{folder} is a frozen release; publish a new version instead")
