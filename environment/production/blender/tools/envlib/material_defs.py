"""Procedural material recipes (Blender shader node graphs).

Each recipe receives a graph builder ``g`` and returns base colour, roughness,
height and metallic sockets.  ``tile`` is the real-world size of one texture
repeat in metres; ``relief`` is the height range in metres used for normals
and displacement.  Colours are authored as sRGB and are generic studies of the
surface type; none is sampled from a photograph or an external texture.
"""

from .matlib import srgb as C

DEFINITIONS = []


def mat(material_id, tile, relief, category, recipe, size=1024, samples=4, **meta):
    DEFINITIONS.append({"id": material_id, "tile": float(tile), "relief": float(relief), "category": category,
                        "recipe": recipe, "size": size, "samples": samples, "meta": meta})


def ramp3(g, value, palette, lo=0.3, hi=0.7):
    return g.ramp(value, [(lo, palette[0]), ((lo + hi) / 2.0, palette[1]), (hi, palette[2])])


def pebbles(g, features, coverage, radius=0.52, randomness=1.0):
    """Returns (mask, dome height, per-stone random)."""
    distance, rnd = g.cells(features, randomness)
    present = g.step(rnd, 1.0 - coverage - 0.03, 1.0 - coverage + 0.03)
    dome = g.mul(g.remap(distance, 0.0, radius, 1.0, 0.0), present)
    return g.step(dome, 0.04, 0.22), g.pow(dome, 0.55), rnd


# ---------------------------------------------------------------------------
# sands
# ---------------------------------------------------------------------------
def sand(palette, grain=280.0, ripple=0.0, ripple_count=0, rough=(0.86, 0.97), speckle=0.0,
         speck_color=None, gravel=0.0, gravel_f=30.0, crack=0.0, rill=0.0):
    def recipe(g):
        macro = g.noise(2.2, 3.0, 0.55)
        mid = g.noise(15.0, 3.0, 0.6)
        fine = g.noise(grain, 1.0, 0.5)
        height = g.add(g.mul(macro, 0.5), g.mul(mid, 0.25), g.mul(fine, 0.14))
        tone = g.add(g.mul(macro, 0.5), g.mul(mid, 0.22), g.mul(fine, 0.28))
        if ripple_count:
            wave = g.waves(0.0, ripple_count, warp=g.noise(4.0, 2.0, 0.5), warp_amount=6.0, sharp=1.5)
            small = g.waves(0.0, ripple_count * 3, warp=g.noise(9.0, 2.0, 0.5), warp_amount=5.0)
            wave = g.add(g.mul(wave, 0.85), g.mul(small, 0.15))
            height = g.add(g.mul(height, 1.0 - ripple), g.mul(wave, ripple))
            tone = g.add(g.mul(tone, 0.65), g.mul(wave, 0.35))
        if rill:
            height = g.add(height, g.mul(g.waves(0.0, 6.0, warp=g.noise(3.0, 3.0, 0.6), warp_amount=9.0), rill))
        color = ramp3(g, tone, palette)
        roughness = g.remap(fine, 0.3, 0.7, rough[0], rough[1])
        if speckle:
            _, rnd = g.cells(grain * 0.55)
            dark = g.step(rnd, 1.0 - speckle, 1.0 - speckle + 0.04)
            light = g.step(rnd, speckle, speckle - 0.04)
            color = g.mixc(color, speck_color or C(92, 76, 60), g.mul(dark, 0.7))
            color = g.mixc(color, C(238, 230, 214), g.mul(light, 0.6))
        if gravel:
            mask, dome, rnd = pebbles(g, gravel_f, gravel)
            mask2, dome2, rnd2 = pebbles(g, gravel_f * 2.4, gravel * 0.8)
            stone = g.ramp(rnd, [(0.0, C(98, 86, 76)), (0.4, C(142, 124, 104)), (0.75, C(168, 150, 128)),
                                 (1.0, C(120, 100, 84))])
            stone2 = g.ramp(rnd2, [(0.0, C(110, 96, 84)), (0.6, C(156, 138, 116)), (1.0, C(190, 174, 150))])
            color = g.mixc(g.mixc(color, stone2, mask2), stone, mask)
            height = g.add(g.mul(height, 0.45), g.mul(dome2, 0.2), g.mul(dome, 0.5))
            roughness = g.mix(roughness, 0.7, mask)
        if crack:
            network = g.cracks(9.0, 0.03)
            color = g.mixc(color, C(96, 78, 58), g.mul(network, crack))
            height = g.mul(height, g.inv(g.mul(network, crack)))
        return g.finish(color, roughness, height)
    return recipe


def seabed_sand_mottled(g):
    macro = g.noise(2.4, 3.0, 0.62, distortion=0.35)
    mid = g.noise(17.0, 4.0, 0.58, distortion=1.1, su=0.72, sv=1.0)
    fine = g.noise(96.0, 1.0, 0.5)
    grain = g.noise(260.0, 1.0, 0.5)
    tone = g.add(g.mul(macro, 0.48), g.mul(mid, 0.32), g.mul(fine, 0.16), g.mul(grain, 0.04))
    height = g.add(g.mul(macro, 0.46), g.mul(mid, 0.34), g.mul(fine, 0.16), g.mul(grain, 0.04))
    palette = (C(150, 143, 119), C(190, 182, 155), C(218, 210, 183))
    color = ramp3(g, tone, palette, 0.24, 0.76)
    roughness = g.remap(fine, 0.28, 0.72, 0.72, 0.9)
    return g.finish(color, roughness, height)


DESERT = (C(186, 150, 104), C(210, 176, 128), C(228, 198, 152))
mat("sand_fine", 3.0, 0.012, "terrain", sand(DESERT, 300.0, rough=(0.88, 0.97)), wet=0.45)
mat("sand_rippled", 4.0, 0.03, "terrain", sand(DESERT, 260.0, ripple=0.6, ripple_count=24), wet=0.45)
mat("sand_coarse", 3.0, 0.016, "terrain",
    sand((C(170, 140, 100), C(194, 164, 122), C(212, 186, 146)), 150.0, speckle=0.14, rough=(0.9, 0.98)), wet=0.4)
mat("sand_gravel", 4.0, 0.05, "terrain",
    sand((C(164, 138, 104), C(186, 160, 124), C(204, 180, 144)), 200.0, gravel=0.42), wet=0.4)
mat("sand_compacted", 4.0, 0.012, "terrain",
    sand((C(168, 140, 102), C(186, 158, 118), C(200, 174, 134)), 220.0, rough=(0.8, 0.9), crack=0.35), wet=0.4)
mat("sand_beach_dry", 3.0, 0.01, "terrain",
    sand((C(204, 186, 148), C(224, 208, 172), C(238, 226, 196)), 300.0, speckle=0.05,
         speck_color=C(150, 132, 110)), wet=0.5)
mat("sand_beach_wet", 3.0, 0.008, "terrain",
    sand((C(136, 118, 92), C(158, 140, 110), C(176, 158, 128)), 300.0, rough=(0.28, 0.5), rill=0.12), wet=0.2)
mat("sand_dune_coastal", 4.0, 0.025, "terrain",
    sand((C(208, 192, 156), C(226, 212, 178), C(240, 230, 202)), 280.0, ripple=0.55, ripple_count=20), wet=0.5)
mat("seabed_sand", 4.0, 0.05, "terrain",
    sand((C(176, 168, 140), C(200, 192, 164), C(218, 212, 188)), 240.0, ripple=0.7, ripple_count=9,
         speckle=0.05, speck_color=C(120, 116, 104), rough=(0.7, 0.85)), wet=0.1)
