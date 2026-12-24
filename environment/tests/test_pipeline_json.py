import hashlib
import json
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "production" / "blender" / "tools"))

from envlib.common import ENV_ROOT, file_record, write_json


class JsonPublicationTests(unittest.TestCase):
    def test_json_bytes_are_utf8_with_lf_for_both_formats(self):
        data = {"title": "coast", "notes": ["first\nsecond", "\u0631\u0645\u0644"]}
        with tempfile.TemporaryDirectory(prefix="json-publication-", dir=ENV_ROOT / "tests") as folder:
            for compact in (False, True):
                with self.subTest(compact=compact):
                    path = write_json(Path(folder) / "probe.json", data, compact=compact)
                    expected = json.dumps(data, separators=(",", ":")) if compact else json.dumps(data, indent=2)
                    expected = (expected + "\n").encode("utf-8")
                    self.assertEqual(path.read_bytes(), expected)
                    record = file_record(folder, path)
                    self.assertEqual(record["bytes"], len(expected))
                    self.assertEqual(record["sha256"], hashlib.sha256(expected).hexdigest())


if __name__ == "__main__":
    unittest.main()
