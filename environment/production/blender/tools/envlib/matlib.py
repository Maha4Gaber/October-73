"""Procedural material authoring with Blender Shader Nodes and Cycles baking.

Every material is a node graph built from seamless 4D Noise and Voronoi
textures evaluated on a torus (so the baked maps tile exactly), plus periodic
math patterns and the Brick texture.  No image texture is read: the only
Image Texture node in a material is the bake target.

Baked runtime maps (per material folder):
  basecolor.png  sRGB base colour
  normal.png     OpenGL tangent-space normal derived from the baked height
  hrm.png        R height, G roughness, B metallic (or opacity for decals); glTF metallicRoughness layout
"""

import math

import bpy
import numpy as np

TAU = 6.283185307179586


def srgb(r, g, b):
    """sRGB 0-255 -> linear RGBA tuple for node colours."""
    def lin(c):
        c = c / 255.0
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return (lin(r), lin(g), lin(b), 1.0)


def linear_to_srgb(a):
    a = np.clip(a, 0.0, 1.0)
    return np.where(a <= 0.0031308, a * 12.92, 1.055 * np.power(a, 1.0 / 2.4) - 0.055)


class G:
    """Small node-graph builder; every method returns an output socket."""

    def __init__(self, material, seed, *, uv_layer=None, clear=True, create_surface=True):
        self.material = material
        self.tree = material.node_tree
        self.nodes = self.tree.nodes
        self.links = self.tree.links
        if clear:
            self.nodes.clear()
        self.seed = seed
        self.counter = 0
        if create_surface:
            self.output = self.nodes.new("ShaderNodeOutputMaterial")
            self.bsdf = self.nodes.new("ShaderNodeBsdfPrincipled")
            self.links.new(self.bsdf.outputs[0], self.output.inputs["Surface"])
        else:
            self.output = None
            self.bsdf = None
        if uv_layer is None:
            coords = self.nodes.new("ShaderNodeTexCoord")
            self.uv = coords.outputs["UV"]
        else:
            coords = self.nodes.new("ShaderNodeUVMap")
            coords.uv_map = uv_layer
            self.uv = coords.outputs["UV"]
        split = self.nodes.new("ShaderNodeSeparateXYZ")
        self.links.new(self.uv, split.inputs[0])
        self.u = split.outputs[0]
        self.v = split.outputs[1]
        au = self.mul(self.u, TAU)
        av = self.mul(self.v, TAU)
        self._cu, self._su = self.math("COSINE", au), self.math("SINE", au)
        self._cv, self._sv = self.math("COSINE", av), self.math("SINE", av)
        self._coord_cache = {}

    # ---- plumbing ----------------------------------------------------------
    def _set(self, socket, value):
        if hasattr(value, "is_output") or isinstance(value, bpy.types.NodeSocket):
            self.links.new(value, socket)
        elif isinstance(value, (tuple, list)):
            socket.default_value = value
        else:
            socket.default_value = float(value)

    def math(self, op, a, b=None, c=None, clamp=False):
        node = self.nodes.new("ShaderNodeMath")
        node.operation = op
        node.use_clamp = clamp
        self._set(node.inputs[0], a)
        if b is not None:
            self._set(node.inputs[1], b)
        if c is not None:
            self._set(node.inputs[2], c)
        return node.outputs[0]

    def add(self, *values):
        total = values[0]
        for value in values[1:]:
            total = self.math("ADD", total, value)
        return total

    def sub(self, a, b):
        return self.math("SUBTRACT", a, b)

    def mul(self, a, b):
        return self.math("MULTIPLY", a, b)

    def pow(self, a, b):
        return self.math("POWER", self.math("MAXIMUM", a, 0.0), b)

    def minimum(self, a, b):
        return self.math("MINIMUM", a, b)

    def maximum(self, a, b):
        return self.math("MAXIMUM", a, b)

    def inv(self, a):
        return self.math("SUBTRACT", 1.0, a, clamp=True)

    def clamp(self, a):
        return self.math("ADD", a, 0.0, clamp=True)

    def remap(self, x, a0, a1, b0=0.0, b1=1.0, smooth=False):
        node = self.nodes.new("ShaderNodeMapRange")
        node.clamp = True
        node.interpolation_type = "SMOOTHSTEP" if smooth else "LINEAR"
        self._set(node.inputs[0], x)
        self._set(node.inputs[1], a0)
        self._set(node.inputs[2], a1)
        self._set(node.inputs[3], b0)
        self._set(node.inputs[4], b1)
        return node.outputs[0]

    def step(self, x, lo, hi):
        """Smooth 0..1 ramp between lo and hi (hi may be below lo for a falling edge)."""
        if hi < lo:
            return self.inv(self.remap(x, hi, lo, 0.0, 1.0, smooth=True))
        return self.remap(x, lo, hi, 0.0, 1.0, smooth=True)

    def mix(self, a, b, t):
        node = self.nodes.new("ShaderNodeMix")
        node.data_type = "FLOAT"
        node.clamp_factor = True
        self._set(node.inputs[0], t)
        self._set(node.inputs[2], a)
        self._set(node.inputs[3], b)
        return node.outputs[0]

    def mixc(self, a, b, t, blend="MIX"):
        node = self.nodes.new("ShaderNodeMix")
        node.data_type = "RGBA"
        node.blend_type = blend
        node.clamp_factor = True
        self._set(node.inputs[0], t)
        self._set(node.inputs[6], a)
        self._set(node.inputs[7], b)
        return node.outputs[2]

    def rgb(self, color):
        node = self.nodes.new("ShaderNodeRGB")
        node.outputs[0].default_value = color
        return node.outputs[0]

    def ramp(self, x, stops, interpolation="LINEAR"):
        node = self.nodes.new("ShaderNodeValToRGB")
        ramp = node.color_ramp
        ramp.interpolation = interpolation
        elements = ramp.elements
        while len(elements) < len(stops):
            elements.new(0.5)
        for element, (position, color) in zip(elements, stops):
            element.position = position
            element.color = color
        self._set(node.inputs[0], x)
        return node.outputs[0]

    # ---- seamless coordinates ---------------------------------------------
    def _coords(self, su, sv):
        key = (round(su, 4), round(sv, 4))
        if key not in self._coord_cache:
            combine = self.nodes.new("ShaderNodeCombineXYZ")
            self._set(combine.inputs[0], self.mul(self._cu, su) if su != 1.0 else self._cu)
            self._set(combine.inputs[1], self.mul(self._su, su) if su != 1.0 else self._su)
            self._set(combine.inputs[2], self.mul(self._cv, sv) if sv != 1.0 else self._cv)
            w = self.mul(self._sv, sv) if sv != 1.0 else self._sv
            self._coord_cache[key] = (combine.outputs[0], w)
        vector, w = self._coord_cache[key]
        self.counter += 1
        rng = np.random.default_rng(self.seed * 1000 + self.counter)
        offset = rng.uniform(-40.0, 40.0, size=4)
        shift = self.nodes.new("ShaderNodeVectorMath")
        shift.operation = "ADD"
        self.links.new(vector, shift.inputs[0])
        shift.inputs[1].default_value = (float(offset[0]), float(offset[1]), float(offset[2]))
        return shift.outputs[0], self.math("ADD", w, float(offset[3]))

    def noise(self, features, detail=2.0, rough=0.5, distortion=0.0, su=1.0, sv=1.0, lacunarity=2.0):
        """Seamless fractal noise, ~0..1 centred on 0.5; ``features`` per tile."""
        vector, w = self._coords(su, sv)
        node = self.nodes.new("ShaderNodeTexNoise")
        node.noise_dimensions = "4D"
        self.links.new(vector, node.inputs["Vector"])
        self.links.new(w, node.inputs["W"])
        node.inputs["Scale"].default_value = features / TAU
        node.inputs["Detail"].default_value = detail
        node.inputs["Roughness"].default_value = rough
        node.inputs["Lacunarity"].default_value = lacunarity
        node.inputs["Distortion"].default_value = distortion
        return node.outputs[0]

    def voronoi(self, features, feature="F1", randomness=1.0, su=1.0, sv=1.0, output="Distance", distortion=0.0):
        vector, w = self._coords(su, sv)
        if distortion:
            warp = self.nodes.new("ShaderNodeTexNoise")
            warp.noise_dimensions = "4D"
            self.links.new(vector, warp.inputs["Vector"])
            self.links.new(w, warp.inputs["W"])
            warp.inputs["Scale"].default_value = 1.0
            warp.inputs["Detail"].default_value = 2.0
            warp.inputs["Roughness"].default_value = 0.55
            centered = self.nodes.new("ShaderNodeVectorMath")
            centered.operation = "SUBTRACT"
            self.links.new(warp.outputs["Color"], centered.inputs[0])
            centered.inputs[1].default_value = (0.5, 0.5, 0.5)
            scaled = self.nodes.new("ShaderNodeVectorMath")
            scaled.operation = "SCALE"
            self.links.new(centered.outputs["Vector"], scaled.inputs["Vector"])
            scaled.inputs["Scale"].default_value = distortion
            warped = self.nodes.new("ShaderNodeVectorMath")
            warped.operation = "ADD"
            self.links.new(vector, warped.inputs[0])
            self.links.new(scaled.outputs["Vector"], warped.inputs[1])
            vector = warped.outputs["Vector"]
        node = self.nodes.new("ShaderNodeTexVoronoi")
        node.voronoi_dimensions = "4D"
        node.feature = feature
        self.links.new(vector, node.inputs["Vector"])
        self.links.new(w, node.inputs["W"])
        node.inputs["Scale"].default_value = features / TAU
        node.inputs["Randomness"].default_value = randomness
        return node.outputs[output]

    def cells(self, features, randomness=1.0, su=1.0, sv=1.0):
        """Voronoi cells: returns (distance to centre, random 0..1 value per cell)."""
        vector, w = self._coords(su, sv)
        node = self.nodes.new("ShaderNodeTexVoronoi")
        node.voronoi_dimensions = "4D"
        node.feature = "F1"
        self.links.new(vector, node.inputs["Vector"])
        self.links.new(w, node.inputs["W"])
        node.inputs["Scale"].default_value = features / TAU
        node.inputs["Randomness"].default_value = randomness
        split = self.nodes.new("ShaderNodeSeparateColor")
        self.links.new(node.outputs["Color"], split.inputs[0])
        return node.outputs["Distance"], split.outputs[0]

    def cell_edges(self, features, randomness=1.0, su=1.0, sv=1.0):
        """Voronoi cell edges and a stable random value for each matching cell."""
        vector, w = self._coords(su, sv)
        edge_node = self.nodes.new("ShaderNodeTexVoronoi")
        color_node = self.nodes.new("ShaderNodeTexVoronoi")
        for node, feature in ((edge_node, "DISTANCE_TO_EDGE"), (color_node, "F1")):
            node.voronoi_dimensions = "4D"
            node.feature = feature
            self.links.new(vector, node.inputs["Vector"])
            self.links.new(w, node.inputs["W"])
            node.inputs["Scale"].default_value = features / TAU
            node.inputs["Randomness"].default_value = randomness
        split = self.nodes.new("ShaderNodeSeparateColor")
        self.links.new(color_node.outputs["Color"], split.inputs[0])
        return edge_node.outputs["Distance"], split.outputs[0]

    def domes(self, features, radius=0.55, su=1.0, sv=1.0, randomness=1.0):
        """Rounded stones: 1 at the cell centre falling to 0 at ``radius``."""
        distance = self.voronoi(features, "F1", randomness, su, sv)
        return self.remap(distance, 0.0, radius, 1.0, 0.0)

    def cracks(self, features, width=0.04, su=1.0, sv=1.0, randomness=1.0):
        """1 inside the crack network, 0 on the plates."""
        edge = self.voronoi(features, "DISTANCE_TO_EDGE", randomness, su, sv)
        return self.inv(self.remap(edge, 0.0, width, 0.0, 1.0, smooth=True))

    def waves(self, count_u=0.0, count_v=1.0, warp=None, warp_amount=0.0, sharp=1.0):
        """Periodic bands 0..1; counts must be integers to tile."""
        phase = self.add(self.mul(self.u, TAU * count_u), self.mul(self.v, TAU * count_v))
        if warp is not None:
            phase = self.add(phase, self.mul(self.sub(warp, 0.5), warp_amount))
        wave = self.math("ADD", self.mul(self.math("SINE", phase), 0.5), 0.5)
        return wave if sharp == 1.0 else self.pow(wave, sharp)

    def lines(self, count_u=0.0, count_v=0.0, width=0.02):
        """Thin periodic joint lines (1 on the line)."""
        result = None
        for coordinate, count in ((self.u, count_u), (self.v, count_v)):
            if count:
                ridge = self.math("ABSOLUTE", self.math("SINE", self.mul(coordinate, math.pi * count)))
                line = self.inv(self.remap(ridge, 0.0, width * count * math.pi, 0.0, 1.0, smooth=True))
                result = line if result is None else self.maximum(result, line)
        return result

    def band(self, coordinate, centre, width, soft=0.5):
        """1 inside a strip of ``width`` centred at ``centre`` along u or v."""
        distance = self.math("ABSOLUTE", self.sub(coordinate, centre))
        return self.inv(self.remap(distance, width * 0.5 * (1.0 - soft), width * 0.5, 0.0, 1.0, smooth=True))

    def brick(self, columns, rows, mortar=0.06, offset=0.5, smooth=0.2):
        """Brick/paver mortar mask (1 in the joints); rows should be even."""
        node = self.nodes.new("ShaderNodeTexBrick")
        self.links.new(self.uv, node.inputs["Vector"])
        node.offset = offset
        node.offset_frequency = 2
        node.squash = 1.0
        node.inputs["Scale"].default_value = 1.0
        node.inputs["Brick Width"].default_value = 1.0 / columns
        node.inputs["Row Height"].default_value = 1.0 / rows
        node.inputs["Mortar Size"].default_value = mortar / rows
        node.inputs["Mortar Smooth"].default_value = smooth
        node.inputs["Bias"].default_value = 0.0
        return node.outputs["Fac"]

    # ---- finishing ---------------------------------------------------------
    def finish(self, color, rough, height, metal=0.0, relief=0.02):
        """Wire the PBR surface (kept editable in the .blend) and return channels."""
        if self.bsdf is not None and self.output is not None:
            self.links.new(color, self.bsdf.inputs["Base Color"])
            self._set(self.bsdf.inputs["Roughness"], rough)
            self._set(self.bsdf.inputs["Metallic"], metal)
            bump = self.nodes.new("ShaderNodeBump")
            bump.inputs["Strength"].default_value = 1.0
            bump.inputs["Distance"].default_value = relief
            self._set(bump.inputs["Height"], height)
            self.links.new(bump.outputs[0], self.bsdf.inputs["Normal"])
            displacement = self.nodes.new("ShaderNodeDisplacement")
            displacement.inputs["Scale"].default_value = relief
            displacement.inputs["Midlevel"].default_value = 0.5
            self._set(displacement.inputs["Height"], height)
            self.links.new(displacement.outputs[0], self.output.inputs["Displacement"])
        return {"color": color, "rough": rough, "height": height, "metal": metal}


