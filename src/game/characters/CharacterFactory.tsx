import { Component, Suspense } from 'react'
import type { ErrorInfo, ReactNode } from 'react'
import { Html } from '@react-three/drei'
import { CharacterModel } from './CharacterModel'
import type {
  CharacterAssetReport,
  CharacterAnimationAction,
  CharacterVisualCategory,
} from './characterTypes'

type CharacterFactoryProps = {
  actorId: string
  category: CharacterVisualCategory
  action?: CharacterAnimationAction | null
  clipName?: string
  animate?: boolean
  onAssetReport?: (report: CharacterAssetReport) => void
}

function CharacterLoadError({ actorId, category, message }: {
  actorId: string
  category: CharacterVisualCategory
  message: string
}) {
  return (
    <Html center>
      <div
        role="alert"
        style={{
          background: '#2b1111',
          border: '1px solid #d87b70',
          color: '#fff',
          font: '12px Tahoma, Arial, sans-serif',
          maxWidth: 240,
          padding: 8,
        }}
      >
        تعذر تحميل الشخصية {actorId} ({category}): {message}
      </div>
    </Html>
  )
}

class CharacterLoadBoundary extends Component<
  { actorId: string; category: CharacterVisualCategory; children: ReactNode },
  { error: Error | null }
> {
  state = { error: null as Error | null }

  static getDerivedStateFromError(error: Error) {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(`Character model failed for ${this.props.actorId}:`, error, info)
  }

  render() {
    if (this.state.error) {
      return <CharacterLoadError actorId={this.props.actorId} category={this.props.category} message={this.state.error.message} />
    }
    return this.props.children
  }
}

export function CharacterFactory({
  actorId,
  category,
  action = 'idle',
  clipName,
  animate = true,
  onAssetReport,
}: CharacterFactoryProps) {
  return (
    <CharacterLoadBoundary actorId={actorId} category={category}>
      <Suspense fallback={null}>
        <CharacterModel
          actorId={actorId}
          category={category}
          action={action}
          clipName={clipName}
          animate={animate}
          onAssetReport={onAssetReport}
        />
      </Suspense>
    </CharacterLoadBoundary>
  )
}
