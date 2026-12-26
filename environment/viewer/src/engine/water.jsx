import * as THREE from 'three'
import { nextUnderwaterState } from '../water.jsx'

const WAVES = [
  { angle: 0.0, length: 46.0, amplitude: 0.34 },
  { angle: 0.55, length: 23.0, amplitude: 0.17 },
  { angle: -0.7, length: 11.5, amplitude: 0.08 },
  { angle: 1.3, length: 6.2, amplitude: 0.04 },
]

const WATER_VERTEX = /* glsl */`
uniform float uTime;
uniform vec4 uWave[4];
uniform vec4 uWorld;
uniform vec4 uShape; // sea level, amplitude scale, flat mode, constant depth
uniform vec3 uCenter;
uniform sampler2D tFields;
varying vec3 vWorld;
varying float vWave;
varying float vDepthV;
float decodeDepth(float code) { return code * code * uWorld.w; }
void main() {
  vec3 world = position + uCenter;
  float depth = uShape.w;
  if (uShape.z < 0.5) {
    vec2 suv = (world.xz + uWorld.x) * uWorld.y;
    suv = suv * ((uWorld.z - 1.0) / uWorld.z) + 0.5 / uWorld.z;
    depth = decodeDepth(texture2D(tFields, suv).g);
    world.y = uShape.x;
  }
  float shoal = smoothstep(0.0, 5.0, depth);
  float fade = 1.0 - smoothstep(350.0, 900.0, distance(world.xz, cameraPosition.xz));
  float waveCell = distance(world.xz, cameraPosition.xz) * 0.07; // radial cell size of the 128-ring sea mesh
  float h = 0.0;
  for (int i = 0; i < 4; i++) {
    float k = 6.2831853 / uWave[i].z;
    float waveFade = 1.0 - smoothstep(uWave[i].z * 0.45, uWave[i].z * 0.9, waveCell);
    h += uWave[i].w * waveFade * sin(dot(uWave[i].xy, world.xz) * k - sqrt(9.81 * k) * uTime);
  }
  h *= uShape.y * (0.25 + 0.75 * shoal) * fade;
  world.y += h;
  vWave = h;
  vDepthV = depth;
  vWorld = world;
  gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
}
`

