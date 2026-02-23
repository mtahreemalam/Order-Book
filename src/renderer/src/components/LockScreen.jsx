import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useToast } from './ToastProvider'
import appLogo from '../assets/app-logo.png'

export default function LockScreen({ onUnlock, onPinSetupComplete, requirePinSetup = false }) {
    const navigate = useNavigate()
    const { showToast } = useToast()

    const [loading, setLoading] = useState(false)
    const [pin, setPin] = useState('')
    const [newPin, setNewPin] = useState('')
    const [confirmPin, setConfirmPin] = useState('')
    const [supportPin, setSupportPin] = useState('')
    const [showSupport, setShowSupport] = useState(false)

    const handleUnlock = async () => {
        if (loading) return
        if (!pin || pin.length < 4) {
            showToast('Enter valid PIN', 'error')
            return
        }
        setLoading(true)
        const res = await window.api.verifyUserPin(pin)
        if (res.success) {
            if (onUnlock) onUnlock()
            else navigate('/dashboard', { replace: true })
        } else {
            showToast(res.error || 'Invalid PIN', 'error')
        }
        setLoading(false)
    }

    const handleCreatePin = async () => {
        if (loading) return
        if (!newPin || newPin.length < 4) {
            showToast('PIN must be at least 4 digits', 'error')
            return
        }
        if (newPin !== confirmPin) {
            showToast('PIN confirmation does not match', 'error')
            return
        }
        setLoading(true)
        const res = await window.api.setUserPin('', newPin)
        if (res.success) {
            showToast('PIN created. Please sign in.', 'success')
            setNewPin('')
            setConfirmPin('')
            if (onPinSetupComplete) onPinSetupComplete()
        } else {
            showToast(res.error || 'Failed to set PIN', 'error')
        }
        setLoading(false)
    }

    const handleSupportAccess = async () => {
        if (!supportPin || supportPin.length < 4) {
            showToast('Enter valid support PIN', 'error')
            return
        }
        setLoading(true)
        const res = await window.api.verifySupportPin(supportPin)
        if (res.success) {
            if (onUnlock) onUnlock()
            else navigate('/dashboard', { replace: true })
        } else {
            showToast(res.error || 'Invalid support PIN', 'error')
        }
        setLoading(false)
    }

    return (
        <div className="lock-screen-container" style={{
            width: '100%',
            height: '100vh',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'linear-gradient(135deg, var(--background) 0%, var(--muted) 100%)',
            color: 'var(--foreground)'
        }}>
            <div style={{
                background: 'var(--card)',
                padding: '48px',
                borderRadius: '24px',
                boxShadow: '0 25px 50px -12px rgba(0,0,0,0.15)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '32px',
                width: '100%',
                maxWidth: '440px',
                border: '1px solid var(--border)'
            }}>
                {/* Branding Section */}
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px' }}>
                    <img src={appLogo} alt="Order Book" style={{ width: '80px', height: '80px', objectFit: 'contain' }} />
                    <h1 style={{ fontSize: '28px', fontWeight: 800, margin: 0, color: 'var(--text-primary)', letterSpacing: '-0.5px' }}>
                        Order Book
                    </h1>
                </div>

                <div style={{ textAlign: 'center', width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                    {requirePinSetup ? (
                        <>
                            <p style={{ color: 'var(--text-secondary)', margin: '0 0 24px 0', fontSize: '15px' }}>Set your PIN to secure this app before first login.</p>
                            <input
                                type="password"
                                placeholder="New PIN"
                                value={newPin}
                                onChange={(e) => setNewPin(e.target.value)}
                                className="form-input"
                                style={{ width: '100%', maxWidth: '280px', marginBottom: '12px', textAlign: 'center' }}
                                disabled={loading}
                            />
                            <input
                                type="password"
                                placeholder="Confirm PIN"
                                value={confirmPin}
                                onChange={(e) => setConfirmPin(e.target.value)}
                                className="form-input"
                                style={{ width: '100%', maxWidth: '280px', marginBottom: '24px', textAlign: 'center' }}
                                disabled={loading}
                            />
                            <button onClick={handleCreatePin} disabled={loading} className="btn btn-primary" style={{ width: '100%', maxWidth: '280px', height: '54px', fontSize: '16px', fontWeight: 600, borderRadius: '12px', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                                {loading ? <iconify-icon icon="lucide:loader-2" style={{ fontSize: '24px', animation: 'spin 1s linear infinite' }}></iconify-icon> : "Create PIN"}
                            </button>
                        </>
                    ) : (
                        <>
                            <p style={{ color: 'var(--text-secondary)', margin: '0 0 24px 0', fontSize: '15px' }}>Terminal Locked. Please enter PIN.</p>

                            <input
                                type="password"
                                placeholder="••••"
                                value={pin}
                                onChange={(e) => setPin(e.target.value)}
                                className="form-input"
                                style={{
                                    width: '100%',
                                    maxWidth: '280px',
                                    textAlign: 'center',
                                    fontSize: '32px',
                                    letterSpacing: '12px',
                                    padding: '16px',
                                    borderRadius: '16px',
                                    background: 'var(--background)',
                                    border: '2px solid var(--border)',
                                    marginBottom: '24px',
                                    transition: 'border-color 0.2s ease',
                                    outline: 'none',
                                }}
                                onFocus={(e) => e.target.style.borderColor = 'var(--primary)'}
                                onBlur={(e) => e.target.style.borderColor = 'var(--border)'}
                                autoFocus
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') handleUnlock()
                                }}
                                disabled={loading}
                            />
                            <button onClick={handleUnlock} disabled={loading} className="btn btn-primary" style={{ width: '100%', maxWidth: '280px', height: '54px', fontSize: '16px', fontWeight: 600, borderRadius: '12px', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                                {loading ? <iconify-icon icon="lucide:loader-2" style={{ fontSize: '24px', animation: 'spin 1s linear infinite' }}></iconify-icon> : "Sign In"}
                            </button>

                            <button type="button" className="btn btn-outline" style={{ width: '100%', maxWidth: '280px', marginTop: 10 }} onClick={() => setShowSupport(s => !s)}>
                                Support Access
                            </button>

                            {showSupport && (
                                <div style={{ marginTop: 10, width: '100%', maxWidth: '280px', display: 'flex', gap: 8 }}>
                                    <input
                                        type="password"
                                        className="form-input"
                                        placeholder="Support PIN"
                                        value={supportPin}
                                        onChange={(e) => setSupportPin(e.target.value)}
                                    />
                                    <button type="button" className="btn btn-outline" onClick={handleSupportAccess}>Go</button>
                                </div>
                            )}
                        </>
                    )}
                </div>
            </div>

            <div style={{ marginTop: '32px', color: 'var(--text-muted)', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <iconify-icon icon="lucide:shield-check"></iconify-icon>
                Secure Offline Instance
            </div>
        </div>
    )
}
