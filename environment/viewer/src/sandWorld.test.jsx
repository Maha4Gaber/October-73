import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import { createSandWorld } from './sandWorld.jsx'

describe('diagnostic sand material', () => {
  it('uses metre-scaled UVs, PBR maps and disposes resources', () => {
    const textures = [new THREE.Texture(), new THREE.Texture(), new THREE.Texture()]
    let disposed = 0
    textures.forEach((texture) => texture.addEventListener('dispose', () => { disposed += 1 }))
    const world = createSandWorld({ size: 20, amplitude: 0, frequency: 0.08, color: '#ffffff' }, textures)
    const position = world.mesh.geometry.getAttribute('position')
    const uv = world.mesh.geometry.getAttribute('uv')
    expect(uv.getX(0)).toBeCloseTo(position.getX(0) / 1.5, 5)
    expect(uv.getY(0)).toBeCloseTo(-position.getZ(0) / 1.5, 5)
    expect(world.mesh.material.map).toBe(textures[0])
    expect(world.mesh.material.normalMap).toBe(textures[1])
    expect(world.mesh.material.roughnessMap).toBe(textures[2])
    world.setAppearance(0.8, true)
    expect(world.mesh.material.roughness).toBeCloseTo(0.32)
    world.dispose()
    expect(disposed).toBe(3)
  })

  it('rejects missing maps', () => {
    expect(() => createSandWorld({}, [new THREE.Texture()])).toThrow()
  })
})