mat("seabed_sand_mottled", 16.0, 0.025, "terrain", seabed_sand_mottled, wet=0.1)
mat("soil_sandy_mix", 4.0, 0.02, "terrain",
    sand((C(120, 98, 68), C(150, 126, 90), C(176, 150, 110)), 220.0, speckle=0.1, gravel=0.08, gravel_f=44.0),
    wet=0.5)


# ---------------------------------------------------------------------------
# soils and muds
# ---------------------------------------------------------------------------
def desert_soil(g):
    macro = g.noise(2.0, 3.0, 0.55)
    fine = g.noise(240.0, 1.0, 0.5)
    edge = g.voronoi(11.0, "DISTANCE_TO_EDGE")
    crack = g.inv(g.remap(edge, 0.0, 0.035, 0.0, 1.0, smooth=True))
    plate = g.remap(edge, 0.0, 0.3, 0.35, 1.0, smooth=True)
    height = g.mul(g.add(g.mul(plate, 0.6), g.mul(macro, 0.3), g.mul(fine, 0.1)), g.inv(g.mul(crack, 0.85)))
    color = ramp3(g, g.add(g.mul(macro, 0.6), g.mul(fine, 0.4)),
                  (C(170, 144, 106), C(192, 166, 126), C(208, 186, 148)))
    color = g.mixc(color, C(104, 84, 60), g.mul(crack, 0.8))
    return g.finish(color, g.remap(fine, 0.3, 0.7, 0.86, 0.96), height)


mat("desert_soil", 5.0, 0.03, "terrain", desert_soil, wet=0.5)


def clod_soil(palette, furrows=0, straw=0.0, stubble=False, rough=(0.9, 0.98)):
    def recipe(g):
        macro = g.noise(2.4, 3.0, 0.55)
        clods = g.domes(46.0, 0.6)
        small = g.domes(120.0, 0.6)
        fine = g.noise(260.0, 1.0, 0.5)
        height = g.add(g.mul(macro, 0.22), g.mul(clods, 0.42), g.mul(small, 0.2), g.mul(fine, 0.1))
        tone = g.add(g.mul(macro, 0.4), g.mul(clods, 0.3), g.mul(fine, 0.3))
        color = ramp3(g, tone, palette)
        if furrows:
            wave = g.waves(0.0, furrows, warp=g.noise(3.0, 2.0, 0.5), warp_amount=1.4)
            height = g.add(g.mul(height, 0.4), g.mul(wave, 0.6))
            color = g.mixc(color, palette[0], g.mul(g.inv(wave), 0.55))
        if straw:
            bits = g.step(g.noise(190.0, 1.0, 0.5, su=1.0, sv=0.35), 0.62, 0.7)
            color = g.mixc(color, C(170, 146, 96), g.mul(bits, straw))
        if stubble:
            rows = g.waves(0.0, 16.0, sharp=3.0)
            tufts = g.mul(rows, g.step(g.noise(210.0, 1.0, 0.5), 0.5, 0.62))
            color = g.mixc(color, C(204, 182, 116), g.mul(tufts, 0.85))
            height = g.add(g.mul(height, 0.7), g.mul(tufts, 0.3))
        return g.finish(color, g.remap(fine, 0.3, 0.7, rough[0], rough[1]), height)
    return recipe


mat("soil_fertile", 4.0, 0.05, "terrain",
    clod_soil((C(44, 33, 24), C(66, 50, 35), C(90, 69, 48)), straw=0.4), wet=0.55)
mat("soil_agricultural", 4.0, 0.14, "terrain",
    clod_soil((C(80, 61, 41), C(108, 85, 58), C(132, 106, 75)), furrows=8, straw=0.25), wet=0.55)
mat("crop_stubble", 4.0, 0.06, "terrain",
    clod_soil((C(126, 104, 76), C(150, 128, 96), C(170, 148, 114)), stubble=True), wet=0.45)
mat("urban_soil", 4.0, 0.025, "terrain",
    sand((C(116, 98, 76), C(140, 120, 94), C(158, 138, 110)), 200.0, gravel=0.18, gravel_f=44.0, crack=0.2),
    wet=0.5)
mat("earth_packed", 4.0, 0.02, "terrain",
    sand((C(136, 114, 88), C(160, 138, 106), C(182, 162, 130)), 220.0, gravel=0.06, gravel_f=50.0, crack=0.3,
         rough=(0.82, 0.92)), wet=0.45)


def mud_dry_recipe(crack_frequency, hair_frequency, macro_frequency, distortion=0.0):
    def recipe(g):
        macro = g.noise(macro_frequency, 3.0, 0.55)
        fine = g.noise(220.0, 1.0, 0.5)
        edge = g.voronoi(crack_frequency, "DISTANCE_TO_EDGE", distortion=distortion)
        crack = g.inv(g.remap(edge, 0.0, 0.05, 0.0, 1.0, smooth=True))
        hair = g.mul(g.cracks(hair_frequency, 0.02), 0.45)
        curl = g.remap(edge, 0.0, 0.22, 1.0, 0.55, smooth=True)
        height = g.mul(g.add(g.mul(curl, 0.7), g.mul(macro, 0.2), g.mul(fine, 0.1)),
                           g.inv(g.maximum(g.mul(crack, 0.9), g.mul(hair, 0.5))))
        color = ramp3(g, g.add(g.mul(macro, 0.5), g.mul(curl, 0.2), g.mul(fine, 0.3)),
                      (C(146, 124, 94), C(174, 150, 116), C(196, 174, 140)))
        color = g.mixc(color, C(68, 54, 40), g.maximum(g.mul(crack, 0.9), hair))
        return g.finish(color, g.remap(fine, 0.3, 0.7, 0.84, 0.94), height)
    return recipe


def mud_wet(churn=False, ruts=False):
    def recipe(g):
        lumps = g.noise(11.0 if churn else 8.0, 4.0, 0.68, distortion=1.6 if churn else 0.6)
        fine = g.noise(160.0, 2.0, 0.55)
        chunks = g.domes(24.0, 0.6)
        height = g.add(g.mul(lumps, 0.7), g.mul(fine, 0.08), g.mul(chunks, 0.22 if churn else 0.08))
        pools = g.step(height, 0.44, 0.34)
        color = ramp3(g, g.add(g.mul(lumps, 0.7), g.mul(fine, 0.3)),
                      (C(48, 39, 30), C(68, 54, 40), C(90, 73, 54)))
        color = g.mixc(color, C(40, 36, 30), g.mul(pools, 0.7))
        roughness = g.mix(g.remap(fine, 0.3, 0.7, 0.42, 0.62), 0.06, pools)
        height = g.mix(height, 0.36, g.mul(pools, 0.9))
        return g.finish(color, roughness, height)
    return recipe


mat("mud_dry", 4.0, 0.045, "terrain", mud_dry_recipe(9.0, 30.0, 2.0), wet=0.5)
mat("mud_dry_varied", 24.0, 0.045, "terrain", mud_dry_recipe(54.0, 180.0, 6.0), wet=0.5)
mat("mud_dry_mottled", 24.0, 0.045, "terrain",
    mud_dry_recipe(54.0, 180.0, 6.0, distortion=0.06), wet=0.5)
mat("mud_wet", 4.0, 0.06, "terrain", mud_wet(), wet=0.15)
mat("mud_track", 4.0, 0.1, "terrain", mud_wet(churn=True), wet=0.15)


def ground_cover(palette, dry=0.2, tile_blades=170.0):
    def recipe(g):
        blades = g.noise(tile_blades, 2.0, 0.6, su=1.0, sv=0.4)
        clumps = g.noise(18.0, 3.0, 0.6)
        macro = g.noise(2.5, 2.0, 0.5)
        tone = g.add(g.mul(blades, 0.45), g.mul(clumps, 0.35), g.mul(macro, 0.2))
        color = ramp3(g, tone, palette)
        patches = g.step(g.noise(7.0, 3.0, 0.6), 0.58, 0.7)
        color = g.mixc(color, C(152, 140, 86), g.mul(patches, dry))
        height = g.add(g.mul(blades, 0.55), g.mul(clumps, 0.45))
        return g.finish(color, g.remap(blades, 0.3, 0.7, 0.78, 0.92), height)
    return recipe