def _bake(obj, material, graph, channels, size, samples):
    """Bake colour and packed rough/height/metal with Cycles EMIT passes."""
    nodes = graph.nodes
    links = graph.links
    image = bpy.data.images.new(f"bake_{material.name}", size, size, alpha=False, float_buffer=True)
    image.colorspace_settings.name = "Non-Color"
    target = nodes.new("ShaderNodeTexImage")
    target.image = image
    for node in nodes:
        node.select = False
    target.select = True
    nodes.active = target
    emission = nodes.new("ShaderNodeEmission")
    surface_link = graph.output.inputs["Surface"].links[0]
    links.remove(surface_link)
    links.new(emission.outputs[0], graph.output.inputs["Surface"])
    results = []
    packed = nodes.new("ShaderNodeCombineColor")
    graph._set(packed.inputs[0], channels["height"])
    graph._set(packed.inputs[1], channels["rough"])
    graph._set(packed.inputs[2], channels["metal"])
    for source in (channels["color"], packed.outputs[0]):
        for link in list(emission.inputs["Color"].links):
            links.remove(link)
        links.new(source, emission.inputs["Color"])
        bpy.context.scene.cycles.samples = samples
        bpy.ops.object.bake(type="EMIT", margin=0, use_clear=True)
        pixels = np.empty(size * size * 4, dtype=np.float32)
        image.pixels.foreach_get(pixels)
        results.append(pixels.reshape(size, size, 4)[..., :3].copy())
    links.remove(graph.output.inputs["Surface"].links[0])
    links.new(graph.bsdf.outputs[0], graph.output.inputs["Surface"])
    nodes.remove(emission)
    nodes.remove(packed)
    nodes.remove(target)
    bpy.data.images.remove(image)
    return results


