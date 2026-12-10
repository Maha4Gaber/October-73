import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import {
  AdditiveBlending,
  Color,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  NormalBlending,
  PlaneGeometry,
  ShaderMaterial,
  Vector3,
} from 'three'
import type { Blending, Mesh } from 'three'
import { getWindAt } from '../wind'

function seededRandom(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 0x100000000
  }
}

function createSeeds(count: number, seed: number): InstancedBufferGeometry {
  const quad = new PlaneGeometry(1, 1)
  const geometry = new InstancedBufferGeometry()
  geometry.index = quad.index
  geometry.setAttribute('position', quad.getAttribute('position'))
  geometry.setAttribute('uv', quad.getAttribute('uv'))
  const random = seededRandom(seed)
  const seeds = new Float32Array(count * 4)
  for (let index = 0; index < seeds.length; index += 1) seeds[index] = random()
  geometry.setAttribute('aSeed', new InstancedBufferAttribute(seeds, 4))
  geometry.instanceCount = count
  return geometry
}

const fragmentShader = /* glsl */ `
  uniform vec3 uColor;
  uniform vec3 uColorEnd;
  uniform float uOpacity;
  varying vec2 vUv;
  varying float vFade;
  varying float vMix;
  varying float vSeed;
  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float r = length(p);
    float lumps = 0.78 + 0.22 * sin(atan(p.y, p.x) * 3.0 + vSeed * 40.0) * sin(r * 5.0 + vSeed * 17.0);
    float alpha = smoothstep(1.0, 0.0, r / lumps);
    alpha *= alpha * uOpacity * vFade;
    if (alpha < 0.002) discard;
    gl_FragColor = vec4(mix(uColor, uColorEnd, vMix), alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

const ambientVertexShader = /* glsl */ `
  attribute vec4 aSeed;
  uniform float uTime;
  uniform vec3 uCenter;
  uniform vec3 uBox;
  uniform vec3 uWind;
  uniform vec2 uSize;
  uniform vec2 uHeight;
  varying vec2 vUv;
  varying float vFade;
  varying float vMix;
  varying float vSeed;
  void main() {
    vUv = uv;
    vSeed = aSeed.w;
    vMix = 0.0;
    vec3 drift = uWind * uTime * (0.55 + aSeed.w * 0.6);
    vec2 wrapped = mod(aSeed.xz * uBox.xz + drift.xz + uBox.xz * 0.5 - uCenter.xz, uBox.xz) - uBox.xz * 0.5;
    float height = uHeight.x + aSeed.y * (uHeight.y - uHeight.x) + sin(uTime * 0.4 + aSeed.z * 20.0) * 0.4;
    vec3 world = vec3(uCenter.x + wrapped.x, height, uCenter.z + wrapped.y);
    float edge = max(abs(wrapped.x) / (uBox.x * 0.5), abs(wrapped.y) / (uBox.z * 0.5));
    vFade = 1.0 - smoothstep(0.7, 1.0, edge);
    float size = mix(uSize.x, uSize.y, aSeed.z);
    vec4 viewPosition = viewMatrix * vec4(world, 1.0);
    viewPosition.xy += position.xy * size;
    gl_Position = projectionMatrix * viewPosition;
  }
`

const emitterVertexShader = /* glsl */ `
  attribute vec4 aSeed;
  uniform float uTime;
  uniform vec3 uOrigin;
  uniform vec3 uWind;
  uniform float uWindFactor;
  uniform float uLifetime;
  uniform float uRise;
  uniform float uSpread;
  uniform vec2 uSize;
  varying vec2 vUv;
  varying float vFade;
  varying float vMix;
  varying float vSeed;
  void main() {
    vUv = uv;
    vSeed = aSeed.w;
    float life = fract(uTime / uLifetime + aSeed.x);
    float age = life * uLifetime;
    vec3 world = uOrigin;
    world.xz += (aSeed.yz - 0.5) * uSpread * (0.4 + life);
    world.y += uRise * age;
    world += uWind * uWindFactor * age * age * 0.12;
    vFade = smoothstep(0.0, 0.08, life) * (1.0 - life);
    vMix = life;
    float size = mix(uSize.x, uSize.y, life) * (0.7 + aSeed.w * 0.6);
    vec4 viewPosition = viewMatrix * vec4(world, 1.0);
    viewPosition.xy += position.xy * size;
    gl_Position = projectionMatrix * viewPosition;
  }