mat("grass_field", 4.0, 0.05, "terrain", ground_cover((C(56, 82, 34), C(82, 112, 48), C(112, 138, 66)), 0.35),
    wet=0.25)
mat("grass_lawn", 3.0, 0.03, "terrain", ground_cover((C(58, 96, 40), C(80, 120, 52), C(104, 140, 66)), 0.1),
    wet=0.25)


# ---------------------------------------------------------------------------
# rock
# ---------------------------------------------------------------------------
def rock(palette, strata=0.45, crack_f=6.0, pits=0.0, scree=0.0, crust=None, algae=None, rough=(0.74, 0.92)):
    def recipe(g):
        layers = g.noise(5.0, 4.0, 0.62, su=1.0, sv=3.2)
        blocks = g.noise(3.0, 3.0, 0.6)
        fine = g.noise(70.0, 4.0, 0.65)
        network = g.mul(g.cracks(crack_f, 0.016), g.remap(g.noise(3.0, 2.0, 0.5), 0.35, 0.6, 0.15, 1.0))
        hair = g.mul(g.cracks(crack_f * 3.5, 0.012), 0.6)
        height = g.add(g.mul(layers, strata), g.mul(blocks, 0.75 - strata), g.mul(fine, 0.25))
        height = g.mul(height, g.inv(g.maximum(g.mul(network, 0.85), g.mul(hair, 0.35))))
        tone = g.add(g.mul(layers, 0.45), g.mul(blocks, 0.2), g.mul(fine, 0.35))
        color = ramp3(g, tone, palette)
        color = g.mixc(color, palette[0], g.maximum(g.mul(network, 0.6), g.mul(hair, 0.3)), "MULTIPLY")
        color = g.mixc(color, palette[2], g.mul(g.step(g.noise(11.0, 4.0, 0.65), 0.5, 0.7), 0.35))
        if pits:
            holes = g.maximum(g.domes(30.0, 0.45), g.mul(g.domes(75.0, 0.45), 0.6))
            height = g.sub(height, g.mul(holes, pits))
            color = g.mixc(color, palette[0], g.mul(holes, 0.5))
        if scree:
            mask, dome, rnd = pebbles(g, 19.0, scree)
            stone = g.ramp(rnd, [(0.0, palette[0]), (0.5, palette[2]), (1.0, palette[1])])
            color = g.mixc(color, stone, mask)
            height = g.add(g.mul(height, 0.6), g.mul(dome, 0.4))
        if crust is not None:
            high = g.mul(g.step(height, 0.5, 0.68), g.step(g.noise(6.0, 3.0, 0.6), 0.42, 0.6))
            color = g.mixc(color, crust, g.mul(high, 0.55))
        if algae is not None:
            low = g.mul(g.step(height, 0.42, 0.28), g.step(g.noise(5.0, 3.0, 0.6), 0.4, 0.58))
            color = g.mixc(color, algae, g.mul(low, 0.6))
        return g.finish(color, g.remap(fine, 0.3, 0.7, rough[0], rough[1]), height)
    return recipe


mat("rock_bedrock", 9.0, 0.25, "terrain",
    rock((C(98, 74, 60), C(134, 102, 80), C(164, 132, 104))), wet=0.35)
mat("rock_eroded", 6.0, 0.12, "terrain",
    rock((C(118, 96, 78), C(148, 124, 100), C(176, 152, 124)), strata=0.25, crack_f=9.0, pits=0.22, scree=0.38),
    wet=0.35)
mat("rock_coastal", 6.0, 0.2, "terrain",
    rock((C(68, 64, 58), C(98, 92, 84), C(126, 120, 110)), strata=0.2, crack_f=5.0, pits=0.35,
         crust=C(196, 192, 182), algae=C(66, 84, 50), rough=(0.66, 0.9)), wet=0.3)
mat("seabed_rock", 6.0, 0.25, "terrain",
    rock((C(56, 62, 56), C(84, 92, 80), C(112, 114, 98)), strata=0.15, crack_f=4.0, pits=0.3,
         crust=C(126, 96, 110), algae=C(60, 92, 56), rough=(0.7, 0.88)), wet=0.1)


def shingle(g):
    mask, dome, rnd = pebbles(g, 30.0, 0.95, radius=0.6, randomness=0.9)
    mask2, dome2, rnd2 = pebbles(g, 70.0, 0.9, radius=0.6)
    fine = g.noise(220.0, 1.0, 0.5)
    stone = g.ramp(rnd, [(0.0, C(88, 86, 84)), (0.3, C(142, 136, 128)), (0.6, C(178, 162, 142)),
                         (0.85, C(108, 94, 82)), (1.0, C(200, 194, 184))])
    stone2 = g.ramp(rnd2, [(0.0, C(96, 92, 88)), (0.5, C(150, 140, 126)), (1.0, C(184, 172, 154))])
    color = g.mixc(g.mixc(C(96, 84, 68), stone2, mask2), stone, mask)
    height = g.add(g.mul(dome, 0.7), g.mul(g.mul(dome2, g.inv(mask)), 0.35), g.mul(fine, 0.05))
    return g.finish(color, g.mix(0.9, g.remap(fine, 0.3, 0.7, 0.5, 0.7), mask), height)


def seabed_silt(g):
    macro = g.noise(3.0, 4.0, 0.6)
    fine = g.noise(180.0, 2.0, 0.5)
    mask, dome, _ = pebbles(g, 38.0, 0.12, radius=0.3)
    height = g.sub(g.add(g.mul(macro, 0.75), g.mul(fine, 0.1)), g.mul(dome, 0.35))
    color = ramp3(g, g.add(g.mul(macro, 0.7), g.mul(fine, 0.3)), (C(86, 94, 84), C(108, 116, 102), C(130, 136, 120)))
    color = g.mixc(color, C(40, 44, 40), g.mul(mask, 0.8))
    return g.finish(color, g.remap(fine, 0.3, 0.7, 0.6, 0.8), height)


def gravel(palette, features=44.0):
    def recipe(g):
        distance, rnd = g.cells(features, 0.95)
        distance2, rnd2 = g.cells(features * 2.3)
        stone = g.pow(g.remap(distance, 0.0, 0.62, 1.0, 0.0), 0.45)
        small = g.pow(g.remap(distance2, 0.0, 0.62, 1.0, 0.0), 0.5)
        fine = g.noise(240.0, 1.0, 0.5)
        color = g.ramp(rnd, [(0.0, palette[0]), (0.45, palette[1]), (0.8, palette[2]), (1.0, palette[0])])
        color = g.mixc(color, palette[0], g.mul(g.inv(g.step(stone, 0.05, 0.3)), 0.6))
        height = g.add(g.mul(stone, 0.6), g.mul(small, 0.3), g.mul(fine, 0.1))
        return g.finish(color, g.remap(fine, 0.3, 0.7, 0.8, 0.94), height)
    return recipe


mat("shingle_beach", 3.0, 0.06, "terrain", shingle, wet=0.3)
mat("seabed_silt", 5.0, 0.03, "terrain", seabed_silt, wet=0.1)
mat("gravel_urban", 3.0, 0.035, "terrain", gravel((C(104, 102, 98), C(140, 136, 130), C(172, 168, 160))), wet=0.35)