const WATER_FRAGMENT = /* glsl */`
uniform float uTime;
uniform vec4 uWave[4];
uniform vec4 uWorld;
uniform vec4 uShape;
uniform sampler2D tFields;
uniform vec3 uShallow;
uniform vec3 uDeep;
uniform vec3 uZenith;
uniform vec3 uHorizon;
uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform vec3 uFogColor;
uniform vec4 uOptics; // clarity, foam amount, fog density, underwater flag
varying vec3 vWorld;
varying float vWave;
varying float vDepthV;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
void main() {
  vec2 w = vWorld.xz;
  float depth = uShape.w;
  if (uShape.z < 0.5) {
    vec2 suv = (w + uWorld.x) * uWorld.y;
    suv = suv * ((uWorld.z - 1.0) / uWorld.z) + 0.5 / uWorld.z;
    float code = texture2D(tFields, suv).g;
    depth = code * code * uWorld.w;
  }
  float dist = distance(cameraPosition, vWorld);
  float shoal = smoothstep(0.0, 5.0, depth);
  float detail = 1.0 - smoothstep(250.0, 1500.0, dist);
  float waveCell = distance(cameraPosition.xz, w) * 0.07;
  vec2 grad = vec2(0.0);
  for (int i = 0; i < 4; i++) {
    float k = 6.2831853 / uWave[i].z;
    float waveFade = 1.0 - smoothstep(uWave[i].z * 0.45, uWave[i].z * 0.9, waveCell);
    grad += uWave[i].xy * (uWave[i].w * waveFade * k * cos(dot(uWave[i].xy, w) * k - sqrt(9.81 * k) * uTime));
  }
  grad *= uShape.y * (0.25 + 0.75 * shoal);
  vec2 rip = vec2(noise(w * 0.9 + uTime * 0.7) - noise(w * 0.9 - vec2(0.31, 0.0) + uTime * 0.7),
                  noise(w * 0.9 + vec2(4.1, uTime * 0.6)) - noise(w * 0.9 + vec2(4.1, uTime * 0.6 - 0.31)));
  grad += rip * 0.55 * detail * uShape.y;
  vec3 n = normalize(vec3(-grad.x, 1.0, -grad.y));
  vec3 v = normalize(cameraPosition - vWorld);
  vec3 color;
  float alpha;
  if (uOptics.w > 0.5) {
    // seen from below: Snell's window to the sky, total internal reflection outside it
    float up = clamp(dot(-v, vec3(0.0, 1.0, 0.0)) + n.x * 0.25 + n.z * 0.25, 0.0, 1.0);
    float window = smoothstep(0.62, 0.74, up);
    vec3 sky = mix(uHorizon, uZenith, 0.6) * 1.15 + uSunColor * pow(max(dot(refract(-v, -n, 0.75), uSunDir), 0.0), 60.0);
    color = mix(uDeep * 0.9, sky, window);
    alpha = mix(0.96, 0.82, window);
  } else {
    float fresnel = 0.02 + 0.98 * pow(1.0 - max(dot(n, v), 0.0), 5.0);
    vec3 r = reflect(-v, n);
    r.y = abs(r.y);
    vec3 sky = mix(uHorizon, uZenith, pow(r.y, 0.45));
    sky += uSunColor * (pow(max(dot(r, uSunDir), 0.0), 320.0) * 5.0 + pow(max(dot(r, uSunDir), 0.0), 24.0) * 0.12);
    float thick = 1.0 - exp(-depth * 0.2);
    vec3 body = mix(uShallow, uDeep, thick);
    alpha = clamp(1.0 - exp(-depth * uOptics.x) + fresnel * 0.6, 0.0, 0.985);
    color = mix(body, sky, fresnel);
    float n1 = noise(w * 1.4 + uTime * 0.25);
    float shore = 1.0 - smoothstep(0.0, 0.7, depth + vWave * 0.4);
    float bands = smoothstep(0.55, 0.85, sin(depth * 4.5 - uTime * 1.25 + n1 * 3.0) * 0.5 + 0.5)
      * (1.0 - smoothstep(0.4, 2.4, depth)) * smoothstep(0.02, 0.2, depth);
    float crest = smoothstep(0.55, 1.0, vWave / max(uShape.y * 0.45, 0.05)) * smoothstep(0.35, 0.8, n1);
    float foam = clamp((shore * 0.9 + bands * 0.7 + crest * 0.45) * uOptics.y, 0.0, 1.0) * (0.6 + 0.4 * noise(w * 6.0));
    if (uShape.z > 0.5) foam *= 0.15;
    color = mix(color, vec3(0.93, 0.95, 0.94), foam);
    alpha = max(alpha, foam * 0.92);
  }
  float fogFactor = 1.0 - exp(-uOptics.z * uOptics.z * dist * dist);
  color = mix(color, uFogColor, fogFactor);
  gl_FragColor = vec4(color, alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`

