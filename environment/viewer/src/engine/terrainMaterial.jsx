import * as THREE from 'three'

export const DEBUG_MODES = {
  none: 0, lod: 1, elevation: 2, slope: 3, layers: 4, moisture: 5, vegetation: 6, geology: 7, collision: 8,
  albedo: 9,
}

const LAYER_DEBUG_COLORS = ['#e8c98a', '#f2a65a', '#c7915b', '#8d8f93', '#b9a27b', '#7a5c3e', '#6b4a3a', '#a07a62']

const VERTEX_COMMON = /* glsl */`
varying vec3 vTerrainPos;
varying vec3 vTerrainNormal;
`

const VERTEX_BEGIN = /* glsl */`
vTerrainPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
vTerrainNormal = normal;
`

const FRAGMENT_COMMON = /* glsl */`
varying vec3 vTerrainPos;
varying vec3 vTerrainNormal;
uniform sampler2D tSplatA;
uniform sampler2D tSplatB;
uniform sampler2D tMacroNormal;
uniform sampler2D tFields;
uniform sampler2D tStrata;
uniform sampler2DArray tLayerAlbedo;
uniform sampler2DArray tLayerNormal;
uniform vec4 uLayerA[8];
uniform vec4 uLayerB[8];
uniform vec3 uLayerTint[8];
uniform vec3 uLayerDebug[8];
uniform vec4 uWorld;
uniform vec4 uDetail;
uniform vec4 uSurface;
uniform vec4 uGeo;
uniform vec4 uDebug;
uniform vec4 uWater;
uniform vec4 uInspect;
uniform vec2 uHeightRange;
vec3 terrainNormalWorld;
float terrainRoughness;

float causticHash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float causticNoise(vec2 p) {
  vec2 cell = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(causticHash(cell), causticHash(cell + vec2(1.0, 0.0)), f.x),
             mix(causticHash(cell + vec2(0.0, 1.0)), causticHash(cell + 1.0), f.x), f.y);
}

float terrainCaustics(vec2 p, float t) {
  float broad = causticNoise(p * 0.11 + vec2(t * 0.05, -t * 0.04));
  float detail = causticNoise(p * 0.23 + vec2(-t * 0.07, t * 0.06));
  return smoothstep(0.25, 0.65, broad * detail) * 0.45;
}

vec3 terrainRamp(float t) {
  t = clamp(t, 0.0, 1.0);
  vec3 a = vec3(0.10, 0.25, 0.55);
  vec3 b = vec3(0.20, 0.62, 0.35);
  vec3 c = vec3(0.92, 0.84, 0.36);
  vec3 d = vec3(0.80, 0.30, 0.18);
  vec3 e = vec3(0.97, 0.97, 0.97);
  if (t < 0.25) return mix(a, b, t * 4.0);
  if (t < 0.5) return mix(b, c, (t - 0.25) * 4.0);
  if (t < 0.75) return mix(c, d, (t - 0.5) * 4.0);
  return mix(d, e, (t - 0.75) * 4.0);
}
`