# ---------------------------------------------------------------------------
# paved urban and historic ground
# ---------------------------------------------------------------------------
def asphalt(patched=False):
    def recipe(g):
        distance, rnd = g.cells(260.0)
        fine = g.noise(300.0, 1.0, 0.5)
        macro = g.noise(2.0, 3.0, 0.55)
        stones = g.step(rnd, 0.72, 0.78)
        color = ramp3(g, g.add(g.mul(macro, 0.6), g.mul(fine, 0.4)), (C(40, 40, 42), C(54, 54, 56), C(68, 68, 70)))
        color = g.mixc(color, C(120, 116, 108), g.mul(stones, 0.55))
        height = g.add(g.mul(fine, 0.4), g.mul(g.remap(distance, 0.0, 0.5, 1.0, 0.0), 0.3), g.mul(macro, 0.3))
        hair = g.mul(g.cracks(5.0, 0.012), g.step(g.noise(2.0, 2.0, 0.5), 0.45, 0.6))
        if patched:
            _, zone = g.cells(3.2, 0.6)
            patch = g.step(zone, 0.66, 0.68)
            color = g.mixc(color, C(30, 30, 32), g.mul(patch, 0.75))
            height = g.add(height, g.mul(patch, 0.12))
            alligator = g.mul(g.cracks(22.0, 0.03), g.mul(g.step(g.noise(2.5, 3.0, 0.6), 0.5, 0.62), g.inv(patch)))
            hair = g.maximum(hair, alligator)
            worn = g.step(g.noise(1.5, 2.0, 0.5), 0.5, 0.7)
            color = g.mixc(color, C(96, 94, 90), g.mul(worn, 0.35))
        color = g.mixc(color, C(18, 18, 18), g.mul(hair, 0.85))
        height = g.mul(height, g.inv(g.mul(hair, 0.8)))
        return g.finish(color, g.remap(fine, 0.3, 0.7, 0.8, 0.93), height)
    return recipe


mat("asphalt_road", 6.0, 0.008, "paved", asphalt(), wet=0.3)
mat("asphalt_patched", 6.0, 0.014, "paved", asphalt(patched=True), wet=0.3)


def concrete(palette, slabs=0, weathered=False, formwork=0):
    def recipe(g):
        macro = g.noise(3.0, 4.0, 0.6)
        fine = g.noise(280.0, 1.0, 0.5)
        pores = g.step(g.noise(150.0, 1.0, 0.5), 0.66, 0.72)
        tone = g.add(g.mul(macro, 0.7), g.mul(fine, 0.3))
        color = ramp3(g, tone, palette)
        height = g.sub(g.add(g.mul(macro, 0.3), g.mul(fine, 0.2), 0.4), g.mul(pores, 0.25))
        color = g.mixc(color, palette[0], g.mul(pores, 0.5))
        streak = g.step(g.noise(7.0, 3.0, 0.6, su=1.0, sv=0.12), 0.56, 0.72)
        color = g.mixc(color, palette[0], g.mul(streak, 0.5 if weathered else 0.2), "MULTIPLY")
        if slabs:
            joint = g.lines(slabs, slabs, 0.004)
            color = g.mixc(color, C(48, 46, 44), g.mul(joint, 0.9))
            height = g.mul(height, g.inv(g.mul(joint, 0.9)))
        if formwork:
            seam = g.lines(0.0, formwork, 0.003)
            height = g.mul(height, g.inv(g.mul(seam, 0.5)))
            color = g.mixc(color, palette[0], g.mul(seam, 0.4))
        if weathered:
            network = g.cracks(4.0, 0.014)
            specks = g.step(g.noise(120.0, 1.0, 0.5), 0.62, 0.68)
            color = g.mixc(color, C(150, 140, 122), g.mul(specks, 0.5))
            color = g.mixc(color, C(40, 38, 36), g.mul(network, 0.85))
            height = g.mul(height, g.inv(g.mul(network, 0.8)))
        return g.finish(color, g.remap(fine, 0.3, 0.7, 0.76, 0.9), height)
    return recipe


GREY = (C(146, 144, 138), C(168, 166, 158), C(188, 186, 178))
mat("concrete_slab", 6.0, 0.01, "paved", concrete(GREY, slabs=2), wet=0.3)
mat("concrete_weathered", 5.0, 0.016, "paved",
    concrete((C(108, 106, 100), C(138, 136, 128), C(162, 158, 148)), weathered=True), wet=0.3)
mat("concrete_cast", 3.0, 0.005, "surface", concrete(GREY, formwork=5), size=512, wet=0.3)
mat("facade_concrete", 3.0, 0.006, "surface",
    concrete((C(134, 132, 126), C(158, 156, 148), C(178, 176, 168)), slabs=2, weathered=False, formwork=3),
    size=512, wet=0.25)


def pavers(columns, rows, palette, joint_color, mortar=0.1, worn=0.3, second=None, bulge=0.0, tile_noise=10.0):
    def recipe(g):
        joint = g.brick(columns, rows, mortar)
        macro = g.noise(tile_noise, 2.0, 0.55)
        fine = g.noise(240.0, 2.0, 0.55)
        tone = g.add(g.mul(macro, 0.65), g.mul(fine, 0.35))
        color = ramp3(g, tone, palette)
        if second is not None:
            color = g.mixc(color, second, g.step(g.noise(tile_noise * 2.2, 1.0, 0.5), 0.5, 0.56))
        stain = g.step(g.noise(3.0, 3.0, 0.6), 0.5, 0.68)
        color = g.mixc(color, palette[0], g.mul(stain, worn), "MULTIPLY")
        color = g.mixc(color, joint_color, joint)
        face = g.inv(joint)
        height = g.add(g.mul(face, 0.62 + bulge), g.mul(fine, 0.14), g.mul(macro, 0.14))
        roughness = g.mix(0.95, g.remap(fine, 0.3, 0.7, 0.62, 0.84), face)
        return g.finish(color, roughness, height)
    return recipe


mat("pavement_tiles", 4.0, 0.012, "paved",
    pavers(20, 40, (C(134, 128, 120), C(154, 148, 138), C(172, 166, 156)), C(96, 86, 72),
           second=C(166, 116, 96)), wet=0.3)
mat("stone_paving", 4.0, 0.03, "paved",
    pavers(5, 8, (C(146, 134, 112), C(170, 158, 134), C(190, 178, 152)), C(84, 74, 60), mortar=0.07, worn=0.45,
           tile_noise=6.0), wet=0.35)
mat("harbor_stone", 5.0, 0.04, "paved",
    pavers(4, 6, (C(112, 110, 100), C(142, 138, 126), C(166, 160, 146)), C(52, 56, 48), mortar=0.06, worn=0.7,
           tile_noise=5.0), wet=0.3)


def cobble(g):
    distance, rnd = g.cells(15.0, 0.72)
    stone = g.remap(distance, 0.0, 0.5, 1.0, 0.0)
    top = g.pow(stone, 0.4)
    fine = g.noise(200.0, 2.0, 0.55)
    macro = g.noise(3.0, 2.0, 0.5)
    color = g.ramp(rnd, [(0.0, C(104, 98, 90)), (0.35, C(134, 124, 110)), (0.7, C(158, 148, 130)),
                         (1.0, C(120, 108, 96))])
    color = g.mixc(color, C(70, 62, 52), g.mul(macro, 0.25), "MULTIPLY")
    joint = g.step(stone, 0.2, 0.04)
    color = g.mixc(color, C(66, 56, 46), joint)
    height = g.add(g.mul(top, 0.82), g.mul(fine, 0.1))
    roughness = g.mix(g.remap(fine, 0.3, 0.7, 0.48, 0.68), 0.95, joint)
    return g.finish(color, roughness, height)


mat("cobblestone", 4.0, 0.05, "paved", cobble, wet=0.3)


