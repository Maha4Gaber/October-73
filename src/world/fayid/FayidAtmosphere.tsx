import { useFrame } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import {
  BackSide,
  BufferAttribute,
  Color,
  Matrix4,
  MeshBasicMaterial,
  Quaternion,
  SphereGeometry,
  Vector3,
} from 'three'
import type { InstancedMesh } from 'three'

type DustMote = {
  x: number
  y: number
  z: number
  phase: number
  size: number
}

type DustCluster = {
  x: number
  z: number
  radius: number
  count: number
}

const DUST_CLUSTERS: readonly DustCluster[] = [
  { x: 520, z: 335, radius: 32, count: 10 },
  { x: 500, z: -320, radius: 34, count: 8 },
  { x: -560, z: -330, radius: 30, count: 8 },
  { x: -560, z: 280, radius: 32, count: 8 },
  { x: 490, z: 210, radius: 25, count: 8 },
  { x: 420, z: 325, radius: 28, count: 6 },
]

function createSkyGeometry() {
  const geometry = new SphereGeometry(1, 32, 24)
  const vertices = geometry.getAttribute('position')
  const colors = new Float32Array(vertices.count * 3)
  const horizon = new Color('#c7d7dc')
  const zenith = new Color('#6f9bb5')
  const color = new Color()
  for (let index = 0; index < vertices.count; index += 1) {
    const height = Math.max(0, vertices.getY(index))
    color.copy(horizon).lerp(zenith, Math.pow(height, 0.72))
    color.toArray(colors, index * 3)
  }
  geometry.setAttribute('color', new BufferAttribute(colors, 3))
  return geometry
}

export function buildFayidDustMotes(): DustMote[] {
  let seed = 19670605
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0
    return seed / 0x100000000
  }

  return DUST_CLUSTERS.flatMap(({ x, z, radius, count }) =>
    Array.from({ length: count }, () => {
      const angle = random() * Math.PI * 2
      const distance = Math.sqrt(random()) * radius
      return {
        x: x + Math.cos(angle) * distance,
        y: 0.2 + random() * 1.25,
        z: z + Math.sin(angle) * distance,
        phase: random() * Math.PI * 2,
        size: 0.025 + random() * 0.035,
      }
    }),
  )
}

export function FayidDustMotes() {
  const mesh = useRef<InstancedMesh>(null)
  const motes = useMemo(() => buildFayidDustMotes(), [])
  const geometry = useMemo(() => new SphereGeometry(1, 5, 4), [])
  const material = useMemo(() => new MeshBasicMaterial({
    color: '#c4b38e',
    transparent: true,
    opacity: 0.095,
    depthWrite: false,
  }), [])
  const matrix = useMemo(() => new Matrix4(), [])
  const position = useMemo(() => new Vector3(), [])
  const scale = useMemo(() => new Vector3(), [])
  const rotation = useMemo(() => new Quaternion(), [])

  useEffect(() => () => {
    geometry.dispose()
    material.dispose()
  }, [geometry, material])

  useLayoutEffect(() => {
    const target = mesh.current
    if (!target) return
    motes.forEach((mote, index) => {
      position.set(mote.x, mote.y, mote.z)
      scale.set(mote.size * 1.8, mote.size * 0.55, mote.size)
      matrix.compose(position, rotation, scale)
      target.setMatrixAt(index, matrix)
    })
    target.instanceMatrix.needsUpdate = true
    target.computeBoundingSphere()
  }, [matrix, motes, position, rotation, scale])

  useFrame(({ clock }) => {
    const target = mesh.current
    if (!target) return
    const time = clock.elapsedTime
    motes.forEach((mote, index) => {
      position.set(
        mote.x + Math.sin(time * 0.12 + mote.phase) * 0.7,
        mote.y + Math.sin(time * 0.32 + mote.phase) * 0.12,
        mote.z + Math.sin(time * 0.08 + mote.phase) * 0.45,
      )
      scale.set(mote.size * 1.8, mote.size * 0.55, mote.size)
      matrix.compose(position, rotation, scale)
      target.setMatrixAt(index, matrix)
    })
    target.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh
      ref={mesh}
      args={[geometry, material, motes.length]}
      castShadow={false}
      receiveShadow={false}
      frustumCulled={false}
      dispose={null}
      name="FAYID-WIND-DUST-MOTES"
    />
  )
}

export function FayidDaylight() {
  const skyGeometry = useMemo(() => createSkyGeometry(), [])
  const skyMaterial = useMemo(() => new MeshBasicMaterial({
    side: BackSide,
    vertexColors: true,
    fog: false,
    depthWrite: false,
    toneMapped: false,
  }), [])

  useEffect(() => () => {
    skyGeometry.dispose()
    skyMaterial.dispose()
  }, [skyGeometry, skyMaterial])

  return (
    <>
      <color attach="background" args={['#9cb9ca']} />
      <mesh
        geometry={skyGeometry}
        material={skyMaterial}
        scale={4500}
        renderOrder={-1000}
        frustumCulled={false}
        dispose={null}
        name="FAYID-DAYLIGHT-SKY-DOME"
      />
      <fog attach="fog" args={['#c7d7dc', 1300, 3600]} />
      <hemisphereLight args={['#dce8ed', '#81745e', 0.85]} />
      <directionalLight
        castShadow
        position={[350, 720, 440]}
        intensity={1.45}
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-700}
        shadow-camera-right={700}
        shadow-camera-top={520}
        shadow-camera-bottom={-520}
        shadow-camera-near={1}
        shadow-camera-far={1800}
        shadow-bias={-0.00012}
        shadow-normalBias={0.025}
      />
    </>
  )
}
