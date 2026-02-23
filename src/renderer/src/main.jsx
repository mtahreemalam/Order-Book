import './assets/main.css'

import React from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import App from './App'
import { SettingsProvider } from './context/SettingsContext'
import { ToastProvider } from './components/ToastProvider'
import { ensureApiBridge } from './web/bootstrapApi'

ensureApiBridge()

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <SettingsProvider>
      <ToastProvider>
        <HashRouter>
          <App />
        </HashRouter>
      </ToastProvider>
    </SettingsProvider>
  </React.StrictMode>
)