def cobblestone_setts(g):
    edge, rnd = g.cell_edges(11.0, 0.82)
    face = g.step(edge, 0.018, 0.06)
    macro = g.noise(4.0, 2.0, 0.58)
    fine = g.noise(180.0, 2.0, 0.55)
    color = g.ramp(rnd, [(0.0, C(112, 108, 101)), (0.32, C(142, 135, 123)),
                         (0.68, C(166, 157, 142)), (1.0, C(128, 122, 114))])
    color = g.mixc(color, C(82, 77, 69), g.mul(macro, 0.18), "MULTIPLY")
    color = g.mixc(color, C(69, 65, 59), g.inv(face))
    height = g.add(g.mul(face, 0.72), g.mul(fine, 0.055), g.mul(macro, 0.08))
    roughness = g.mix(0.95, g.remap(fine, 0.28, 0.72, 0.62, 0.86), face)
    return g.finish(color, roughness, height)


mat("cobblestone_setts", 4.0, 0.035, "paved", cobblestone_setts, wet=0.22)


# ---------------------------------------------------------------------------
# road strips: u runs across the carriageway, v along it
# ---------------------------------------------------------------------------
def track(palette, rut_color, relief_ruts=0.45, tread=40.0, stones=0.25, wet_ruts=False, loose=None):
    def recipe(g):
        ruts = g.maximum(g.band(g.u, 0.3, 0.26), g.band(g.u, 0.7, 0.26))
        wander = g.noise(3.0, 2.0, 0.5, su=0.4, sv=1.0)
        ruts = g.clamp(g.mul(ruts, g.remap(wander, 0.25, 0.6, 0.55, 1.0)))
        macro = g.noise(3.0, 3.0, 0.6)
        fine = g.noise(220.0, 1.0, 0.5)
        ribs = g.mul(g.waves(0.0, tread, sharp=2.0), ruts)
        height = g.add(g.mul(macro, 0.3), g.mul(fine, 0.12), 0.45)
        height = g.sub(height, g.mul(ruts, relief_ruts))
        height = g.add(height, g.mul(ribs, 0.07))
        shoulder = g.sub(g.maximum(g.band(g.u, 0.3, 0.44), g.band(g.u, 0.7, 0.44)), ruts)
        height = g.add(height, g.mul(g.clamp(shoulder), 0.1))
        color = ramp3(g, g.add(g.mul(macro, 0.6), g.mul(fine, 0.4)), palette)
        color = g.mixc(color, rut_color, g.mul(ruts, 0.8))
        color = g.mixc(color, rut_color, g.mul(ribs, 0.4), "MULTIPLY")
        roughness = g.remap(fine, 0.3, 0.7, 0.84, 0.96)
        if stones:
            mask, dome, rnd = pebbles(g, 34.0, stones)
            mask = g.mul(mask, g.inv(ruts))
            stone = loose or g.ramp(rnd, [(0.0, C(110, 98, 86)), (1.0, C(170, 156, 136))])
            color = g.mixc(color, stone, mask)
            height = g.add(height, g.mul(g.mul(dome, g.inv(ruts)), 0.14))
        if wet_ruts:
            water = g.mul(ruts, g.step(wander, 0.38, 0.5))
            roughness = g.mix(roughness, 0.05, water)
            color = g.mixc(color, C(38, 34, 28), g.mul(water, 0.7))
        return g.finish(color, roughness, height)
    return recipe


mat("track_dirt", 6.0, 0.12, "road", track((C(128, 106, 78), C(150, 126, 94), C(170, 146, 112)), C(98, 80, 58)),
    wet=0.45)
mat("track_sand", 6.0, 0.1, "road",
    track((C(180, 148, 106), C(202, 170, 124), C(218, 190, 146)), C(160, 130, 92), relief_ruts=0.4, tread=30.0,
          stones=0.0), wet=0.45)
mat("track_mud", 6.0, 0.16, "road",
    track((C(70, 57, 42), C(92, 75, 55), C(112, 93, 70)), C(50, 41, 31), relief_ruts=0.55, tread=44.0,
          stones=0.08, wet_ruts=True), wet=0.15)
mat("road_gravel", 6.0, 0.05, "road",
    track((C(138, 126, 108), C(160, 148, 128), C(180, 168, 148)), C(176, 164, 144), relief_ruts=0.25, tread=0.0,
          stones=0.5), wet=0.4)


# ---------------------------------------------------------------------------
# decals: metallic channel carries opacity
# ---------------------------------------------------------------------------
def decal_tire(g):
    tracks = g.maximum(g.band(g.u, 0.25, 0.3, 0.35), g.band(g.u, 0.75, 0.3, 0.35))
    chevron = g.math("ABSOLUTE", g.sub(g.math("FRACT", g.mul(g.u, 4.0)), 0.5))
    tread = g.waves(0.0, 24.0, warp=chevron, warp_amount=6.0, sharp=3.0)
    fade = g.remap(g.noise(3.0, 3.0, 0.6), 0.3, 0.6, 0.35, 1.0)
    opacity = g.clamp(g.mul(g.mul(tracks, g.add(0.45, g.mul(tread, 0.45))), fade))
    height = g.sub(0.5, g.mul(tracks, g.add(0.2, g.mul(tread, 0.15))))
    return g.finish(g.rgb(C(72, 58, 42)), 0.9, height, metal=opacity)


def decal_cracks(g):
    network = g.maximum(g.cracks(6.0, 0.02), g.mul(g.cracks(17.0, 0.014), g.step(g.noise(2.0, 2.0, 0.5), 0.45, 0.6)))
    return g.finish(g.rgb(C(20, 20, 20)), 0.95, g.sub(0.5, g.mul(network, 0.4)), metal=network)


def decal_stain(g):
    blot = g.step(g.noise(3.0, 4.0, 0.65), 0.52, 0.7)
    return g.finish(g.rgb(C(30, 28, 26)), g.mix(0.9, 0.25, blot), g.rgb((0.5, 0.5, 0.5, 1.0)), metal=g.mul(blot, 0.7))


def decal_footprints(g):
    def print_at(u_centre, v_centre):
        du = g.math("DIVIDE", g.sub(g.u, u_centre), 0.1)
        dv = g.math("DIVIDE", g.sub(g.v, v_centre), 0.17)
        heel = g.math("SQRT", g.add(g.mul(du, du), g.mul(dv, dv)))
        return g.step(heel, 1.0, 0.72)
    prints = g.maximum(print_at(0.32, 0.27), print_at(0.68, 0.76))
    fade = g.remap(g.noise(3.0, 2.0, 0.5), 0.3, 0.6, 0.5, 1.0)
    return g.finish(g.rgb(C(64, 52, 40)), 0.88, g.sub(0.5, g.mul(prints, 0.35)), metal=g.mul(g.mul(prints, 0.8), fade))


def decal_stripes(bars, margin, line):
    """White road paint: bars across the strip (crosswalk) or thin bay lines (parking)."""
    def recipe(g):
        paint = g.mul(g.band(g.v, 0.25 if bars else 0.5, line, 0.15), g.band(g.u, 0.5, margin, 0.04))
        wear = g.remap(g.noise(14.0, 3.0, 0.6), 0.3, 0.62, 0.35, 1.0)
        return g.finish(g.rgb(C(226, 226, 218)), 0.7, g.add(0.5, g.mul(paint, 0.05)), metal=g.mul(paint, wear))
    return recipe


mat("decal_tire_tracks", 2.4, 0.03, "decal", decal_tire, size=512)
mat("decal_footprints", 1.5, 0.02, "decal", decal_footprints, size=256, samples=2)
mat("decal_crosswalk", 1.0, 0.002, "decal", decal_stripes(True, 0.94, 0.5), size=256, samples=2)
mat("decal_parking", 2.5, 0.002, "decal", decal_stripes(False, 0.98, 0.06), size=256, samples=2)
mat("decal_cracks", 4.0, 0.01, "decal", decal_cracks, size=512)
mat("decal_stain", 4.0, 0.0, "decal", decal_stain, size=512)


