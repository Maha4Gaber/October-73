import argparse
import contextlib
import io
import sys
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "production" / "blender" / "tools"))

import build_environment


class BuildEnvironmentCliTests(unittest.TestCase):
    def validate_safety_flag(self, **overrides):
        values = {
            "road_safe_placements": True,
            "new_id": "modern-urban-master-v6",
            "refined_urban": True,
        }
        values.update(overrides)
        parser = argparse.ArgumentParser()
        build_environment._validate_road_safe_placements(
            argparse.Namespace(**values), values.pop("targets", ["modern-city"]), parser
        )

    def assert_safety_flag_rejected(self, targets=None, **overrides):
        values = {
            "road_safe_placements": True,
            "new_id": "modern-urban-master-v6",
            "refined_urban": True,
        }
        values.update(overrides)
        parser = argparse.ArgumentParser()
        with contextlib.redirect_stderr(io.StringIO()), self.assertRaises(SystemExit) as error:
            build_environment._validate_road_safe_placements(
                argparse.Namespace(**values), targets or ["modern-city"], parser
            )
        self.assertEqual(error.exception.code, 2)

    def test_safety_flag_requires_new_id(self):
        self.assert_safety_flag_rejected(new_id="")

    def test_safety_flag_requires_modern_city_master(self):
        self.assert_safety_flag_rejected(targets=["desert"])

    def test_safety_flag_requires_refined_urban(self):
        self.assert_safety_flag_rejected(refined_urban=False)

    def test_valid_safety_flag_combination_is_accepted(self):
        self.validate_safety_flag()

    def test_cli_registers_flag_and_reports_missing_refined_mode(self):
        stderr = io.StringIO()
        argv = [
            "build_environment.py", "--env", "modern-city", "--new-id", "modern-urban-master-v6",
            "--road-safe-placements",
        ]
        with patch.object(sys, "argv", argv), contextlib.redirect_stderr(stderr):
            with self.assertRaises(SystemExit) as error:
                build_environment.main()
        self.assertEqual(error.exception.code, 2)
        self.assertIn("--road-safe-placements requires --new-id", stderr.getvalue())


if __name__ == "__main__":
    unittest.main()