def normal_from_height(height, tile_meters, relief_meters):
    """OpenGL tangent normal from a bottom-up, seamlessly tiling height map."""
    size = height.shape[0]
    pixel = tile_meters / size
    dx = (np.roll(height, -1, axis=1) - np.roll(height, 1, axis=1)) * relief_meters / (2.0 * pixel)
    dy = (np.roll(height, -1, axis=0) - np.roll(height, 1, axis=0)) * relief_meters / (2.0 * pixel)
    length = np.sqrt(dx * dx + dy * dy + 1.0)
    return np.stack([-dx / length * 0.5 + 0.5, -dy / length * 0.5 + 0.5, 1.0 / length * 0.5 + 0.5], axis=2)


def setup_bake_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.use_denoising = False
    scene.render.bake.use_clear = True
    scene.render.bake.margin = 0
    scene.unit_settings.system = "METRIC"
    bpy.ops.mesh.primitive_plane_add(size=1.0, location=(0.5, 0.5, 0.0))
    plane = bpy.context.object
    plane.name = "ENV_MaterialBakePlane"
    uv = plane.data.uv_layers.active or plane.data.uv_layers.new(name="UVMap")
    for loop in plane.data.loops:
        co = plane.data.vertices[loop.vertex_index].co
        uv.data[loop.index].uv = (co.x + 0.5, co.y + 0.5)
    bpy.context.view_layer.objects.active = plane
    plane.select_set(True)
    return plane