# ---------------------------------------------------------------------------
# building surfaces
# ---------------------------------------------------------------------------
def plaster(palette, peel=0.0, crack=0.4, stain=0.3):
    def recipe(g):
        macro = g.noise(3.0, 4.0, 0.6)
        fine = g.noise(200.0, 2.0, 0.55)
        color = ramp3(g, g.add(g.mul(macro, 0.7), g.mul(fine, 0.3)), palette)
        streak = g.step(g.noise(8.0, 3.0, 0.6, su=1.0, sv=0.1), 0.55, 0.72)
        color = g.mixc(color, C(120, 108, 90), g.mul(streak, stain), "MULTIPLY")
        height = g.add(g.mul(macro, 0.25), g.mul(fine, 0.2), 0.5)
        network = g.cracks(5.0, 0.008)
        color = g.mixc(color, C(70, 62, 52), g.mul(network, crack))
        height = g.mul(height, g.inv(g.mul(network, crack * 0.6)))
        if peel:
            loss = g.step(g.noise(5.0, 4.0, 0.66), 0.52, 0.57)
            joint = g.brick(6, 12, 0.12)
            under = g.mixc(ramp3(g, g.noise(14.0, 2.0, 0.5), (C(128, 112, 90), C(152, 136, 110), C(172, 156, 130))),
                           C(92, 80, 64), joint)
            color = g.mixc(color, under, g.mul(loss, peel))
            height = g.sub(height, g.mul(loss, g.add(0.25, g.mul(joint, 0.2))))
        return g.finish(color, g.remap(fine, 0.3, 0.7, 0.8, 0.94), height)
    return recipe


mat("facade_plaster", 3.0, 0.004, "surface",
    plaster((C(200, 186, 160), C(220, 206, 180), C(232, 222, 200))), size=512, wet=0.3)
mat("plaster_lime", 3.0, 0.004, "surface",
    plaster((C(220, 212, 194), C(236, 230, 214), C(244, 240, 228)), stain=0.45), size=512, wet=0.3)
mat("plaster_weathered", 3.0, 0.02, "surface",
    plaster((C(190, 160, 112), C(210, 182, 134), C(224, 200, 156)), peel=1.0, crack=0.7, stain=0.6), size=512,
    wet=0.35)


def masonry(columns, rows, palette, mortar_color, mortar=0.1, erode=0.0, crust=None, bulge=0.1):
    def recipe(g):
        joint = g.brick(columns, rows, mortar, smooth=0.3 + erode * 0.5)
        tone = g.noise(columns * 1.3, 2.0, 0.5)
        fine = g.noise(180.0, 3.0, 0.6)
        chips = g.step(g.noise(40.0, 3.0, 0.65), 0.6, 0.72)
        color = ramp3(g, g.add(g.mul(tone, 0.7), g.mul(fine, 0.3)), palette)
        color = g.mixc(color, palette[0], g.mul(chips, 0.4 + erode * 0.3))
        face = g.inv(joint)
        height = g.sub(g.add(g.mul(face, 0.6 + bulge), g.mul(fine, 0.18)), g.mul(chips, 0.12 + erode * 0.2))
        if crust is not None:
            salt = g.step(g.noise(4.0, 4.0, 0.65), 0.55, 0.7)
            soot = g.step(g.noise(6.0, 3.0, 0.6, su=1.0, sv=0.12), 0.56, 0.74)
            color = g.mixc(color, crust, g.mul(salt, 0.55))
            color = g.mixc(color, C(60, 56, 50), g.mul(soot, 0.45), "MULTIPLY")
        color = g.mixc(color, mortar_color, joint)
        return g.finish(color, g.mix(0.96, g.remap(fine, 0.3, 0.7, 0.72, 0.9), face), height)
    return recipe


mat("stone_masonry", 3.0, 0.03, "surface",
    masonry(6, 12, (C(146, 130, 104), C(170, 154, 126), C(192, 176, 148)), C(108, 96, 80)), size=512, wet=0.35)
mat("stone_weathered", 3.0, 0.045, "surface",
    masonry(4, 8, (C(122, 112, 96), C(148, 138, 120), C(170, 160, 142)), C(78, 72, 62), mortar=0.14, erode=0.8,
            crust=C(214, 210, 198)), size=512, wet=0.35)
mat("facade_stone", 3.0, 0.006, "surface",
    masonry(3, 6, (C(194, 182, 156), C(212, 200, 174), C(226, 216, 192)), C(150, 140, 120), mortar=0.03,
            bulge=0.0), size=512, wet=0.3)
mat("brick_fired", 3.0, 0.012, "surface",
    masonry(12, 40, (C(136, 72, 50), C(160, 90, 62), C(178, 108, 76)), C(176, 168, 150), mortar=0.16), size=512,
    wet=0.35)
mat("mudbrick", 3.0, 0.02, "surface",
    masonry(8, 24, (C(144, 116, 84), C(164, 136, 100), C(182, 154, 118)), C(124, 100, 72), mortar=0.14, erode=0.6),
    size=512, wet=0.5)


def glass(panels=0):
    def recipe(g):
        tint = g.noise(2.0, 2.0, 0.5)
        color = ramp3(g, tint, (C(30, 48, 58), C(42, 64, 74), C(58, 84, 94)))
        roughness = g.rgb((0.08, 0.08, 0.08, 1.0))
        height = g.rgb((0.4, 0.4, 0.4, 1.0))
        if panels:
            frame = g.lines(panels, panels, 0.012)
            _, rnd = g.cells(panels * 1.1, 0.0)
            color = g.mixc(color, C(24, 36, 44), g.mul(g.step(rnd, 0.6, 0.62), 0.5))
            color = g.mixc(color, C(74, 78, 82), frame)
            return g.finish(color, g.mix(0.08, 0.45, frame), g.mix(0.4, 0.7, frame), metal=g.mul(frame, 0.8))
        return g.finish(color, roughness, height)
    return recipe


mat("glass_window", 2.0, 0.0, "surface", glass(), size=256, samples=1)
mat("facade_glass", 3.0, 0.01, "surface", glass(panels=2), size=512)


def glass_daylight(g):
    tint = g.noise(2.0, 2.0, 0.5)
    color = ramp3(g, tint, (C(82, 112, 122), C(112, 146, 156), C(150, 180, 188)))
    frame = g.lines(2, 2, 0.012)
    _, random = g.cells(2.2, 0.0)
    pane_tone = g.step(random, 0.6, 0.62)
    color = g.mixc(color, C(56, 82, 92), g.mul(pane_tone, 0.3))
    color = g.mixc(color, C(128, 142, 146), frame)
    roughness = g.mix(0.16, 0.42, frame)
    height = g.mix(0.4, 0.7, frame)
    return g.finish(color, roughness, height, metal=g.mul(frame, 0.35))


mat("facade_glass_daylight", 3.0, 0.01, "surface", glass_daylight, size=512)


