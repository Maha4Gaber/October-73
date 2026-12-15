import { useCallback, useEffect, useRef, useState } from 'react'

type RecordingState = 'idle' | 'requesting' | 'recording' | 'saving'

const MP4_MIME_TYPES = [
  'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
  'video/mp4;codecs=avc1.42E01E',
  'video/mp4',
] as const

export function selectScene01Mp4MimeType(isTypeSupported: (mimeType: string) => boolean) {
  return MP4_MIME_TYPES.find(isTypeSupported) ?? null
}

function getRecordingErrorMessage(error: unknown) {
  if (error instanceof DOMException && error.name === 'NotAllowedError') {
    return 'تم إلغاء مشاركة الشاشة أو رفض الإذن؛ لم يبدأ التسجيل.'
  }
  if (error instanceof Error) return `تعذر بدء التسجيل: ${error.message}`
  return `تعذر بدء التسجيل: ${String(error)}`
}

function downloadRecording(blob: Blob) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `october-73-sc01-${new Date().toISOString().replace(/[:.]/g, '-')}.mp4`
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function Scene01ScreenRecorder() {
  const [recordingState, setRecordingState] = useState<RecordingState>('idle')
  const [recordingError, setRecordingError] = useState<string | null>(null)
  const [recordingStatus, setRecordingStatus] = useState<string | null>(null)
  const recorderRef = useRef<MediaRecorder | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const recorderFailedRef = useRef(false)

  const releaseCapture = useCallback(() => {
    const stream = streamRef.current
    streamRef.current = null
    recorderRef.current = null
    stream?.getTracks().forEach((track) => track.stop())
  }, [])

  const stopRecording = useCallback(() => {
    const recorder = recorderRef.current
    if (!recorder || recorder.state === 'inactive') return
    setRecordingState('saving')
    try {
      recorder.stop()
    } catch (error) {
      setRecordingError(
        error instanceof Error ? `تعذر إيقاف التسجيل: ${error.message}` : `تعذر إيقاف التسجيل: ${String(error)}`,
      )
      releaseCapture()
      setRecordingState('idle')
    }
  }, [releaseCapture])

  const startRecording = useCallback(async () => {
    setRecordingError(null)
    setRecordingStatus(null)

    if (!navigator.mediaDevices?.getDisplayMedia) {
      setRecordingError('تسجيل الشاشة غير متاح في هذا المتصفح.')
      return
    }
    if (typeof MediaRecorder === 'undefined') {
      setRecordingError('تسجيل MP4 غير متاح في هذا المتصفح.')
      return
    }
    const mimeType = selectScene01Mp4MimeType((type) => MediaRecorder.isTypeSupported(type))
    if (!mimeType) {
      setRecordingError('هذا المتصفح لا يدعم MP4؛ لم يتم إنشاء ملف بصيغة أخرى.')
      return
    }

    setRecordingState('requesting')
    let stream: MediaStream | null = null
    try {
      stream = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: { ideal: 30, max: 60 } },
        audio: true,
      })
      if (stream.getVideoTracks().length === 0) {
        throw new Error('لم يتم اختيار نافذة أو شاشة فيديو.')
      }

      streamRef.current = stream
      chunksRef.current = []
      recorderFailedRef.current = false
      const recorder = new MediaRecorder(stream, { mimeType })
      recorderRef.current = recorder
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data)
      }
      recorder.onerror = () => {
        recorderFailedRef.current = true
        setRecordingError('حدث خطأ أثناء التسجيل؛ لم يتم حفظ الملف.')
        if (recorder.state !== 'inactive') recorder.stop()
      }
      recorder.onstop = () => {
        if (recorderFailedRef.current) {
          releaseCapture()
          setRecordingState('idle')
          return
        }

        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || mimeType })
        if (blob.size === 0) {
          setRecordingError('لم ينتج التسجيل ملفًا صالحًا، لذلك لم يتم تنزيله.')
        } else {
          downloadRecording(blob)
          setRecordingStatus('تم حفظ تسجيل MP4 في مجلد التنزيلات.')
        }
        releaseCapture()
        setRecordingState('idle')
      }
      stream.getVideoTracks()[0]?.addEventListener('ended', stopRecording, { once: true })
      recorder.start(1000)
      setRecordingState('recording')
    } catch (error) {
      stream?.getTracks().forEach((track) => track.stop())
      releaseCapture()
      setRecordingState('idle')
      setRecordingError(getRecordingErrorMessage(error))
    }
  }, [releaseCapture, stopRecording])

  useEffect(() => () => {
    const recorder = recorderRef.current
    if (recorder && recorder.state !== 'inactive') {
      recorder.ondataavailable = null
      recorder.onerror = null
      recorder.onstop = null
      recorder.stop()
    }
    releaseCapture()
  }, [releaseCapture])

  const busy = recordingState === 'requesting' || recordingState === 'saving'

  return (
    <aside
      dir="rtl"
      lang="ar"
      aria-label="تسجيل فيديو اللعبة"
      style={{
        position: 'absolute',
        zIndex: 4,
        top: 16,
        left: 160,
        display: 'grid',
        gap: 6,
        width: 'min(260px, calc(100% - 176px))',
        color: '#f8fafc',
        font: '12px/1.45 system-ui, sans-serif',
      }}
    >
      <button
        type="button"
        disabled={busy}
        onClick={recordingState === 'recording' ? stopRecording : startRecording}
        style={{
          justifySelf: 'start',
          padding: '9px 12px',
          border: '1px solid #64748b',
          borderRadius: 6,
          background: recordingState === 'recording' ? '#7f1d1d' : 'rgba(15, 23, 42, 0.94)',
          color: '#f8fafc',
          cursor: busy ? 'wait' : 'pointer',
          font: '14px system-ui, sans-serif',
        }}
      >
        {recordingState === 'requesting'
          ? 'اختاري نافذة اللعبة…'
          : recordingState === 'recording'
            ? 'إيقاف التسجيل وحفظ MP4'
            : recordingState === 'saving'
              ? 'جارٍ حفظ MP4…'
              : 'تسجيل اللعبة بصيغة MP4'}
      </button>
      <span id="scene01-recording-note">
        اختاري تبويب اللعبة، وفعّلي مشاركة الصوت إن ظهرت. سيبدأ تنزيل MP4 بعد الإيقاف.
      </span>
      {recordingStatus && <span role="status" aria-live="polite">{recordingStatus}</span>}
      {recordingError && <span role="alert">{recordingError}</span>}
    </aside>
  )
}
