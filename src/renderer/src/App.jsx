import { Routes, Route, useLocation, useNavigate } from 'react-router-dom'
import Sidebar from './components/Sidebar'
import TopHeader from './components/TopHeader'
import OrderBookGrid from './components/OrderBookGrid'
import Customers from './components/Customers'
import Products from './components/Products'
import History from './components/History'
import Dashboard from './components/Dashboard'
import SettingsView from './components/SettingsView'
import LockScreen from './components/LockScreen'

import React, { useEffect, useState } from 'react'

function formatSheetLabel(iso) {
  if (!iso) return 'Unknown Date'
  const d = new Date(iso)
  const weekday = d.toLocaleDateString('en-PK', { weekday: 'short' })
  const dayNum = d.getDate()
  const suffix = ['th', 'st', 'nd', 'rd'][((dayNum % 100) - 10 < 4 && (dayNum % 100) - 10 >= 0) || dayNum % 10 > 3 ? 0 : dayNum % 10] || 'th'
  const month = d.toLocaleDateString('en-PK', { month: 'long' })
  const year = String(d.getFullYear())
  return `${weekday} ${dayNum}${suffix} · ${month} · ${year}`
}

function App() {
  const [searchQuery, setSearchQuery] = useState('')
  const [appVersion, setAppVersion] = useState('1.0.0')
  const [authReady, setAuthReady] = useState(false)
  const [hasUserPin, setHasUserPin] = useState(false)
  const [isUnlocked, setIsUnlocked] = useState(() => sessionStorage.getItem('orderbook_unlocked') === '1')
  const location = useLocation()
  const navigate = useNavigate()

  // activeSheet: null means "All Orders", otherwise a sheetId
  const [activeSheet, setActiveSheet] = useState(null)
  const [isMainTabOpen, setIsMainTabOpen] = useState(true)
  // openSheets: array of { id, date, ... }
  const [openSheets, setOpenSheets] = useState([])

  const openSheet = (sheet) => {
    const labeledSheet = { ...sheet, tabLabel: formatSheetLabel(sheet.archived_date) }
    if (!openSheets.find(s => s.id === sheet.id)) {
      setOpenSheets(prev => [...prev, labeledSheet])
    }
    setActiveSheet(sheet.id)
    navigate('/')
  }

  const closeSheet = (sheetId, isMain = false) => {
    if (isMain) {
      setIsMainTabOpen(false)
      if (activeSheet === null) {
        setActiveSheet(openSheets.length > 0 ? openSheets[0].id : null)
      }
      return
    }

    const remaining = openSheets.filter(s => s.id !== sheetId)
    setOpenSheets(remaining)
    if (activeSheet === sheetId) {
      if (remaining.length > 0) setActiveSheet(remaining[0].id)
      else if (isMainTabOpen) setActiveSheet(null)
      else setActiveSheet(null)
    }
  }

  const isLocked = location.pathname === '/lock'

  const lockApp = () => {
    sessionStorage.removeItem('orderbook_unlocked')
    setIsUnlocked(false)
    navigate('/lock', { replace: true })
  }

  const unlockApp = () => {
    sessionStorage.setItem('orderbook_unlocked', '1')
    setIsUnlocked(true)
    navigate('/dashboard', { replace: true })
  }

  const completePinSetup = () => {
    setHasUserPin(true)
    setIsUnlocked(false)
  }

  useEffect(() => {
    const boot = async () => {
      try {
        const [meta, auth] = await Promise.all([window.api.getAppMeta(), window.api.getAuthStatus()])
        if (meta?.version) setAppVersion(meta.version)
        if (auth?.success) setHasUserPin(Boolean(auth.hasUserPin))
      } catch {
        // keep fallback
      } finally {
        setAuthReady(true)
      }
    }
    boot()
  }, [])

  useEffect(() => {
    if (!authReady) return
    if ((!hasUserPin || !isUnlocked) && location.pathname !== '/lock') {
      navigate('/lock', { replace: true })
    }
  }, [authReady, hasUserPin, isUnlocked, location.pathname, navigate])

  if (!authReady) {
    return <div style={{ width: '100%', height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)' }}>Loading...</div>
  }

  if (!hasUserPin || !isUnlocked || isLocked) {
    return (
      <Routes>
        <Route path="/lock" element={<LockScreen onUnlock={unlockApp} onPinSetupComplete={completePinSetup} requirePinSetup={!hasUserPin} />} />
        <Route path="*" element={<LockScreen onUnlock={unlockApp} onPinSetupComplete={completePinSetup} requirePinSetup={!hasUserPin} />} />
      </Routes>
    )
  }

  return (
    <div className="app-container">
      <Sidebar onLogout={lockApp} />
      <main className="main-content">
        <TopHeader searchQuery={searchQuery} setSearchQuery={setSearchQuery} />
        <Routes>
          <Route path="/" element={<OrderBookGrid search={searchQuery} openSheets={openSheets} activeSheet={activeSheet} setActiveSheet={setActiveSheet} closeSheet={closeSheet} isMainTabOpen={isMainTabOpen} setIsMainTabOpen={setIsMainTabOpen} />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/customers" element={<Customers />} />
          <Route path="/products" element={<Products />} />
          <Route path="/history" element={<History onOpenSheet={openSheet} />} />
          <Route path="/settings" element={<SettingsView />} />
        </Routes>
        <footer className="app-footer">Gloax Solutions · Order Book · v{appVersion} · All rights reserved</footer>
      </main>
    </div>
  )
}

export default App
