import sys
import unittest
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "production" / "blender" / "tools"))

from envlib.envs.agricultural import parcel_coordinates


class AgriculturalParcelTests(unittest.TestCase):
    def test_zero_warp_preserves_rotated_coordinates(self):
        x = np.array([0.0, 100.0, -50.0], dtype=np.float32)
        z = np.array([10.0, -20.0, 40.0], dtype=np.float32)
        angle = np.array([0.0, 0.4, 1.2], dtype=np.float32)
        u, v = parcel_coordinates(x, z, angle, 1987, 0.0)
        np.testing.assert_array_equal(u, x * np.cos(angle) + z * np.sin(angle))
        np.testing.assert_array_equal(v, -x * np.sin(angle) + z * np.cos(angle))

    def test_warp_is_reproducible_in_world_coordinates(self):
        x = np.array([10.0, 90.0, 280.0, 500.0], dtype=np.float32)
        z = np.array([30.0, 100.0, -80.0, 350.0], dtype=np.float32)
        angle = np.zeros_like(x)
        u, v = parcel_coordinates(x, z, angle, 1987, 24.0)
        part_u, part_v = parcel_coordinates(x[1:3], z[1:3], angle[1:3], 1987, 24.0)
        np.testing.assert_array_equal(u[1:3], part_u)
        np.testing.assert_array_equal(v[1:3], part_v)
        self.assertGreater(float(np.max(np.hypot(u - x, v - z))), 1.0)
        self.assertLess(float(np.max(np.hypot(u - x, v - z))), 40.0)


if __name__ == "__main__":
    unittest.main()
