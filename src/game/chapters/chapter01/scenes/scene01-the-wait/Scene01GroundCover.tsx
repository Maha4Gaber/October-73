import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import type { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { Box3, Mesh, MeshStandardMaterial, Object3D, Texture } from 'three'
import type { BufferGeometry, InstancedMesh, Material } from 'three'
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js'
import { buildScene01GrassInstances } from './Scene01GrassPlacement'

export type Scene01GrassPart = {
  geometry: BufferGeometry
  material: Material | Material[]
}

function tintGrassMaterial(material: Material): Material {
  const tinted = material.clone()
  if (tinted instanceof MeshStandardMaterial) {
    tinted.color.set('#ffffff')
    tinted.roughness = 1
    tinted.onBeforeCompile = (shader) => {
      const colorChunk = '#include <color_fragment>'
      shader.fragmentShader = shader.fragmentShader.replace(
        colorChunk,
        `${colorChunk}
        float foliageLuminance = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
        diffuseColor.rgb = foliageLuminance * vec3(0.82, 0.67, 0.43);`,
      )
    }
  }
  return tinted
}

export async function loadScene01GrassModel(ktx2Loader: KTX2Loader): Promise<Scene01GrassPart[]> {
  const loader = new GLTFLoader()
  loader.setMeshoptDecoder(MeshoptDecoder)
  loader.setKTX2Loader(ktx2Loader)
  await ktx2Loader.init()
  const gltf: GLTF = await loader.loadAsync(
    `${import.meta.env.BASE_URL}assets/models/scene01/lawn-tufts-v1-lod2.glb`,
  )
  gltf.scene.updateMatrixWorld(true)

  const meshes: Mesh[] = []
  gltf.scene.traverse((object) => {
    if (object instanceof Mesh) meshes.push(object)
  })
  if (meshes.length === 0) throw new Error('The SC01 grass model contains no meshes.')

  const bounds = new Box3()
  const parts: Scene01GrassPart[] = []
  try {
    for (const mesh of meshes) {
      const geometry = mesh.geometry.clone()
      try {
        geometry.applyMatrix4(mesh.matrixWorld)
        geometry.computeBoundingBox()
        if (!geometry.boundingBox) throw new Error('The SC01 grass model has invalid geometry.')
        bounds.union(geometry.boundingBox)
        const material = Array.isArray(mesh.material)
          ? mesh.material.map(tintGrassMaterial)
          : tintGrassMaterial(mesh.material)
        parts.push({ geometry, material })
      } catch (error) {
        geometry.dispose()
        throw error
      }
    }

    if (
      bounds.isEmpty() ||
      ![
        bounds.min.x, bounds.min.y, bounds.min.z,
        bounds.max.x, bounds.max.y, bounds.max.z,
      ].every(Number.isFinite)
    ) {
      throw new Error('The SC01 grass model has invalid bounds.')
    }

    const centerX = (bounds.min.x + bounds.max.x) / 2
    const centerZ = (bounds.min.z + bounds.max.z) / 2
    for (const { geometry } of parts) {
      geometry.translate(-centerX, -bounds.min.y, -centerZ)
      geometry.computeBoundingBox()
      geometry.computeBoundingSphere()
    }
    return parts
  } catch (error) {
    disposeScene01GrassParts(parts)
    throw error
  }
}

export function disposeScene01GrassParts(parts: Scene01GrassPart[]) {
  const materials = new Set<Material>()
  const textures = new Set<Texture>()
  for (const { geometry, material } of parts) {
    geometry.dispose()
    for (const entry of Array.isArray(material) ? material : [material]) {
      materials.add(entry)
      for (const value of Object.values(entry)) {
        if (value instanceof Texture) textures.add(value)
      }
    }
  }
  textures.forEach((texture) => texture.dispose())
  materials.forEach((material) => material.dispose())
}

function GrassPartInstances({
  part,
  instances,
}: {
  part: Scene01GrassPart
  instances: ReturnType<typeof buildScene01GrassInstances>
}) {
  const mesh = useRef<InstancedMesh>(null)
  const transform = useMemo(() => new Object3D(), [])

  useLayoutEffect(() => {
    const target = mesh.current
    if (!target) return
    for (let index = 0; index < instances.length; index++) {
      const instance = instances[index]
      transform.position.set(...instance.position)
      transform.rotation.set(0, instance.rotation, 0)
      transform.scale.set(1, 1, 1)
      transform.updateMatrix()
      target.setMatrixAt(index, transform.matrix)
    }
    target.instanceMatrix.needsUpdate = true
    target.computeBoundingBox()
    target.computeBoundingSphere()
  }, [instances, transform])

  return (
    <instancedMesh
      ref={mesh}
      args={[part.geometry, part.material, instances.length]}
      castShadow={false}
      receiveShadow={false}
      dispose={null}
    />
  )
}

export function Scene01GroundCover({
  ktx2Loader,
  groundHeightAt,
  onLoadError,
}: {
  ktx2Loader: KTX2Loader
  onLoadError: (message: string) => void
  groundHeightAt: (x: number, z: number) => number
}) {
  const [parts, setParts] = useState<Scene01GrassPart[] | null>(null)
  const instances = useMemo(() => buildScene01GrassInstances(groundHeightAt), [groundHeightAt])

  useEffect(() => {
    let active = true
    let loadedParts: Scene01GrassPart[] | null = null
    loadScene01GrassModel(ktx2Loader).then((modelParts) => {
      if (!active) {
        disposeScene01GrassParts(modelParts)
        return
      }
      loadedParts = modelParts
      setParts(modelParts)
    }).catch((reason: unknown) => {
      if (active) onLoadError(reason instanceof Error ? reason.message : String(reason))
    })
    return () => {
      active = false
      if (loadedParts) disposeScene01GrassParts(loadedParts)
    }
  }, [ktx2Loader, onLoadError])

  if (!parts) return null

  return (
    <group name="SC01GroundCover">
      {parts.map((part, index) => (
        <GrassPartInstances key={index} part={part} instances={instances} />
      ))}
    </group>
  )
}