def create_material(definition, seed):
    """Create the editable node material for one definition."""
    material = bpy.data.materials.new(f"ENV_MAT_{definition['id']}")
    material.use_nodes = True
    material.use_fake_user = True
    graph = G(material, seed)
    channels = definition["recipe"](graph)
    material["env_id"] = definition["id"]
    material["tile_meters"] = definition["tile"]
    material["relief_meters"] = definition["relief"]
    material["source"] = "Blender shader nodes authored by the Environment Library; no image textures"
    return material, graph, channels


def create_blended_terrain_material(definitions, seed):
    """Blend procedural terrain recipes using per-vertex weights and UV layers."""
    if not definitions:
        raise ValueError("A terrain blend needs at least one material definition")
    material_ids = [definition["id"] for definition in definitions]
    if len(set(material_ids)) != len(material_ids):
        raise ValueError("Terrain material definitions must have unique ids")
    if any(not definition.get("weight_attribute") or not definition.get("uv_layer")
           for definition in definitions):
        raise ValueError("Each terrain material needs a weight attribute and UV layer")

    material = bpy.data.materials.new("ENV_TerrainBlend")
    material.use_nodes = True
    material.use_fake_user = True
    root = G(material, seed)
    maximum_relief = max(float(definition["relief"]) for definition in definitions)
    maximum_relief = max(maximum_relief, 1e-6)
    channels_by_layer = []
    weights = []

    for index, definition in enumerate(definitions):
        layer_graph = G(material, seed + index + 1, uv_layer=definition["uv_layer"],
                        clear=False, create_surface=False)
        layer_channels = definition["recipe"](layer_graph)
        relief_ratio = float(definition["relief"]) / maximum_relief
        height = root.add(0.5, root.mul(root.sub(layer_channels["height"], 0.5), relief_ratio))
        channels_by_layer.append({
            "color": layer_channels["color"],
            "rough": layer_channels["rough"],
            "height": height,
            "metal": layer_channels["metal"],
        })
        attribute = root.nodes.new("ShaderNodeAttribute")
        attribute.attribute_type = "GEOMETRY"
        attribute.attribute_name = definition["weight_attribute"]
        weights.append(attribute.outputs["Fac"])

    blended = dict(channels_by_layer[0])
    accumulated_weight = weights[0]
    for index in range(1, len(definitions)):
        current_weight = weights[index]
        denominator = root.maximum(root.add(accumulated_weight, current_weight), 1e-6)
        factor = root.math("DIVIDE", current_weight, denominator)
        current = channels_by_layer[index]
        blended["color"] = root.mixc(blended["color"], current["color"], factor)
        blended["rough"] = root.mix(blended["rough"], current["rough"], factor)
        blended["height"] = root.mix(blended["height"], current["height"], factor)
        blended["metal"] = root.mix(blended["metal"], current["metal"], factor)
        accumulated_weight = root.add(accumulated_weight, current_weight)

    root.finish(blended["color"], blended["rough"], blended["height"],
                blended["metal"], relief=maximum_relief)
    material["env_material_ids"] = ",".join(material_ids)
    material["source"] = "Blender procedural Shader Node recipes blended by terrain splat weights"
    return material


def bake_material(plane, material, graph, channels, definition, size=None, samples=None):
    """Bake the runtime maps of a node material."""
    plane.data.materials.clear()
    plane.data.materials.append(material)
    size = size or definition.get("size", 1024)
    color, packed = _bake(plane, material, graph, channels, size, samples or definition.get("samples", 4))
    height = packed[..., 0]
    normal = normal_from_height(height, definition["tile"], max(definition["relief"], 1e-4))
    return {
        "basecolor": np.flipud(linear_to_srgb(color)),
        "normal": np.flipud(normal),
        "hrm": np.flipud(np.clip(packed, 0.0, 1.0)),
        "mean_linear": color.reshape(-1, 3).mean(axis=0),
        "mean_rough": float(packed[..., 1].mean()),
        "height_range": [float(height.min()), float(height.max())],
        "size": size,
    }