const FRAGMENT_SURFACE = /* glsl */`
{
  vec2 wpos = vTerrainPos.xz;
  float tDist = distance(cameraPosition, vTerrainPos);
  vec2 suv = (wpos + uWorld.x) * uWorld.y;
  suv = suv * ((uWorld.z - 1.0) / uWorld.z) + 0.5 / uWorld.z;
  vec4 sa = texture2D(tSplatA, suv);
  vec4 sb = texture2D(tSplatB, suv);
  vec4 fields = texture2D(tFields, suv);
  vec3 macroN = normalize(texture2D(tMacroNormal, suv).xyz * 2.0 - 1.0);
  vec3 geoN = normalize(vTerrainNormal);
  float farN = smoothstep(uDetail.z, uDetail.w, tDist);
  vec3 baseN = normalize(mix(geoN, macroN, farN));
  float w[8];
  w[0] = sa.r; w[1] = sa.g; w[2] = sa.b; w[3] = sa.a;
  w[4] = sb.r; w[5] = sb.g; w[6] = sb.b; w[7] = sb.a;
  float steep = 1.0 - smoothstep(0.60, 0.80, baseN.y);
  float total = 0.0;
  for (int i = 0; i < 8; i++) {
    w[i] += steep * uLayerB[i].y * 1.6;
    if (uInspect.x >= 0.0) w[i] = abs(float(i) - uInspect.x) < 0.5 ? 1.0 : 0.0;
    total += w[i];
  }
  float nearF = 1.0 - smoothstep(uDetail.x, uDetail.y, tDist);
  vec2 gx = dFdx(wpos);
  vec2 gy = dFdy(wpos);
  vec2 macroPos = wpos + 8.0 * sin(wpos.yx * 0.037 + sin(wpos * 0.021))
                       + 19.0 * sin(wpos * 0.009 + wpos.yx * 0.013);
  vec2 macroDx = dFdx(macroPos);
  vec2 macroDy = dFdy(macroPos);
  float tiling = uInspect.y;
  float blendK = 7.0 * uSurface.y * nearF * uInspect.z;
  vec3 albedo = vec3(0.0);
  vec2 detailN = vec2(0.0);
  float rough = 0.0;
  float wetDark = 0.0;
  float hBlend = 0.0;
  float rockAmount = 0.0;
  vec3 layerDebug = vec3(0.0);
  float sum = 0.0;
  for (int i = 0; i < 8; i++) {
    float wi = w[i] / max(total, 0.0001);
    if (wi > 0.004) {
      float s = uLayerA[i].x * tiling;
      vec3 uvw = vec3(wpos * s, float(i));
      vec4 nearA = textureGrad(tLayerAlbedo, uvw, gx * s, gy * s);
      float fs = s / uLayerA[i].y;
      vec3 farA = textureGrad(tLayerAlbedo, vec3(macroPos * fs + 0.37, float(i)), macroDx * fs, macroDy * fs).rgb;
      vec3 layerColor = mix(farA, nearA.rgb, nearF * 0.55 + 0.42);
      vec4 layerN = vec4(0.5, 0.5, 0.9, 0.0);
      if (nearF > 0.01) layerN = textureGrad(tLayerNormal, uvw, gx * s, gy * s);
      // Height-weighted blend: the taller material wins inside a transition.
      float b = wi * sqrt(wi) * exp((nearA.a - 0.5) * blendK);
      sum += b;
      albedo += b * layerColor * uLayerTint[i];
      detailN += b * (layerN.xy * 2.0 - 1.0) * uLayerA[i].z;
      rough += b * layerN.z * uLayerB[i].x;
      wetDark += b * uLayerA[i].w;
      hBlend += b * nearA.a;
      rockAmount += b * step(0.05, uLayerB[i].y);
      layerDebug += b * uLayerDebug[i];
    }
  }
  sum = max(sum, 0.0001);
  albedo /= sum; detailN /= sum; rough /= sum; wetDark /= sum; hBlend /= sum; rockAmount /= sum;
  layerDebug /= sum;

  float strataT = (vTerrainPos.y + dot(wpos, uGeo.xy)
    + sin(wpos.x * 0.011) * sin(wpos.y * 0.013) * 9.0 - uGeo.z) * uGeo.w;
  vec3 strataTint = texture2D(tStrata, vec2(strataT, 0.25)).rgb * 2.0;
  albedo *= mix(vec3(1.0), strataTint, rockAmount * uSurface.z);
  if (uInspect.x < -1.5) albedo = vec3(0.42, 0.40, 0.37);

  float wet = clamp(uSurface.x + fields.r * uWater.w, 0.0, 1.0);
  float seaDepth = 0.0;
  if (uWater.x > 0.5) {
    float above = vTerrainPos.y - uWorld.w;
    wet = max(wet, 1.0 - smoothstep(0.05, 1.3, above));
    seaDepth = max(-above, 0.0);
  }
  float puddle = smoothstep(0.72, 0.95, wet) * (1.0 - smoothstep(0.34, 0.5, hBlend))
    * smoothstep(0.93, 0.985, baseN.y) * nearF;
  albedo *= mix(1.0, 1.0 - wetDark, wet);
  albedo = mix(albedo, albedo * 0.55, puddle);
  rough = mix(rough, rough * 0.38, wet);
  rough = mix(rough, 0.04, puddle);
  detailN *= (1.0 - puddle) * nearF * uInspect.w;
  albedo *= mix(0.74, 1.0, fields.b);
  if (seaDepth > 0.0) {
    vec3 absorb = exp(-seaDepth * vec3(0.16, 0.045, 0.028) * uWater.z);
    float caustic = terrainCaustics(wpos, uSurface.w) * uWater.y * exp(-seaDepth * 0.09);
    albedo = albedo * absorb * (1.0 + caustic * 2.2);
    rough = max(rough, 0.6);
  }

  int mode = int(uDebug.x + 0.5);
  if (mode == 1) {
    albedo = terrainRamp(uDebug.z / 8.0);
  } else if (mode == 2) {
    float t = (vTerrainPos.y - uHeightRange.x) / max(uHeightRange.y - uHeightRange.x, 1.0);
    float contour = smoothstep(0.0, 0.06, abs(fract(vTerrainPos.y / 20.0) - 0.5) * 2.0);
    albedo = terrainRamp(t) * mix(0.6, 1.0, contour);
  } else if (mode == 3) {
    albedo = terrainRamp(acos(clamp(geoN.y, 0.0, 1.0)) / 1.2);
  } else if (mode == 4) {
    albedo = layerDebug;
  } else if (mode == 5) {
    albedo = mix(vec3(0.75, 0.62, 0.42), vec3(0.08, 0.3, 0.75), wet);
  } else if (mode == 6) {
    albedo = mix(vec3(0.45, 0.4, 0.33), vec3(0.1, 0.75, 0.15), fields.a);
  } else if (mode == 7) {
    albedo = texture2D(tStrata, vec2(strataT, 0.75)).rgb;
  } else if (mode == 8) {
    float slopeDeg = degrees(acos(clamp(geoN.y, 0.0, 1.0)));
    albedo = slopeDeg < 35.0 ? vec3(0.2, 0.7, 0.3) : (slopeDeg < 50.0 ? vec3(0.9, 0.8, 0.2) : vec3(0.85, 0.2, 0.15));
    if (seaDepth > 1.4) albedo = vec3(0.15, 0.35, 0.85);
  }
  if (mode != 0 && mode != 9) { rough = 1.0; detailN = vec2(0.0); }
  if (uDebug.y > 0.5) {
    vec2 cell = abs(fract(wpos / uDebug.w + 0.5) - 0.5) * uDebug.w;
    float line = 1.0 - smoothstep(0.0, max(0.6, tDist * 0.0025), min(cell.x, cell.y));
    albedo = mix(albedo, vec3(1.0, 0.85, 0.1), line * 0.85);
  }
  diffuseColor.rgb = albedo;
  terrainRoughness = clamp(rough, 0.03, 1.0);
  terrainNormalWorld = normalize(vec3(baseN.x + detailN.x, baseN.y, baseN.z - detailN.y));
}
`

