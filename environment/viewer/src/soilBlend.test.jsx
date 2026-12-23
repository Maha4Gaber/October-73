import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import { createStitchedTerrainGrid } from './terrainLod.jsx'
import { applySoilAttributes, createSoilBlendMaterial } from './soilBlend.jsx'
import { createSoilBlendWorld } from './soilBlendWorld.jsx'

describe('diagnostic soil blend', () => {
  it('matches world-space UVs across equal and different-resolution boundaries', () => {
    const grid = createStitchedTerrainGrid({
      size: 24, resolutions: [[32, 16], [32, 16]], heightAt: (x, z) => Math.sin(x / 8) * Math.cos(z / 9),
    })
    try {
      grid.chunks.forEach((chunk) => applySoilAttributes(chunk.geometry, chunk.centerX, chunk.centerZ, 32))
      const firstChunk = grid.chunks[0]
      const position = firstChunk.geometry.getAttribute('position')
      const uv = firstChunk.geometry.getAttribute('uv')
      expect(uv.getX(0)).toBeCloseTo((position.getX(0) + firstChunk.centerX) / 32, 6)
      expect(uv.getY(0)).toBeCloseTo(-(position.getZ(0) + firstChunk.centerZ) / 32, 6)
      const check = (a, b) => {
        const first = a.chunk.geometry.getAttribute('uv')
        const second = b.chunk.geometry.getAttribute('uv')
        for (let i = 0; i <= 32; i += 1) {
          const sample = (side, attribute, coordinate) => {
            const at = coordinate * side.chunk.segments / 32
            const lower = Math.floor(at)
            const upper = Math.min(lower + 1, side.chunk.segments)
            const t = at - lower
            return new THREE.Vector2().fromBufferAttribute(attribute, side.index(lower))
              .lerp(new THREE.Vector2().fromBufferAttribute(attribute, side.index(upper)), t)
          }
          const left = sample(a, first, i)
          const right = sample(b, second, i)
          expect(left.x).toBeCloseTo(right.x, 6)
          expect(left.y).toBeCloseTo(right.y, 6)
        }
      }
      const [nw, ne, sw, se] = grid.chunks
      check({ chunk: nw, index: (i) => i * 33 + 32 }, { chunk: ne, index: (i) => i * 17 })
      check({ chunk: sw, index: (i) => i * 33 + 32 }, { chunk: se, index: (i) => i * 17 })
      check({ chunk: nw, index: (i) => 32 * 33 + i }, { chunk: sw, index: (i) => i })
      check({ chunk: ne, index: (i) => 16 * 17 + i }, { chunk: se, index: (i) => i })
    } finally {
      grid.dispose()
    }
  })

  it('patches the standard shader for all three maps and releases scene resources', () => {
    const sand = Array.from({ length: 3 }, () => new THREE.Texture())
    const dirt = Array.from({ length: 3 }, () => new THREE.Texture())
    const material = createSoilBlendMaterial(sand, dirt)
    const shader = { uniforms: {}, vertexShader: THREE.ShaderLib.standard.vertexShader, fragmentShader: THREE.ShaderLib.standard.fragmentShader }
    material.onBeforeCompile(shader)
    expect(shader.uniforms.dirtMap.value).toBe(dirt[0])
    expect(shader.fragmentShader).toContain('texture2D(dirtNormalMap')
    expect(shader.fragmentShader).toContain('texture2D(dirtRoughnessMap')
    expect(shader.fragmentShader).toContain('sin(vMapUv.x')
    expect(shader.fragmentShader).not.toContain('#include <normal_fragment_maps>')
    expect(() => material.onBeforeCompile({ uniforms: {}, vertexShader: '', fragmentShader: '' })).toThrow()
    material.dispose()

    let disposed = 0
    ;[...sand, ...dirt].forEach((texture) => texture.addEventListener('dispose', () => { disposed += 1 }))
    const world = createSoilBlendWorld({ size: 24, amplitude: 3, frequency: 0.08, seed: 1973 }, sand, dirt)
    expect(world.meshes).toHaveLength(4)
    expect(world.sampleHeight(0, 0)).not.toBeNull()
    const section = world.group.children[world.group.children.length - 1]
    const sectionPositions = section.geometry.getAttribute('position')
    for (let i = 0; i <= 64; i += 1) {
      const height = world.sampleHeight(sectionPositions.getX(i * 2), 24)
      expect(height).not.toBeNull()
      expect(sectionPositions.getY(i * 2)).toBeCloseTo(height, 3)
    }
    world.setSoilBlend(0.25)
    expect(world.meshes[0].material.userData.blendStrength.value).toBe(0.25)
    world.setSoilBlendMask(true)
    expect(world.meshes[0].material.userData.showBlendMask.value).toBe(1)
    world.setSoilSectionVisible(true)
    expect(section.visible).toBe(true)
    expect(() => world.setSoilBlend(2)).toThrow()
    world.setTerrainVisible(false)
    expect(world.meshes.every((mesh) => !mesh.visible)).toBe(true)
    world.dispose()
    expect(disposed).toBe(6)
  })
})
