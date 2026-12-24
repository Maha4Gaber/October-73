"""Procedural polygon modelling helpers for library assets (Blender Z-up, metres).

Assets are built as plain vertex/face lists and converted to Blender meshes at
the end.  UVs are generated in *tile units* of the assigned library material
(box projection), so the seamless procedural materials keep a physical texel
density on every asset.  The asset front faces -Y; the origin sits on the
ground at the footprint centre.
"""

import math
import random

from mathutils import Matrix, Vector, noise

TAU = math.tau


def rot_z(angle):
    return Matrix.Rotation(angle, 4, "Z")


def rot_x(angle):
    return Matrix.Rotation(angle, 4, "X")


def rot_y(angle):
    return Matrix.Rotation(angle, 4, "Y")


def move(x=0.0, y=0.0, z=0.0):
    return Matrix.Translation((x, y, z))


_ICO_CACHE = {}


def icosphere(subdivisions):
    if subdivisions in _ICO_CACHE:
        return _ICO_CACHE[subdivisions]
    t = (1.0 + math.sqrt(5.0)) / 2.0
    verts = [Vector(v).normalized() for v in (
        (-1, t, 0), (1, t, 0), (-1, -t, 0), (1, -t, 0), (0, -1, t), (0, 1, t),
        (0, -1, -t), (0, 1, -t), (t, 0, -1), (t, 0, 1), (-t, 0, -1), (-t, 0, 1))]
    faces = [(0, 11, 5), (0, 5, 1), (0, 1, 7), (0, 7, 10), (0, 10, 11), (1, 5, 9), (5, 11, 4), (11, 10, 2),
             (10, 7, 6), (7, 1, 8), (3, 9, 4), (3, 4, 2), (3, 2, 6), (3, 6, 8), (3, 8, 9), (4, 9, 5), (2, 4, 11),
             (6, 2, 10), (8, 6, 7), (9, 8, 1)]
    for _ in range(subdivisions):
        cache = {}
        result = []

        def midpoint(a, b):
            key = (min(a, b), max(a, b))
            if key not in cache:
                verts.append(((verts[a] + verts[b]) / 2.0).normalized())
                cache[key] = len(verts) - 1
            return cache[key]

        for a, b, c in faces:
            ab, bc, ca = midpoint(a, b), midpoint(b, c), midpoint(c, a)
            result += [(a, ab, ca), (b, bc, ab), (c, ca, bc), (ab, bc, ca)]
        faces = result
    _ICO_CACHE[subdivisions] = ([v.copy() for v in verts], faces)
    return _ICO_CACHE[subdivisions]


def fbm3(point, octaves=4, gain=0.5):
    total = 0.0
    amplitude = 1.0
    frequency = 1.0
    norm = 0.0
    for _ in range(octaves):
        total += amplitude * noise.noise(point * frequency)
        norm += amplitude
        amplitude *= gain
        frequency *= 2.0
    return total / norm


