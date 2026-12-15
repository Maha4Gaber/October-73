import { describe, expect, it } from 'vitest'
import { selectScene01Mp4MimeType } from '../src/archive/game/chapters/chapter01/scenes/scene01-the-wait/Scene01ScreenRecorder'

describe('SC01 MP4 recording', () => {
  it('prefers the MP4 H.264/AAC format when supported', () => {
    const mimeType = selectScene01Mp4MimeType((type) =>
      type === 'video/mp4;codecs=avc1.42E01E,mp4a.40.2' || type === 'video/mp4',
    )

    expect(mimeType).toBe('video/mp4;codecs=avc1.42E01E,mp4a.40.2')
  })

  it('does not silently fall back to WebM when MP4 is unavailable', () => {
    const mimeType = selectScene01Mp4MimeType((type) => type === 'video/webm')

    expect(mimeType).toBeNull()
  })
})
