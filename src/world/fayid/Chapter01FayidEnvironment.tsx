import { Suspense } from 'react'
import {
  FayidAlternativeDesert,
  FayidAlternativeWorld,
  FayidAlternativeWorldBoundary,
} from './FayidAlternativePreview'
import type { FayidSurfaceHeightAt } from './FayidSurfaceMaterials'
import type { FayidAccessibleBuildingId } from './FayidNavigation'
import { FayidDaylight, FayidDustMotes } from './FayidAtmosphere'

const NO_OPEN_DOORS: ReadonlySet<string> = new Set()
const onReadyNoop = () => {}

export function Chapter01FayidEnvironment({
  activeInteriorId = null,
  openDoorIds = NO_OPEN_DOORS,
  groundHeightAt,
  onError,
}: {
  activeInteriorId?: FayidAccessibleBuildingId | null
  openDoorIds?: ReadonlySet<string>
  groundHeightAt?: FayidSurfaceHeightAt
  onError: (message: string) => void
}) {
  return (
    <>
      <FayidDaylight />
      <FayidDustMotes />
      <FayidAlternativeWorldBoundary onError={onError}>
        <Suspense fallback={null}>
          <FayidAlternativeDesert />
          <FayidAlternativeWorld
            activeInteriorId={activeInteriorId}
            openDoorIds={openDoorIds}
            groundHeightAt={groundHeightAt}
            onError={onError}
            onReady={onReadyNoop}
            showLabels={false}
            showWallTextures={false}
          />
        </Suspense>
      </FayidAlternativeWorldBoundary>
    </>
  )
}
