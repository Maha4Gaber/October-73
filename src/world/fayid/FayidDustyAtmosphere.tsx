import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import {
  BackSide,
  Color,
  DirectionalLight,
  Mesh,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
} from 'three'

export type DustyAtmosphereSettings = {
  sunElevationDegrees: number
  sunAzimuthDegrees: number
  hazeColor: string
  zenithColor: string
  sunColor: string
  fogDensity: number
}

// Azimuth is measured from +X (east) toward +Z (south); 180 is a sun in the west.
export const SCENE01_ATMOSPHERE: DustyAtmosphereSettings = {
  sunElevationDegrees: 17,
  sunAzimuthDegrees: 200,
  hazeColor: '#d7c8ac',
  zenithColor: '#91b7ce',
  sunColor: '#fff0d6',
  fogDensity: 0.00045,
}

export function sunDirection(settings: DustyAtmosphereSettings): Vector3 {
  const elevation = settings.sunElevationDegrees * Math.PI / 180
  const azimuth = settings.sunAzimuthDegrees * Math.PI / 180
  return new Vector3(
    Math.cos(elevation) * Math.cos(azimuth),
    Math.sin(elevation),
    Math.cos(elevation) * Math.sin(azimuth),
  ).normalize()
}

const skyVertexShader = /* glsl */ `
  varying vec3 vDirection;
  void main() {
    vDirection = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const skyFragmentShader = /* glsl */ `
  uniform vec3 uSunDirection;
  uniform vec3 uHaze;
  uniform vec3 uZenith;
  uniform vec3 uSunColor;
  varying vec3 vDirection;
  void main() {
    vec3 dir = normalize(vDirection);
    float height = max(dir.y, 0.0);
    float zenithMix = pow(height, 0.55);
    vec3 color = mix(uHaze, uZenith, zenithMix);
    // A dense dust layer keeps the horizon band bright and warm instead of fading to blue.
    float dustBand = exp(-height * 5.5);
    color = mix(color, uHaze * 1.05, dustBand * 0.75);
    float sunAmount = max(dot(dir, normalize(uSunDirection)), 0.0);
    color += uSunColor * (pow(sunAmount, 6.0) * 0.32 + pow(sunAmount, 48.0) * 0.55);
    float disc = smoothstep(0.99935, 0.99975, sunAmount);
    color = mix(color, vec3(1.0, 0.93, 0.78), disc * (1.0 - dustBand * 0.25));
    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
  }
`

export function DustyDaylight({
  settings = SCENE01_ATMOSPHERE,
  showSky = true,
}: {
  settings?: DustyAtmosphereSettings
  showSky?: boolean
}) {
  const sunDirectionVector = useMemo(() => sunDirection(settings), [settings])
  const skyGeometry = useMemo(() => new SphereGeometry(1, 40, 24), [])
  const skyMaterial = useMemo(() => new ShaderMaterial({
    side: BackSide,
    depthWrite: false,
    fog: false,
    toneMapped: false,
    uniforms: {
      uSunDirection: { value: sunDirectionVector },
      uHaze: { value: new Color(settings.hazeColor) },
      uZenith: { value: new Color(settings.zenithColor) },
      uSunColor: { value: new Color(settings.sunColor) },
    },
    vertexShader: skyVertexShader,
    fragmentShader: skyFragmentShader,
  }), [settings, sunDirectionVector])
  const dome = useRef<Mesh>(null)
  const light = useRef<DirectionalLight>(null)

  useEffect(() => () => {
    skyGeometry.dispose()
    skyMaterial.dispose()
  }, [skyGeometry, skyMaterial])

  useFrame(({ camera }) => {
    dome.current?.position.copy(camera.position)
    const sun = light.current
    if (!sun) return
    // The shadow frustum follows the player so a small map keeps near shadows crisp.
    sun.target.position.set(camera.position.x, 0, camera.position.z)
    sun.position.copy(sun.target.position).addScaledVector(sunDirectionVector, 420)
    sun.target.updateMatrixWorld()
  })

  return (
    <>
      {showSky && <color attach="background" args={[settings.hazeColor]} />}
      <fogExp2 attach="fog" args={[settings.hazeColor, settings.fogDensity]} />
      {showSky && (
        <mesh
          ref={dome}
          geometry={skyGeometry}
          material={skyMaterial}
          scale={4500}
          renderOrder={-1000}
          frustumCulled={false}
          dispose={null}
          name="SCENE01-DUSTY-SKY-DOME"
        />
      )}
      <hemisphereLight args={['#e6eef4', '#b4a58c', 1.15]} />
      <directionalLight
        ref={light}
        castShadow
        color={settings.sunColor}
        intensity={2.5}
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-130}
        shadow-camera-right={130}
        shadow-camera-top={130}
        shadow-camera-bottom={-130}
        shadow-camera-near={10}
        shadow-camera-far={900}
        shadow-bias={-0.0002}
        shadow-normalBias={0.04}
      />
    </>
  )
}