function seaGeometry(rings = 128, segments = 192, inner = 3.0, outer = 14000.0) {
  const positions = []
  const indices = []
  positions.push(0, 0, 0)
  const growth = Math.pow(outer / inner, 1 / (rings - 1))
  for (let ring = 0; ring < rings; ring += 1) {
    const radius = inner * Math.pow(growth, ring)
    for (let s = 0; s < segments; s += 1) {
      const angle = s / segments * Math.PI * 2
      positions.push(Math.cos(angle) * radius, 0, Math.sin(angle) * radius)
    }
  }
  for (let s = 0; s < segments; s += 1) indices.push(0, 1 + (s + 1) % segments, 1 + s)
  for (let ring = 0; ring < rings - 1; ring += 1) {
    const a = 1 + ring * segments
    const b = a + segments
    for (let s = 0; s < segments; s += 1) {
      const n = (s + 1) % segments
      indices.push(a + s, a + n, b + s, a + n, b + n, b + s)
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setIndex(indices)
  return geometry
}

export function seaWaveHeight(x, z, time, windAngle, scale) {
  let height = 0
  for (const wave of WAVES) {
    const angle = windAngle + wave.angle
    const k = Math.PI * 2 / wave.length
    height += wave.amplitude * Math.sin((Math.cos(angle) * x + Math.sin(angle) * z) * k - Math.sqrt(9.81 * k) * time)
  }
  return height * scale
}

function pointInPolygon(x, z, polygon) {
  let inside = false
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i, i += 1) {
    const [ax, az] = polygon[i]
    const [bx, bz] = polygon[j]
    if ((az > z) !== (bz > z) && x < ax + (z - az) * (bx - ax) / (bz - az)) inside = !inside
  }
  return inside
}

/**
 * Sea surface, inland water bodies (canals, drains, ponds) and the
 * above/below water transition.
 */
export class WaterSystem {
  constructor({ manifest, fieldsTexture, bodies = [], store }) {
    this.manifest = manifest
    this.store = store
    this.seaLevel = manifest.seaLevel
    this.group = new THREE.Group()
    this.group.name = 'ENV_water'
    this.time = 0
    this.windAngle = 0
    this.waveScale = 1
    this.turbidity = 0.35
    this.underwater = false
    this.bodies = bodies
    this.materials = []
    const waves = WAVES.map(() => new THREE.Vector4())
    this.shared = {
      uTime: { value: 0 },
      uWave: { value: waves },
      uWorld: { value: new THREE.Vector4(manifest.extentMeters / 2, 1 / manifest.extentMeters,
        manifest.rasters.size, manifest.rasters.maxDepthMeters ?? 64) },
      tFields: { value: fieldsTexture },
      uZenith: { value: new THREE.Color() },
      uHorizon: { value: new THREE.Color() },
      uSunDir: { value: new THREE.Vector3(0, 1, 0) },
      uSunColor: { value: new THREE.Color() },
      uFogColor: { value: new THREE.Color() },
    }
    this.sea = null
    if (this.seaLevel !== null) {
      const material = this.makeMaterial({ flat: false, shallow: '#4fb3a8', deep: '#0b3a5c', clarity: 0.3, foam: 1 })
      this.sea = new THREE.Mesh(seaGeometry(), material)
      this.sea.frustumCulled = false
      this.sea.renderOrder = 5
      this.group.add(this.sea)
    }
    this.bodyMeshes = []
    for (const body of bodies) {
      const mesh = this.buildBody(body)
      if (mesh) {
        this.bodyMeshes.push(mesh)
        this.group.add(mesh)
      }
    }
    this.particles = this.makeParticles()
    this.group.add(this.particles)
    this.setWind(0, 4)
  }

  makeMaterial({ flat, shallow, deep, clarity, foam, depth = 1.2, amplitude = 1 }) {
    const material = new THREE.ShaderMaterial({
      uniforms: {
        ...this.shared,
        uShape: { value: new THREE.Vector4(this.seaLevel ?? 0, amplitude, flat ? 1 : 0, depth) },
        uCenter: { value: new THREE.Vector3() },
        uShallow: { value: new THREE.Color(shallow) },
        uDeep: { value: new THREE.Color(deep) },
        uOptics: { value: new THREE.Vector4(clarity, foam, 0.00005, 0) },
      },
      vertexShader: WATER_VERTEX, fragmentShader: WATER_FRAGMENT,
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
    })
    material.userData.amplitude = amplitude
    this.materials.push(material)
    return material
  }

  buildBody(body) {
    const material = this.makeMaterial({
      flat: true, shallow: body.shallow ?? '#6f8f6a', deep: body.deep ?? '#3d5a45',
      clarity: body.clarity ?? 1.4, foam: 0.2, depth: body.depth ?? 1.2, amplitude: body.amplitude ?? 0.08,
    })
    let geometry
    if (body.polygon) {
      const shape = new THREE.Shape(body.polygon.map(([x, z]) => new THREE.Vector2(x, z)))
      geometry = new THREE.ShapeGeometry(shape)
      const position = geometry.getAttribute('position')
      for (let i = 0; i < position.count; i += 1) {
        const x = position.getX(i)
        const z = position.getY(i)
        position.setXYZ(i, x, body.level, z)
      }
      geometry.setIndex([...geometry.getIndex().array].reverse())
    } else if (body.points && body.points.length > 1) {
      const points = body.points
      const half = body.width / 2
      const positions = []
      const indices = []
      for (let i = 0; i < points.length; i += 1) {
        const prev = points[Math.max(0, i - 1)]
        const next = points[Math.min(points.length - 1, i + 1)]
        let dx = next[0] - prev[0]
        let dz = next[2] - prev[2]
        const length = Math.hypot(dx, dz) || 1
        dx /= length
        dz /= length
        positions.push(points[i][0] - dz * half, points[i][1], points[i][2] + dx * half,
          points[i][0] + dz * half, points[i][1], points[i][2] - dx * half)
        if (i < points.length - 1) {
          const a = i * 2
          indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
        }
      }
      geometry = new THREE.BufferGeometry()
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
      geometry.setIndex(indices)
    } else {
      return null
    }
    geometry.computeBoundingSphere()
    const mesh = new THREE.Mesh(geometry, material)
    mesh.renderOrder = 5
    mesh.userData.body = body
    return mesh
  }

  makeParticles() {
    const count = 900
    const positions = new Float32Array(count * 3)
    for (let i = 0; i < count * 3; i += 1) positions[i] = (Math.random() - 0.5) * 24
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    const points = new THREE.Points(geometry, new THREE.PointsMaterial({
      color: '#cfe6dc', size: 0.035, transparent: true, opacity: 0.55, depthWrite: false }))
    points.frustumCulled = false
    points.visible = false
    return points
  }

  setWind(directionDegrees, speed) {
    this.windAngle = THREE.MathUtils.degToRad(directionDegrees)
    this.waveScale = THREE.MathUtils.clamp(speed / 6, 0.15, 2.4)
    WAVES.forEach((wave, index) => {
      const angle = this.windAngle + wave.angle
      this.shared.uWave.value[index].set(Math.cos(angle), Math.sin(angle), wave.length, wave.amplitude)
    })
    for (const material of this.materials) {
      material.uniforms.uShape.value.y = material.userData.amplitude * (material.uniforms.uShape.value.z > 0.5
        ? 1 : this.waveScale)
    }
  }

  setTurbidity(value) { this.turbidity = value }

  setVisible(visible) { this.group.visible = visible }

  /** Water surface height at (x, z) or null when there is no water there. */
  surfaceAt(x, z) {
    if (this.seaLevel !== null) {
      const ground = this.store.sample(x, z)
      if (ground !== null && ground < this.seaLevel + 0.6) {
        const depth = this.seaLevel - ground
        const shoal = THREE.MathUtils.smoothstep(depth, 0, 5)
        return this.seaLevel + seaWaveHeight(x, z, this.time, this.windAngle, this.waveScale) * (0.25 + 0.75 * shoal)
      }
    }
    for (const body of this.bodies) {
      if (body.polygon && pointInPolygon(x, z, body.polygon)) return body.level
    }
    return null
  }

  depthAt(x, z) {
    const surface = this.surfaceAt(x, z)
    if (surface === null) return 0
    const ground = this.store.sample(x, z)
    return ground === null ? 0 : Math.max(0, surface - ground)
  }

  /**
   * Advance waves and resolve the camera's above/below state.
   * Returns null above water or { depth, color, density, light } below it.
   */
  update(dt, camera, atmosphere) {
    this.time += dt
    this.shared.uTime.value = this.time
    this.shared.uZenith.value.copy(atmosphere.zenithColor)
    this.shared.uHorizon.value.copy(atmosphere.horizonColor)
    this.shared.uSunDir.value.copy(atmosphere.sunDirection)
    this.shared.uSunColor.value.copy(atmosphere.sunColor)
    const surface = this.surfaceAt(camera.position.x, camera.position.z)
    this.underwater = surface === null ? false
      : nextUnderwaterState(this.underwater, camera.position.y, surface, 0.12)
    let state = null
    if (this.underwater) {
      const depth = Math.max(0, surface - camera.position.y)
      const light = Math.exp(-depth * 0.055)
      const color = new THREE.Color('#2f8f93').lerp(new THREE.Color('#062a44'), 1 - Math.exp(-depth * 0.09))
        .multiplyScalar(0.35 + 0.65 * atmosphere.day)
      state = { depth, surface, color, density: 0.018 + this.turbidity * 0.085, light }
    }
    this.shared.uFogColor.value.copy(state ? state.color : atmosphere.fogColor)
    const density = state ? state.density : atmosphere.fog.density
    for (const material of this.materials) {
      material.uniforms.uOptics.value.z = density
      material.uniforms.uOptics.value.w = state ? 1 : 0
    }
    if (this.sea) {
      this.sea.material.uniforms.uCenter.value.set(camera.position.x, 0, camera.position.z)
    }
    this.particles.visible = Boolean(state)
    if (state) this.particles.position.copy(camera.position)
    return state
  }

  dispose() {
    if (this.sea) this.sea.geometry.dispose()
    for (const mesh of this.bodyMeshes) mesh.geometry.dispose()
    for (const material of this.materials) material.dispose()
    this.particles.geometry.dispose()
    this.particles.material.dispose()
  }
}
