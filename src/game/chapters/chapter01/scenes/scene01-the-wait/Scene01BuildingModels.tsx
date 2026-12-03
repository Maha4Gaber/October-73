import { useEffect, useMemo, useState } from 'react'
import { Box3, Color, Mesh, MeshStandardMaterial, Texture, Vector3 } from 'three'
import type { Material, Object3D } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js'
import type { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import type { Scene01Point } from './Scene01Config'

type Scene01BuildingModel = {
  scene: Object3D
  size: Vector3
}

function ageBuildingMaterial(material: Material): Material {
  const aged = material.clone()
  if (aged instanceof MeshStandardMaterial) {
    if (/wall/i.test(aged.name)) {
      aged.color.set('#ffffff')
      aged.roughness = 1
      aged.onBeforeCompile = (shader) => {
        const colorChunk = '#include <color_fragment>'
        shader.vertexShader = shader.vertexShader
          .replace(
            '#include <common>',
            '#include <common>\nvarying vec3 vWallLocalPosition;',
          )
          .replace(
            '#include <begin_vertex>',
            '#include <begin_vertex>\nvWallLocalPosition = position;',
          )
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <common>',
          '#include <common>\nvarying vec3 vWallLocalPosition;',
        )
        shader.fragmentShader = shader.fragmentShader.replace(
          colorChunk,
          `${colorChunk}
          float plasterShade = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
          vec3 agedPlaster = vec3(0.32, 0.25, 0.16) + plasterShade * vec3(0.62, 0.54, 0.39);
          float stainPattern = 0.5 + 0.5 * sin(vWallLocalPosition.x * 4.7 + sin(vWallLocalPosition.z * 2.9) * 1.8);
          float lowerWallDirt = (1.0 - smoothstep(0.25, 1.3, vWallLocalPosition.y)) * (0.2 + 0.18 * stainPattern);
          diffuseColor.rgb = mix(agedPlaster, vec3(0.18, 0.14, 0.09), lowerWallDirt);`,
        )
      }
    } else if (/concrete/i.test(aged.name)) {
      aged.color.multiply(new Color('#a69b83'))
      aged.roughness = 1
    } else if (/roof/i.test(aged.name)) {
      aged.color.multiply(new Color('#817965'))
      aged.roughness = 0.95
    } else if (/window/i.test(aged.name)) {
      aged.color.multiply(new Color('#77776d'))
      aged.opacity = 0.72
      aged.transparent = true
      aged.depthWrite = false
      aged.roughness = 0.85
    } else {
      aged.color.multiply(new Color('#a89c83'))
      aged.roughness = 0.95
    }
  }
  return aged
}

function disposeBuildingModel(scene: Object3D) {
  const geometries = new Set<Mesh['geometry']>()
  const materials = new Set<Material>()
  const textures = new Set<Texture>()
  scene.traverse((object) => {
    if (!(object instanceof Mesh)) return
    geometries.add(object.geometry)
    for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
      materials.add(material)
      for (const value of Object.values(material)) {
        if (value instanceof Texture) textures.add(value)
      }
    }
  })
  geometries.forEach((geometry) => geometry.dispose())
  textures.forEach((texture) => texture.dispose())
  materials.forEach((material) => material.dispose())
}

async function loadBuildingModel(ktx2Loader: KTX2Loader): Promise<Scene01BuildingModel> {
  const loader = new GLTFLoader()
  loader.setMeshoptDecoder(MeshoptDecoder)
  loader.setKTX2Loader(ktx2Loader)

  await ktx2Loader.init()
  const gltf: GLTF = await loader.loadAsync(
    `${import.meta.env.BASE_URL}assets/models/scene01/control-building-base.glb.glb`,
  )

  const scene = gltf.scene
  scene.updateMatrixWorld(true)
  scene.traverse((object) => {
    if (object instanceof Mesh) {
      if (/cabinets|fans|air.?conditioning/i.test(object.name)) {
        object.visible = false
        return
      }
      object.castShadow = true
      object.receiveShadow = true
      object.material = Array.isArray(object.material)
        ? object.material.map(ageBuildingMaterial)
        : ageBuildingMaterial(object.material)
    }
  })

  const bounds = new Box3().setFromObject(scene)
  const size = bounds.getSize(new Vector3())
  if (
    bounds.isEmpty() ||
    ![size.x, size.y, size.z, bounds.min.y].every(Number.isFinite) ||
    size.x <= 0 ||
    size.y <= 0 ||
    size.z <= 0
  ) {
    disposeBuildingModel(scene)
    throw new Error('The SC01 building model has invalid dimensions.')
  }

  const center = bounds.getCenter(new Vector3())
  scene.position.set(-center.x, -bounds.min.y, -center.z)
  scene.updateMatrixWorld(true)
  return { scene, size }
}