class Mesh:
    def __init__(self):
        self.verts = []
        self.faces = []
        self.mats = []
        self.smooth = []
        self.uvs = []
        self.slots = []

    def slot(self, material):
        if material not in self.slots:
            self.slots.append(material)
        return self.slots.index(material)

    def add(self, verts, faces, material, smooth=False, matrix=None, uvs=None):
        base = len(self.verts)
        for v in verts:
            p = Vector(v)
            if matrix is not None:
                p = matrix @ p
            self.verts.append((p.x, p.y, p.z))
        index = self.slot(material)
        for i, face in enumerate(faces):
            self.faces.append(tuple(base + k for k in face))
            self.mats.append(index)
            self.smooth.append(smooth)
            self.uvs.append(uvs[i] if uvs else None)
        return base

    def merge(self, other, matrix=None):
        base = len(self.verts)
        for v in other.verts:
            p = matrix @ Vector(v) if matrix is not None else Vector(v)
            self.verts.append((p.x, p.y, p.z))
        remap = [self.slot(material) for material in other.slots]
        for face, mat, smooth, uv in zip(other.faces, other.mats, other.smooth, other.uvs):
            self.faces.append(tuple(base + k for k in face))
            self.mats.append(remap[mat])
            self.smooth.append(smooth)
            self.uvs.append(uv)

    # ---- primitives --------------------------------------------------------
    def box(self, size, center, material, matrix=None, skip=(), smooth=False, top_material=None):
        hx, hy, hz = size[0] / 2.0, size[1] / 2.0, size[2] / 2.0
        cx, cy, cz = center
        verts = [(cx - hx, cy - hy, cz - hz), (cx + hx, cy - hy, cz - hz), (cx + hx, cy + hy, cz - hz),
                 (cx - hx, cy + hy, cz - hz), (cx - hx, cy - hy, cz + hz), (cx + hx, cy - hy, cz + hz),
                 (cx + hx, cy + hy, cz + hz), (cx - hx, cy + hy, cz + hz)]
        names = {"bottom": (0, 3, 2, 1), "top": (4, 5, 6, 7), "front": (0, 1, 5, 4), "right": (1, 2, 6, 5),
                 "back": (2, 3, 7, 6), "left": (3, 0, 4, 7)}
        faces = [face for name, face in names.items() if name not in skip and not (name == "top" and top_material)]
        self.add(verts, faces, material, smooth, matrix)
        if top_material and "top" not in skip:
            self.add(verts, [names["top"]], top_material, smooth, matrix)

    def cylinder(self, r0, r1, z0, z1, segments, material, center=(0.0, 0.0), caps=(True, True), smooth=True,
                 matrix=None, cap_material=None):
        cx, cy = center
        verts = []
        for i in range(segments):
            a = TAU * i / segments
            verts.append((cx + math.cos(a) * r0, cy + math.sin(a) * r0, z0))
        if r1 > 1e-6:
            for i in range(segments):
                a = TAU * i / segments
                verts.append((cx + math.cos(a) * r1, cy + math.sin(a) * r1, z1))
            faces = [(i, (i + 1) % segments, segments + (i + 1) % segments, segments + i) for i in range(segments)]
        else:
            verts.append((cx, cy, z1))
            faces = [(i, (i + 1) % segments, segments) for i in range(segments)]
        self.add(verts, faces, material, smooth, matrix)
        cap = cap_material or material
        if caps[0]:
            self.add(verts[:segments], [tuple(reversed(range(segments)))], cap, False, matrix)
        if caps[1] and r1 > 1e-6:
            self.add(verts[segments:2 * segments], [tuple(range(segments))], cap, False, matrix)

    def quad(self, p0, p1, p2, p3, material, uvs=None, matrix=None, smooth=False):
        self.add([p0, p1, p2, p3], [(0, 1, 2, 3)], material, smooth, matrix, [uvs] if uvs else None)

    def blob(self, radius, center, material, subdivisions=1, squash=(1.0, 1.0, 1.0), rough=0.0, seed=0.0,
             matrix=None, flatten=None, frequency=1.3):
        verts, faces = icosphere(subdivisions)
        offset = Vector((seed * 1.37, seed * 0.71, seed * 2.13))
        out = []
        for v in verts:
            scale = 1.0
            if rough:
                scale += rough * fbm3(v * frequency + offset, 3) + rough * 0.45 * noise.noise(v * frequency * 3.1 + offset)
            p = Vector((v.x * scale * squash[0], v.y * scale * squash[1], v.z * scale * squash[2])) * radius
            if flatten is not None and p.z < flatten * radius:
                p.z = flatten * radius + (p.z - flatten * radius) * 0.2
            out.append((p.x + center[0], p.y + center[1], p.z + center[2]))
        self.add(out, faces, material, True, matrix)

    def tube(self, points, radii, sides, material, caps=True, smooth=True):
        rings = []
        count = len(points)
        for i, point in enumerate(points):
            p = Vector(point)
            direction = (Vector(points[min(count - 1, i + 1)]) - Vector(points[max(0, i - 1)])).normalized()
            helper = Vector((0, 0, 1)) if abs(direction.z) < 0.9 else Vector((1, 0, 0))
            side = direction.cross(helper).normalized()
            up = side.cross(direction).normalized()
            ring = []
            for k in range(sides):
                a = TAU * k / sides
                ring.append(tuple(p + (side * math.cos(a) + up * math.sin(a)) * radii[i]))
            rings.append(ring)
        verts = [v for ring in rings for v in ring]
        faces = []
        for i in range(count - 1):
            for k in range(sides):
                a = i * sides + k
                b = i * sides + (k + 1) % sides
                faces.append((a, b, b + sides, a + sides))
        if caps:
            faces.append(tuple(range((count - 1) * sides, count * sides)))
        self.add(verts, faces, material, smooth)

    def card(self, center, width, height, yaw, tilt, material, roll=0.0):
        matrix = move(*center) @ rot_z(yaw) @ rot_x(tilt) @ rot_y(roll)
        hw = width / 2.0
        self.add([(-hw, 0, 0), (hw, 0, 0), (hw, 0, height), (-hw, 0, height)], [(0, 1, 2, 3)], material, False, matrix)

    def blade(self, base, length, width, yaw, lean, material, segments=2, curl=0.5):
        """Tapered grass or leaf blade bending away from vertical."""
        points = []
        direction = Vector((math.cos(yaw), math.sin(yaw), 0.0))
        side = Vector((-math.sin(yaw), math.cos(yaw), 0.0))
        for i in range(segments + 1):
            t = i / segments
            angle = lean + curl * t * t
            centre = Vector(base) + direction * (math.sin(angle) * length * t) + Vector((0, 0, math.cos(angle) * length * t))
            half = width * 0.5 * (1.0 - t * 0.85)
            points.append((tuple(centre - side * half), tuple(centre + side * half)))
        verts = [p for pair in points for p in pair]
        faces = [(i * 2, i * 2 + 1, i * 2 + 3, i * 2 + 2) for i in range(segments)]
        self.add(verts, faces, material, True)

    # ---- queries -----------------------------------------------------------
    def bounds(self):
        xs = [v[0] for v in self.verts]
        ys = [v[1] for v in self.verts]
        zs = [v[2] for v in self.verts]
        return (min(xs), min(ys), min(zs)), (max(xs), max(ys), max(zs))

    def triangles(self):
        return sum(len(face) - 2 for face in self.faces)

    def fit(self, size, keep_ground=True):
        """Scale and centre the mesh so it fills the catalogue size exactly."""
        (x0, y0, z0), (x1, y1, z1) = self.bounds()
        sx = size[0] / max(x1 - x0, 1e-6)
        sy = size[1] / max(y1 - y0, 1e-6)
        sz = size[2] / max(z1 - z0, 1e-6)
        cx, cy = (x0 + x1) / 2.0, (y0 + y1) / 2.0
        self.verts = [((x - cx) * sx, (y - cy) * sy, (z - z0) * sz if keep_ground else z * sz) for x, y, z in self.verts]
        return self


