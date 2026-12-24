import { EnvironmentLab } from './app.jsx'
import { buildPanel } from './ui/panel.jsx'
import './style.css'

function element(id) {
  const result = document.getElementById(id)
  if (!result) throw new Error(`Missing viewer element: ${id}`)
  return result
}

async function startViewer() {
  const status = element('status')
  const setStatus = (message, isError = false) => {
    status.textContent = message
    status.classList.toggle('error', isError)
  }
  let panel = null
  const app = new EnvironmentLab({
    viewport: element('viewport'),
    onStatus: setStatus,
    onWorld: (world) => { if (panel) panel.onWorld(world) },
    onFrame: (snapshot) => { if (panel) panel.onFrame(snapshot) },
  })
  window.__environmentLab = app
  try {
    if (!await app.start()) return
    panel = buildPanel(app, element('controls'), element('hud'))
    const first = panel.firstDataset()
    if (!first) {
      setStatus('لا توجد بيئات منشورة. شغّلي build_environment.py لإنتاج البيانات.', true)
      return
    }
    await app.loadDataset(first)
  } catch (error) {
    console.error('Environment Lab failed to start:', error)
    setStatus(`تعذر بدء المعمل: ${error.message}`, true)
  }
  if (import.meta.hot) {
    import.meta.hot.dispose(() => app.dispose())
  }
}

void startViewer()