def bay(wall, frame_color, glass_low, glass_high, width=0.5, height_frac=0.5, centre_v=0.55, arch=False,
        shutter=None, sill=True, stain=0.4):
    """One facade bay (window in a wall) used by the box LOD of buildings."""
    def recipe(g):
        macro = g.noise(3.0, 3.0, 0.6)
        fine = g.noise(160.0, 2.0, 0.55)
        color = ramp3(g, g.add(g.mul(macro, 0.7), g.mul(fine, 0.3)), wall)
        streak = g.step(g.noise(8.0, 3.0, 0.6, su=1.0, sv=0.1), 0.55, 0.74)
        color = g.mixc(color, wall[0], g.mul(streak, stain), "MULTIPLY")
        opening = g.mul(g.band(g.u, 0.5, width, 0.06), g.band(g.v, centre_v, height_frac, 0.06))
        outer = g.mul(g.band(g.u, 0.5, width + 0.07, 0.05), g.band(g.v, centre_v, height_frac + 0.07, 0.05))
        if arch:
            top = g.sub(g.v, centre_v + height_frac * 0.5 - width * 0.5)
            radial = g.math("SQRT", g.add(g.pow(g.math("ABSOLUTE", g.sub(g.u, 0.5)), 2.0),
                                           g.pow(g.maximum(top, 0.0), 2.0)))
            dome = g.step(radial, width * 0.5, width * 0.5 - 0.02)
            opening = g.mul(opening, g.maximum(g.step(top, 0.0, -0.01), dome))
        frame = g.clamp(g.sub(outer, opening))
        pane = g.ramp(g.add(g.mul(g.v, 0.6), g.mul(macro, 0.4)), [(0.2, glass_low), (0.9, glass_high)])
        mullion = g.maximum(g.band(g.u, 0.5, 0.025, 0.2), g.band(g.v, centre_v, 0.02, 0.2))
        pane = g.mixc(pane, frame_color, mullion)
        if shutter is not None:
            slats = g.waves(0.0, 22.0, sharp=2.0)
            pane = g.mixc(g.mixc(shutter, wall[0], g.mul(slats, 0.5), "MULTIPLY"), pane,
                          g.band(g.u, 0.5, width * 0.45, 0.1))
        color = g.mixc(g.mixc(color, frame_color, frame), pane, opening)
        roughness = g.mix(g.remap(fine, 0.3, 0.7, 0.8, 0.94), 0.12 if shutter is None else 0.6, opening)
        relief = g.sub(g.add(0.6, g.mul(frame, 0.25)), g.mul(opening, 0.45))
        if sill:
            ledge = g.mul(g.band(g.u, 0.5, width + 0.12, 0.05),
                          g.band(g.v, centre_v - height_frac * 0.5 - 0.03, 0.035, 0.2))
            color = g.mixc(color, frame_color, ledge)
            relief = g.add(relief, g.mul(ledge, 0.3))
        return g.finish(color, roughness, relief)
    return recipe


GLASS_LOW, GLASS_HIGH = C(26, 38, 46), C(70, 96, 110)
mat("facade_plaster_bay", 3.2, 0.06, "facade",
    bay((C(196, 182, 156), C(216, 202, 176), C(230, 220, 198)), C(96, 84, 70), GLASS_LOW, GLASS_HIGH), size=512)
mat("facade_concrete_bay", 3.2, 0.06, "facade",
    bay((C(130, 128, 122), C(154, 152, 144), C(174, 172, 164)), C(70, 72, 74), GLASS_LOW, GLASS_HIGH, width=0.62),
    size=512)
mat("facade_stone_bay", 3.2, 0.06, "facade",
    bay((C(190, 178, 152), C(210, 198, 172), C(224, 214, 190)), C(84, 74, 62), GLASS_LOW, GLASS_HIGH, width=0.46,
        height_frac=0.56), size=512)


def modern_window_daylight(g):
    tint = g.noise(2.0, 2.0, 0.5)
    color = ramp3(g, tint, (C(96, 130, 142), C(130, 163, 174), C(169, 195, 202)))
    return g.finish(color, 0.2, g.rgb((0.5, 0.5, 0.5, 1.0)))


mat("modern_window_daylight_v4", 2.0, 0.0, "surface", modern_window_daylight, size=256, samples=1)
MODERN_GLASS_LOW, MODERN_GLASS_HIGH = C(92, 123, 134), C(157, 184, 192)
mat("modern_plaster_bay_v4", 3.2, 0.06, "facade",
    bay((C(202, 193, 176), C(221, 213, 197), C(236, 230, 216)), C(128, 132, 130),
        MODERN_GLASS_LOW, MODERN_GLASS_HIGH, stain=0.1), size=512)
mat("modern_concrete_bay_v4", 3.2, 0.06, "facade",
    bay((C(155, 155, 150), C(179, 179, 173), C(200, 200, 192)), C(112, 121, 124),
        MODERN_GLASS_LOW, MODERN_GLASS_HIGH, width=0.62, stain=0.1), size=512)
mat("modern_stone_bay_v4", 3.2, 0.06, "facade",
    bay((C(193, 183, 162), C(215, 205, 184), C(231, 222, 203)), C(135, 125, 111),
        MODERN_GLASS_LOW, MODERN_GLASS_HIGH, width=0.46, height_frac=0.56, stain=0.1), size=512)
mat("modern_plaster_wall_v5", 3.0, 0.004, "surface",
    plaster((C(205, 198, 185), C(225, 219, 205), C(238, 233, 222)),
            crack=0.08, stain=0.08), size=512, wet=0.25)
mat("modern_concrete_wall_v5", 3.0, 0.005, "surface",
    concrete((C(169, 169, 164), C(190, 190, 183), C(210, 209, 201)),
             formwork=3), size=512, wet=0.25)
mat("modern_stone_wall_v5", 3.0, 0.005, "surface",
    masonry(3, 6, (C(202, 193, 177), C(220, 212, 195), C(234, 227, 213)),
            C(178, 169, 153), mortar=0.02, bulge=0.0), size=512, wet=0.25)
mat("hst_stone_bay", 3.0, 0.08, "facade",
    bay((C(142, 126, 100), C(166, 150, 122), C(188, 172, 144)), C(92, 70, 48), C(22, 24, 26), C(50, 56, 60),
        width=0.3, height_frac=0.46, arch=True, shutter=C(84, 104, 96)), size=512)
mat("hst_plaster_bay", 3.0, 0.08, "facade",
    bay((C(214, 204, 184), C(230, 222, 204), C(240, 234, 220)), C(110, 84, 56), C(22, 24, 26), C(50, 56, 60),
        width=0.32, height_frac=0.48, shutter=C(64, 96, 120)), size=512)


def metal(palette, rust=0.35, corrugation=0, metallic=0.0, paint_rough=0.45, streaks=True):
    def recipe(g):
        macro = g.noise(3.0, 3.0, 0.6)
        fine = g.noise(180.0, 2.0, 0.55)
        color = ramp3(g, g.add(g.mul(macro, 0.7), g.mul(fine, 0.3)), palette)
        blot = g.step(g.noise(6.0, 4.0, 0.7), 0.6, 0.7)
        if streaks:
            blot = g.maximum(blot, g.mul(g.step(g.noise(9.0, 3.0, 0.6, su=1.0, sv=0.1), 0.58, 0.72), 0.7))
        blot = g.mul(blot, rust * 2.0)
        corroded = ramp3(g, fine, (C(84, 46, 28), C(124, 70, 42), C(156, 96, 58)))
        color = g.mixc(color, corroded, g.clamp(blot))
        height = g.add(g.mul(fine, 0.1), 0.45, g.mul(g.clamp(blot), 0.08))
        if corrugation:
            height = g.add(g.mul(g.waves(corrugation, 0.0), 0.8), g.mul(fine, 0.05))
        roughness = g.mix(paint_rough, 0.85, g.clamp(blot))
        return g.finish(color, roughness, height, metal=g.mul(g.inv(g.clamp(blot)), metallic))
    return recipe


mat("metal_painted", 2.0, 0.002, "surface",
    metal((C(186, 188, 184), C(202, 204, 200), C(216, 218, 214)), rust=0.3), size=512, tintable=True)
mat("metal_cast", 2.0, 0.003, "surface",
    metal((C(52, 50, 48), C(66, 64, 62), C(82, 80, 78)), rust=0.25, metallic=0.8, paint_rough=0.6), size=512)