function dataTexture(data, size, { srgb = false, filter = THREE.LinearFilter, mipmaps = true } = {}) {
  const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat, THREE.UnsignedByteType)
  texture.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace
  texture.magFilter = filter
  texture.minFilter = mipmaps ? THREE.LinearMipmapLinearFilter : filter
  texture.generateMipmaps = mipmaps
  texture.wrapS = texture.wrapT = THREE.ClampToEdgeWrapping
  texture.needsUpdate = true
  return texture
}

export function createStrataTexture(geology, heightRange) {
  const width = 256
  const data = new Uint8Array(width * 2 * 4)
  const strata = geology?.strata?.length ? geology.strata : [{ top: 1e9, color: '#8a7a6a' }]
  const colors = strata.map((layer) => new THREE.Color(layer.color))
  const mean = new THREE.Color(0, 0, 0)
  colors.forEach((color) => mean.add(color))
  mean.multiplyScalar(1 / colors.length)
  const min = heightRange[0]
  const span = Math.max(1, heightRange[1] - heightRange[0])
  for (let i = 0; i < width; i += 1) {
    const elevation = min + (i + 0.5) / width * span
    let index = strata.findIndex((layer) => elevation < layer.top)
    if (index < 0) index = strata.length - 1
    const color = colors[index]
    const banding = 0.94 + 0.06 * Math.sin(elevation * 0.9)
    data[i * 4] = Math.min(255, color.r / mean.r * 0.5 * banding * 255)
    data[i * 4 + 1] = Math.min(255, color.g / mean.g * 0.5 * banding * 255)
    data[i * 4 + 2] = Math.min(255, color.b / mean.b * 0.5 * banding * 255)
    data[i * 4 + 3] = 255
    const raw = (width + i) * 4
    data[raw] = color.r * 255
    data[raw + 1] = color.g * 255
    data[raw + 2] = color.b * 255
    data[raw + 3] = 255
  }
  const texture = new THREE.DataTexture(data, width, 2, THREE.RGBAFormat, THREE.UnsignedByteType)
  texture.magFilter = texture.minFilter = THREE.LinearFilter
  texture.wrapS = texture.wrapT = THREE.ClampToEdgeWrapping
  texture.needsUpdate = true
  return texture
}

/**
 * Terrain surface material: eight procedural layers blended by splat weights
 * and material height, with wetness, strata tint, underwater absorption and
 * the debug visualisations.  Built on MeshStandardMaterial so lights, fog and
 * shadows keep working.
 */
