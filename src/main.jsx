import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/inter'
import './index.css'
import App from './App.jsx'
import { applyThemeToDocument, getStoredTheme } from './context/ThemeContext'
import { startFaviconAnimation, stopFaviconAnimation } from './lib/faviconAnimation'

// Apply theme before first paint to avoid a flash of the wrong theme
const bootTheme = (() => {
  try {
    return getStoredTheme()
  } catch {
    return 'dark'
  }
})()

applyThemeToDocument(bootTheme)

// Animated favicon — pause when the tab is hidden to save CPU/battery
startFaviconAnimation()
document.addEventListener(
  'visibilitychange',
  () => {
    if (document.hidden) stopFaviconAnimation()
    else startFaviconAnimation()
  },
  { passive: true },
)

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)