mat("metal_corrugated", 3.0, 0.018, "surface",
    metal((C(146, 150, 152), C(168, 172, 174), C(186, 190, 192)), rust=0.4, corrugation=24, metallic=0.55,
          paint_rough=0.5), size=512)


def wood(palette, planks=8, paint=None):
    def recipe(g):
        grain = g.noise(44.0, 3.0, 0.6, su=1.0, sv=0.07)
        fine = g.noise(200.0, 2.0, 0.5, su=1.0, sv=0.2)
        board = g.noise(planks * 0.9, 1.0, 0.5, su=1.0, sv=0.02)
        color = ramp3(g, g.add(g.mul(grain, 0.55), g.mul(board, 0.3), g.mul(fine, 0.15)), palette)
        gap = g.lines(planks, 0.0, 0.006)
        height = g.mul(g.add(g.mul(grain, 0.35), g.mul(fine, 0.1), 0.45), g.inv(g.mul(gap, 0.9)))
        roughness = g.remap(fine, 0.3, 0.7, 0.78, 0.92)
        if paint is not None:
            worn = g.step(g.add(g.mul(g.noise(7.0, 4.0, 0.7), 0.7), g.mul(grain, 0.3)), 0.52, 0.6)
            color = g.mixc(paint, color, worn)
            roughness = g.mix(0.5, roughness, worn)
        color = g.mixc(color, C(36, 30, 24), g.mul(gap, 0.9))
        return g.finish(color, roughness, height)
    return recipe


mat("wood_weathered", 2.0, 0.006, "surface",
    wood((C(104, 88, 68), C(132, 114, 90), C(158, 140, 114))), size=512)
mat("wood_painted", 2.0, 0.005, "surface",
    wood((C(110, 90, 66), C(134, 112, 84), C(156, 134, 104)), paint=C(214, 214, 206)), size=512, tintable=True)


def fabric(palette, bags=False):
    def recipe(g):
        weave = g.mul(g.waves(110.0, 0.0), g.waves(0.0, 110.0))
        macro = g.noise(4.0, 3.0, 0.6)
        color = ramp3(g, g.add(g.mul(macro, 0.7), g.mul(weave, 0.3)), palette)
        height = g.add(g.mul(weave, 0.15), g.mul(macro, 0.2), 0.4)
        if bags:
            joint = g.brick(4, 10, 0.16, smooth=0.9)
            pillow = g.pow(g.inv(joint), 0.5)
            height = g.add(g.mul(pillow, 0.75), g.mul(weave, 0.08))
            color = g.mixc(color, palette[0], g.mul(joint, 0.8), "MULTIPLY")
        return g.finish(color, g.remap(weave, 0.0, 1.0, 0.86, 0.96), height)
    return recipe


mat("fabric_canvas", 2.0, 0.003, "surface",
    fabric((C(112, 108, 78), C(134, 130, 96), C(154, 150, 114))), size=512)
mat("fabric_sandbag", 2.4, 0.05, "surface",
    fabric((C(140, 122, 90), C(164, 146, 110), C(184, 166, 130)), bags=True), size=512)


def roofing(g):
    macro = g.noise(3.0, 4.0, 0.6)
    distance, rnd = g.cells(120.0)
    fine = g.noise(220.0, 1.0, 0.5)
    color = ramp3(g, g.add(g.mul(macro, 0.7), g.mul(fine, 0.3)), (C(64, 62, 60), C(86, 84, 80), C(108, 104, 98)))
    color = g.mixc(color, C(150, 144, 132), g.mul(g.step(rnd, 0.7, 0.76), 0.5))
    seam = g.lines(4.0, 0.0, 0.004)
    color = g.mixc(color, C(36, 36, 36), g.mul(seam, 0.8))
    height = g.add(g.mul(macro, 0.2), g.mul(g.remap(distance, 0.0, 0.5, 1.0, 0.0), 0.3), 0.3, g.mul(seam, 0.2))
    return g.finish(color, g.remap(fine, 0.3, 0.7, 0.82, 0.95), height)


mat("roof_tar", 4.0, 0.01, "surface", roofing, size=512)


# ---------------------------------------------------------------------------
# vegetation and marine surfaces (opaque; foliage shape is real geometry)
# ---------------------------------------------------------------------------
def foliage(palette, streak=0.3, rough=(0.6, 0.8)):
    def recipe(g):
        veins = g.noise(26.0, 3.0, 0.6, su=1.0, sv=streak)
        fine = g.noise(90.0, 2.0, 0.5)
        macro = g.noise(3.0, 2.0, 0.5)
        color = ramp3(g, g.add(g.mul(veins, 0.5), g.mul(macro, 0.3), g.mul(fine, 0.2)), palette)
        height = g.add(g.mul(veins, 0.6), g.mul(fine, 0.2), 0.1)
        return g.finish(color, g.remap(fine, 0.3, 0.7, rough[0], rough[1]), height)
    return recipe


for _name, _palette, _streak, _rough in (
        ("veg_bark", (C(70, 56, 42), C(100, 80, 60), C(128, 106, 82)), 0.12, (0.84, 0.96)),
        ("veg_twig", (C(92, 74, 54), C(120, 100, 72), C(146, 126, 96)), 0.15, (0.84, 0.96)),
        ("veg_leaf_green", (C(42, 68, 28), C(64, 96, 40), C(90, 122, 54)), 0.5, (0.55, 0.75)),
        ("veg_leaf_grey", (C(84, 98, 68), C(110, 122, 88), C(136, 144, 108)), 0.5, (0.6, 0.8)),
        ("veg_grass_dry", (C(146, 128, 82), C(176, 158, 104), C(200, 184, 130)), 0.1, (0.7, 0.88)),
        ("veg_grass_green", (C(60, 94, 36), C(84, 122, 50), C(114, 148, 68)), 0.1, (0.6, 0.8)),
        ("veg_reed", (C(100, 116, 58), C(134, 144, 78), C(172, 162, 102)), 0.08, (0.6, 0.8)),
        ("veg_crop_gold", (C(166, 136, 68), C(198, 168, 90), C(220, 194, 118)), 0.1, (0.65, 0.85)),
        ("veg_crop_green", (C(50, 102, 38), C(76, 130, 52), C(106, 154, 70)), 0.12, (0.55, 0.75)),
        ("veg_palm", (C(48, 80, 36), C(72, 104, 48), C(98, 126, 62)), 0.08, (0.55, 0.75)),
        ("veg_seagrass", (C(38, 82, 50), C(58, 108, 62), C(86, 130, 74)), 0.08, (0.5, 0.7)),
        ("veg_seaweed", (C(66, 58, 28), C(96, 84, 38), C(122, 106, 50)), 0.1, (0.45, 0.65))):
    mat(_name, 1.0, 0.004, "vegetation", foliage(_palette, _streak, _rough), size=256, samples=2)


def coral(g):
    distance, rnd = g.cells(34.0, 0.9)
    bump = g.pow(g.remap(distance, 0.0, 0.55, 1.0, 0.0), 0.6)
    polyp = g.step(g.domes(120.0, 0.35), 0.3, 0.5)
    macro = g.noise(3.0, 3.0, 0.6)
    color = ramp3(g, g.add(g.mul(macro, 0.5), g.mul(rnd, 0.5)), (C(170, 104, 94), C(204, 140, 120), C(228, 180, 152)))
    color = g.mixc(color, C(244, 226, 204), g.mul(polyp, 0.5))
    return g.finish(color, 0.7, g.add(g.mul(bump, 0.8), g.mul(polyp, 0.15)))


mat("coral_reef", 2.0, 0.04, "surface", coral, size=512)

IDS = [definition["id"] for definition in DEFINITIONS]
