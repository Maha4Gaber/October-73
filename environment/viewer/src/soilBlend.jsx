import * as THREE from 'three'

export function applySoilAttributes(geometry, centerX, centerZ, tileMeters = 256) {
  if (!Number.isFinite(centerX) || !Number.isFinite(centerZ) ||
      !Number.isFinite(tileMeters) || tileMeters <= 0) throw new Error('Invalid soil chunk position')
  const positions = geometry.getAttribute('position')
  const uv = geometry.getAttribute('uv')
  if (!positions || !uv || positions.count !== uv.count) throw new Error('Missing soil chunk attributes')
  for (let i = 0; i < positions.count; i += 1) {
    const x = positions.getX(i) + centerX
    const z = positions.getZ(i) + centerZ
    uv.setXY(i, x / tileMeters, -z / tileMeters)
  }
  uv.needsUpdate = true
}

function replaceChunk(source, chunk, replacement) {
  const token = `#include <${chunk}>`
  if (!source.includes(token)) throw new Error(`Missing soil shader chunk: ${chunk}`)
  return source.replace(token, replacement)
}

export function createSoilBlendMaterial(sand, dirt) {
  if (sand.length !== 3 || dirt.length !== 3 || [...sand, ...dirt].some((texture) => !texture.isTexture)) {
    throw new Error('Missing soil blend maps')
  }
  const material = new THREE.MeshStandardMaterial({
    map: sand[0], normalMap: sand[1], roughnessMap: sand[2], roughness: 1, metalness: 0,
  })
  const blendStrength = { value: 1 }
  const showBlendMask = { value: 0 }
  material.userData.blendStrength = blendStrength
  material.userData.showBlendMask = showBlendMask
  material.onBeforeCompile = (shader) => {
    shader.uniforms.dirtMap = { value: dirt[0] }
    shader.uniforms.dirtNormalMap = { value: dirt[1] }
    shader.uniforms.dirtRoughnessMap = { value: dirt[2] }
    shader.uniforms.blendStrength = blendStrength
    shader.uniforms.showBlendMask = showBlendMask
    shader.fragmentShader = replaceChunk(shader.fragmentShader, 'common',
      '#include <common>\nuniform float blendStrength;\nuniform float showBlendMask;\nuniform sampler2D dirtMap;\nuniform sampler2D dirtNormalMap;\nuniform sampler2D dirtRoughnessMap;')
    shader.fragmentShader = replaceChunk(shader.fragmentShader, 'map_fragment', `
      float soilWeight = clamp(0.5 + 0.32 * sin(vMapUv.x * 0.35) + 0.18 * cos(vMapUv.y * 0.3), 0.0, 1.0) * blendStrength;
      vec4 sandColor = texture2D(map, vMapUv);
      vec4 dirtColor = texture2D(dirtMap, vMapUv);
      vec4 blendedColor = mix(sandColor, dirtColor, soilWeight);
      diffuseColor *= mix(blendedColor, vec4(vec3(soilWeight), 1.0), showBlendMask);
    `)
    shader.fragmentShader = replaceChunk(shader.fragmentShader, 'roughnessmap_fragment', `
      float roughnessFactor = roughness * mix(
        texture2D(roughnessMap, vRoughnessMapUv).g,
        texture2D(dirtRoughnessMap, vRoughnessMapUv).g, soilWeight);
    `)
    shader.fragmentShader = replaceChunk(shader.fragmentShader, 'normal_fragment_maps', `
      vec3 sandNormal = texture2D(normalMap, vNormalMapUv).xyz * 2.0 - 1.0;
      vec3 dirtNormal = texture2D(dirtNormalMap, vNormalMapUv).xyz * 2.0 - 1.0;
      vec3 mapN = normalize(mix(sandNormal, dirtNormal, soilWeight));
      mapN.xy *= normalScale;
      normal = normalize(tbn * mapN);
    `)
  }
  material.customProgramCacheKey = () => 'diagnostic-soil-blend-v1'
  return material
}