export function createTerrainMaterial({ manifest, rasters, layerArrays, layerInfo, geology }) {
  const size = manifest.rasters.size
  const textures = {
    splatA: dataTexture(rasters.splatA, size),
    splatB: dataTexture(rasters.splatB, size),
    normal: dataTexture(rasters.normal, size),
    fields: dataTexture(rasters.fields, size),
    strata: createStrataTexture(geology, [manifest.height.min, manifest.height.max]),
  }
  const dip = geology?.dipPerMetre ?? [0, 0]
  const span = Math.max(1, manifest.height.max - manifest.height.min)
  const layerA = []
  const layerB = []
  const tints = []
  const debugColors = []
  for (let i = 0; i < 8; i += 1) {
    const info = layerInfo[i]
    layerA.push(new THREE.Vector4(info ? 1 / info.tileMeters : 1, 6.7, info ? info.normalStrength : 0,
      info ? info.wetDarkening : 0))
    layerB.push(new THREE.Vector4(1, info ? info.rock : 0, 0, 0))
    tints.push(new THREE.Vector3(1, 1, 1))
    const color = new THREE.Color(LAYER_DEBUG_COLORS[i])
    debugColors.push(new THREE.Vector3(color.r, color.g, color.b))
  }
  const uniforms = {
    tSplatA: { value: textures.splatA },
    tSplatB: { value: textures.splatB },
    tMacroNormal: { value: textures.normal },
    tFields: { value: textures.fields },
    tStrata: { value: textures.strata },
    tLayerAlbedo: { value: layerArrays.albedo },
    tLayerNormal: { value: layerArrays.normal },
    uLayerA: { value: layerA },
    uLayerB: { value: layerB },
    uLayerTint: { value: tints },
    uLayerDebug: { value: debugColors },
    uWorld: { value: new THREE.Vector4(manifest.extentMeters / 2, 1 / manifest.extentMeters, size,
      manifest.seaLevel ?? -1e6) },
    uDetail: { value: new THREE.Vector4(90, 420, 500, 1400) },
    uSurface: { value: new THREE.Vector4(0, 0.7, 0.55, 0) },
    uGeo: { value: new THREE.Vector4(dip[0], dip[1], manifest.height.min, 1 / span) },
    uDebug: { value: new THREE.Vector4(0, 0, 0, manifest.tileCells * manifest.spacingMeters) },
    uWater: { value: new THREE.Vector4(manifest.seaLevel === null ? 0 : 1, 0.55, 1, 1) },
    uInspect: { value: new THREE.Vector4(-1, 1, 1, 1) },
    uHeightRange: { value: new THREE.Vector2(manifest.height.min, manifest.height.max) },
  }
  const material = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, metalness: 0 })
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${VERTEX_COMMON}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${VERTEX_BEGIN}`)
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${FRAGMENT_COMMON}`)
      .replace('#include <map_fragment>', FRAGMENT_SURFACE)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = terrainRoughness;')
      .replace('#include <normal_fragment_maps>',
        '#include <normal_fragment_maps>\nnormal = normalize((viewMatrix * vec4(terrainNormalWorld, 0.0)).xyz);')
  }
  material.customProgramCacheKey = () => 'env-terrain-v1'
  const api = {
    material,
    uniforms,
    textures,
    setDebugMode(mode) { uniforms.uDebug.value.x = DEBUG_MODES[mode] ?? 0 },
    setChunkLines(visible) { uniforms.uDebug.value.y = visible ? 1 : 0 },
    setNodeLevel(level) { uniforms.uDebug.value.z = level },
    setWetness(value) { uniforms.uSurface.value.x = value },
    setBlend(value) { uniforms.uSurface.value.y = value },
    setStrata(value) { uniforms.uSurface.value.z = value },
    setTime(value) { uniforms.uSurface.value.w = value },
    setDetailRange(near0, near1, far0, far1) { uniforms.uDetail.value.set(near0, near1, far0, far1) },
    setIsolatedLayer(index) { uniforms.uInspect.value.x = index },
    setTilingScale(value) { uniforms.uInspect.value.y = value },
    setHeightBlend(value) { uniforms.uInspect.value.z = value },
    setNormalScale(value) { uniforms.uInspect.value.w = value },
    setCaustics(value) { uniforms.uWater.value.y = value },
    setMoistureScale(value) { uniforms.uWater.value.w = value },
    setLayer(index, { roughness, normalStrength, tint, tileMeters }) {
      if (roughness !== undefined) layerB[index].x = roughness
      if (normalStrength !== undefined) layerA[index].z = normalStrength
      if (tileMeters !== undefined) layerA[index].x = 1 / tileMeters
      if (tint !== undefined) tints[index].set(tint.r, tint.g, tint.b)
    },
    dispose() {
      material.dispose()
      Object.values(textures).forEach((texture) => texture.dispose())
    },
  }
  return api
}
