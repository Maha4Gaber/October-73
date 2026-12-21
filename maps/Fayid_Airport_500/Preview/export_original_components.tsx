import { OrbitControls } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import { useRef, useState } from 'react'
import type { RefObject } from 'react'
import { createRoot } from 'react-dom/client'
import { Group } from 'three'
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js'
import { FayidAdminBuilding } from '../../../src/world/fayid/FayidAdminBuilding'
import { FayidBarracksBuilding } from '../../../src/world/fayid/FayidBarracksBuilding'
import { FayidClinicBuilding } from '../../../src/world/fayid/FayidClinicBuilding'
import { FayidCommsBuilding } from '../../../src/world/fayid/FayidCommsBuilding'
import { FayidControlBuilding } from '../../../src/world/fayid/FayidControlBuilding'
import { FayidHangarBuilding } from '../../../src/world/fayid/FayidHangarBuilding'
import { FayidMessBuilding } from '../../../src/world/fayid/FayidMessBuilding'
import { FayidStoreBuilding } from '../../../src/world/fayid/FayidStoreBuilding'
import { FayidGuardPost, FayidWaterTower } from '../../../src/world/fayid/FayidSupportBuildings'
import { FayidWorkshopBuilding } from '../../../src/world/fayid/FayidWorkshopBuilding'
import { FAYID_500_GUARDS, fayid500Facility } from '../../../src/world/fayid/Fayid500Plan'

function Buildings({ target }: { target: RefObject<Group | null> }) {
  return (
    <group ref={target} name="FAYID_500_ORIGINAL_BUILDINGS">
      <FayidAdminBuilding facility={fayid500Facility('ADMIN-01')} />
      <FayidBarracksBuilding facility={fayid500Facility('BARRACK-01')} />
      <FayidClinicBuilding facility={fayid500Facility('CLINIC-01')} />
      <FayidCommsBuilding facility={fayid500Facility('COMMS-01')} />
      <FayidControlBuilding facility={fayid500Facility('CONTROL-01')} />
      <FayidHangarBuilding facility={fayid500Facility('HANGAR-01')} />
      <FayidMessBuilding facility={fayid500Facility('MESS-01')} />
      <FayidStoreBuilding facility={fayid500Facility('STORE-01')} />
      <FayidWorkshopBuilding facility={fayid500Facility('WORKSHOP-01')} />
      <FayidWaterTower facility={fayid500Facility('WATER-01')} />
      {FAYID_500_GUARDS.map((facility, index) => (
        <group key={index} name={`GUARD-INSTANCE-${index + 1}`}>
          <FayidGuardPost facility={facility} />
        </group>
      ))}
    </group>
  )
}

function FuelTanks({ target }: { target: RefObject<Group | null> }) {
  const fuel = fayid500Facility('FUEL-01')
  // Mirrors the fuel-tank JSX in FayidAlternativePreview; grounding is applied during integration.
  return (
    <group ref={target} name="FAYID_500_ORIGINAL_FUEL">
      {[-12, 0, 12].map((offset) => (
        <mesh key={offset} position={[fuel.center[0] + offset, 3.2, fuel.center[1]]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[3, 3, 10, 24]} /><meshStandardMaterial color="#aaa99b" roughness={0.8} metalness={0.25} />
        </mesh>
      ))}
    </group>
  )
}

function App() {
  const buildings = useRef<Group>(null)
  const fuel = useRef<Group>(null)
  const [status, setStatus] = useState('Ready.')
  const [busy, setBusy] = useState(false)

  async function exportGroup(group: Group | null, filename: string) {
    if (!group) {
      setStatus('The selected component group is not ready.')
      return
    }
    setBusy(true)
    setStatus('Preparing GLB...')
    try {
      group.updateMatrixWorld(true)
      const result = await new GLTFExporter().parseAsync(group, { binary: true, onlyVisible: true })
      if (!(result instanceof ArrayBuffer)) throw new Error('Exporter did not return binary GLB data.')
      const url = URL.createObjectURL(new Blob([result], { type: 'model/gltf-binary' }))
      const link = document.createElement('a')
      link.href = url
      link.download = filename
      link.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000)
      setStatus('Download requested. Confirm that the browser saved the file.')
    } catch (error) {
      console.error('Component export failed:', error)
      setStatus(`Export failed: ${error instanceof Error ? error.message : String(error)}`)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <aside style={{ position: 'absolute', zIndex: 1, background: '#fff', padding: 12 }}>
        <button disabled={busy} onClick={() => exportGroup(buildings.current, 'Fayid_Airport_500_Original_Buildings_Reexport.glb')}>Export buildings</button>
        <button disabled={busy} onClick={() => exportGroup(fuel.current, 'Fayid_Airport_500_Original_Fuel.glb')}>Export fuel tanks</button>
        <p role="status">{status}</p>
      </aside>
      <Canvas camera={{ position: [300, 240, 300], fov: 45, near: 0.1, far: 1500 }}>
        <color attach="background" args={['#b9b08f']} />
        <ambientLight intensity={1.2} />
        <directionalLight position={[180, 400, 180]} intensity={2} />
        <Buildings target={buildings} />
        <FuelTanks target={fuel} />
        <OrbitControls target={[0, 0, 0]} />
      </Canvas>
    </>
  )
}

const root = document.getElementById('root')
if (!root) throw new Error('Original component exporter root is missing.')
createRoot(root).render(<App />)