def to_blender_mesh(mesh, name, tiles, bpy):
    """Create a bpy mesh with material slots and box-projected UVs in tile units."""
    data = bpy.data.meshes.new(name)
    data.from_pydata(mesh.verts, [], mesh.faces)
    data.update()
    uv_layer = data.uv_layers.new(name="UVMap")
    for polygon in data.polygons:
        polygon.material_index = mesh.mats[polygon.index]
        polygon.use_smooth = mesh.smooth[polygon.index]
        custom = mesh.uvs[polygon.index]
        tile_u, tile_v = tiles[mesh.slots[polygon.material_index]]
        normal = polygon.normal
        ax, ay, az = abs(normal.x), abs(normal.y), abs(normal.z)
        for corner, loop_index in enumerate(polygon.loop_indices):
            if custom is not None:
                uv_layer.data[loop_index].uv = custom[corner]
                continue
            co = data.vertices[data.loops[loop_index].vertex_index].co
            if az >= ax and az >= ay:
                uv = (co.x / tile_u, co.y / tile_v)
            elif ax >= ay:
                uv = (co.y / tile_u, co.z / tile_v)
            else:
                uv = (co.x / tile_u, co.z / tile_v)
            uv_layer.data[loop_index].uv = uv
    return data


def rng(seed):
    return random.Random(seed)