`

function useParticleMaterial(
  vertexShader: string,
  uniforms: ShaderMaterial['uniforms'],
  blending: Blending,
) {
  const material = useMemo(() => new ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms,
    transparent: true,
    depthWrite: false,
    fog: false,
    blending,
  }), [blending, uniforms, vertexShader])
  useEffect(() => () => material.dispose(), [material])
  return material
}

export function AmbientDust({
  count = 160,
  box = [900, 0, 900],
  height = [2, 30],
  size = [40, 120],
  color = '#d9bd92',
  opacity = 0.06,
  windScale = 1,
  seed = 7,
}: {
  count?: number
  box?: [number, number, number]
  height?: [number, number]
  size?: [number, number]
  color?: string
  opacity?: number
  windScale?: number
  seed?: number
}) {
  const geometry = useMemo(() => createSeeds(count, seed), [count, seed])
  const [boxX, boxY, boxZ] = box
  const [heightMin, heightMax] = height
  const [sizeMin, sizeMax] = size
  const uniforms = useMemo(() => ({
    uTime: { value: 0 },
    uCenter: { value: new Vector3() },
    uBox: { value: new Vector3(boxX, boxY, boxZ) },
    uWind: { value: new Vector3() },
    uSize: { value: [sizeMin, sizeMax] },
    uHeight: { value: [heightMin, heightMax] },
    uColor: { value: new Color(color) },
    uColorEnd: { value: new Color(color) },
    uOpacity: { value: opacity },
  }), [boxX, boxY, boxZ, color, heightMin, heightMax, opacity, sizeMin, sizeMax])
  const material = useParticleMaterial(ambientVertexShader, uniforms, NormalBlending)

  const mesh = useRef<Mesh>(null)

  useEffect(() => () => geometry.dispose(), [geometry])

  useFrame(({ clock, camera }) => {
    const target = mesh.current?.material
    if (!(target instanceof ShaderMaterial)) return
    const wind = getWindAt(clock.elapsedTime)
    target.uniforms.uTime.value = clock.elapsedTime
    target.uniforms.uCenter.value.copy(camera.position)
    target.uniforms.uWind.value.set(wind.direction[0], 0, wind.direction[1]).multiplyScalar(wind.speed * windScale)
  })

  return <mesh ref={mesh} geometry={geometry} material={material} frustumCulled={false} renderOrder={10} />
}

export type EmitterPreset = {
  count: number
  lifetime: number
  rise: number
  spread: number
  size: [number, number]
  color: string
  colorEnd: string
  opacity: number
  windFactor: number
  additive: boolean
}

export const EMITTER_PRESETS = {
  smoke: {
    count: 60, lifetime: 9, rise: 2.4, spread: 1.2, size: [1.2, 9],
    color: '#6b655c', colorEnd: '#a79f90', opacity: 0.32, windFactor: 1, additive: false,
  },
  blackSmoke: {
    count: 90, lifetime: 12, rise: 4.2, spread: 2.2, size: [1.8, 16],
    color: '#1d1b19', colorEnd: '#4a4640', opacity: 0.5, windFactor: 1, additive: false,
  },
  fire: {
    count: 36, lifetime: 1.1, rise: 2.6, spread: 0.9, size: [0.9, 0.2],
    color: '#ffb347', colorEnd: '#d9381a', opacity: 0.9, windFactor: 0.4, additive: true,
  },
  dustTrail: {
    count: 40, lifetime: 3.5, rise: 0.5, spread: 1.6, size: [0.8, 5],
    color: '#c9ad82', colorEnd: '#d9c19a', opacity: 0.22, windFactor: 1, additive: false,
  },
} as const satisfies Record<string, EmitterPreset>

export function ParticleEmitter({
  position,
  preset,
  seed = 31,
}: {
  position: readonly [number, number, number]
  preset: EmitterPreset
  seed?: number
}) {
  const geometry = useMemo(() => createSeeds(preset.count, seed), [preset.count, seed])
  const uniforms = useMemo(() => ({
    uTime: { value: 0 },
    uOrigin: { value: new Vector3(...position) },
    uWind: { value: new Vector3() },
    uWindFactor: { value: preset.windFactor },
    uLifetime: { value: preset.lifetime },
    uRise: { value: preset.rise },
    uSpread: { value: preset.spread },
    uSize: { value: [preset.size[0], preset.size[1]] },
    uColor: { value: new Color(preset.color) },
    uColorEnd: { value: new Color(preset.colorEnd) },
    uOpacity: { value: preset.opacity },
  }), [position, preset])
  const material = useParticleMaterial(
    emitterVertexShader,
    uniforms,
    preset.additive ? AdditiveBlending : NormalBlending,
  )

  const mesh = useRef<Mesh>(null)

  useEffect(() => () => geometry.dispose(), [geometry])

  useFrame(({ clock }) => {
    const target = mesh.current?.material
    if (!(target instanceof ShaderMaterial)) return
    const wind = getWindAt(clock.elapsedTime)
    target.uniforms.uTime.value = clock.elapsedTime
    target.uniforms.uWind.value.set(wind.direction[0], 0, wind.direction[1]).multiplyScalar(wind.speed)
  })

  return <mesh ref={mesh} geometry={geometry} material={material} frustumCulled={false} renderOrder={11} />
}