function BuildingFacadeDetails({ model, frontSide }: {
  model: Scene01BuildingModel
  frontSide: 1 | -1
}) {
  const halfWidth = model.size.x / 2
  const halfDepth = model.size.z / 2
  const doorOffset = halfWidth * 0.78
  const frontZ = frontSide * (halfDepth + 0.08)
  const ventPositions = [-halfWidth * 0.48, halfWidth * 0.48]

  return (
    <group>
      {[-doorOffset, doorOffset].map((x) => (
        <group key={x}>
          <mesh position={[x, 0.12, frontSide * (halfDepth + 0.28)]} castShadow receiveShadow>
            <boxGeometry args={[1.8, 0.18, 0.48]} />
            <meshStandardMaterial color="#928a78" roughness={1} />
          </mesh>
          <mesh position={[x, 0.04, frontSide * (halfDepth + 0.66)]} castShadow receiveShadow>
            <boxGeometry args={[1.9, 0.08, 0.34]} />
            <meshStandardMaterial color="#847c6b" roughness={1} />
          </mesh>
        </group>
      ))}

      {ventPositions.map((x) => (
        <group key={x} position={[x, model.size.y * 0.77, frontZ]}>
          <mesh castShadow>
            <boxGeometry args={[0.78, 0.3, 0.12]} />
            <meshStandardMaterial color="#625b4d" roughness={0.94} metalness={0.12} />
          </mesh>
          {[-0.08, 0, 0.08].map((y) => (
            <mesh key={y} position={[0, y, frontSide * 0.07]}>
              <boxGeometry args={[0.58, 0.025, 0.025]} />
              <meshStandardMaterial color="#332f29" roughness={0.9} metalness={0.16} />
            </mesh>
          ))}
        </group>
      ))}

      <mesh position={[-doorOffset, model.size.y * 0.65, frontZ]} castShadow>
        <boxGeometry args={[0.34, 0.16, 0.14]} />
        <meshStandardMaterial color="#494439" roughness={0.86} metalness={0.18} />
      </mesh>
      <mesh position={[-doorOffset, model.size.y * 0.65 - 0.08, frontZ + frontSide * 0.08]}>
        <sphereGeometry args={[0.045, 8, 6]} />
        <meshStandardMaterial color="#6e5737" emissive="#b98543" emissiveIntensity={0.18} roughness={0.8} />
      </mesh>
      <mesh
        position={[halfWidth - 0.15, model.size.y * 0.42, frontZ]}
        castShadow
      >
        <cylinderGeometry args={[0.025, 0.025, model.size.y * 0.58, 8]} />
        <meshStandardMaterial color="#665d4d" roughness={0.92} metalness={0.14} />
      </mesh>
    </group>
  )
}

function BuildingInstance({
  model,
  position,
  dimensions,
  rotation = 0,
  frontSide,
}: {
  model: Scene01BuildingModel
  position: Scene01Point
  dimensions: readonly [number, number, number]
  rotation?: number
  frontSide: 1 | -1
}) {
  const scene = useMemo(() => model.scene.clone(true), [model])
  const scale: [number, number, number] = [
    dimensions[0] / model.size.x,
    dimensions[1] / model.size.y,
    dimensions[2] / model.size.z,
  ]

  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <mesh position={[0, 0.04, 0]} receiveShadow>
        <boxGeometry args={[dimensions[0] + 0.5, 0.08, dimensions[2] + 0.5]} />
        <meshStandardMaterial color="#938b79" roughness={1} />
      </mesh>
      <group scale={scale}>
        <primitive object={scene} dispose={null} />
        <BuildingFacadeDetails model={model} frontSide={frontSide} />
      </group>
    </group>
  )
}

export function Scene01BuildingModels({
  ktx2Loader,
  operationsPosition,
  storePosition,
  onLoadError,
}: {
  ktx2Loader: KTX2Loader
  operationsPosition: Scene01Point
  storePosition: Scene01Point
  onLoadError: (message: string) => void
}) {
  const [model, setModel] = useState<Scene01BuildingModel | null>(null)

  useEffect(() => {
    let active = true
    let loadedModel: Scene01BuildingModel | null = null
    loadBuildingModel(ktx2Loader).then((building) => {
      if (!active) {
        disposeBuildingModel(building.scene)
        return
      }
      loadedModel = building
      setModel(building)
    }).catch((reason: unknown) => {
      if (active) onLoadError(reason instanceof Error ? reason.message : String(reason))
    })
    return () => {
      active = false
      if (loadedModel) disposeBuildingModel(loadedModel.scene)
    }
  }, [ktx2Loader, onLoadError])

  if (!model) return null

  return (
    <>
      <BuildingInstance
        model={model}
        position={operationsPosition}
        dimensions={[20, 3.5, 12]}
        rotation={Math.PI}
        frontSide={1}
      />
      <BuildingInstance
        model={model}
        position={storePosition}
        dimensions={[8, 3, 5]}
        frontSide={-1}
      />
    </>
  )
}
