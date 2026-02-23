import React, { createContext, useContext, useState, useEffect, useCallback } from 'react'

const ToastContext = createContext()

export function ToastProvider({ children }) {
    const [toasts, setToasts] = useState([])
    const [confirmDialog, setConfirmDialog] = useState(null)

    const showToast = useCallback((message, type = 'info') => {
        const id = Date.now().toString()
        setToasts(prev => [...prev, { id, message, type }])
        setTimeout(() => {
            setToasts(prev => prev.filter(t => t.id !== id))
        }, 3000)
    }, [])

    const showConfirm = useCallback((message, onConfirm, options = {}) => {
        let rect = null
        if (options.event && options.event.currentTarget) {
            rect = options.event.currentTarget.getBoundingClientRect()
        }
        setConfirmDialog({
            message,
            onConfirm,
            type: options.type || 'delete',
            subMessage: options.subMessage || null,
            confirmText: options.confirmText || (options.type === 'delete' ? 'Delete' : 'Confirm'),
            confirmColor: options.confirmColor || (options.type === 'delete' ? '#ef4444' : 'var(--primary)'),
            rect
        })
    }, [])

    const handleConfirm = () => {
        if (confirmDialog?.onConfirm) confirmDialog.onConfirm()
        setConfirmDialog(null)
    }

    const handleCancel = () => {
        setConfirmDialog(null)
    }

    return (
        <ToastContext.Provider value={{ showToast, showConfirm }}>
            {children}

            {/* Toasts Container */}
            <div className="toast-container">
                {toasts.map(toast => (
                    <div key={toast.id} className={`toast toast-${toast.type}`}>
                        {toast.type === 'error' && <iconify-icon icon="lucide:alert-circle" style={{ fontSize: '16px' }}></iconify-icon>}
                        {toast.type === 'success' && <iconify-icon icon="lucide:check-circle" style={{ fontSize: '16px' }}></iconify-icon>}
                        {toast.type === 'info' && <iconify-icon icon="lucide:info" style={{ fontSize: '16px' }}></iconify-icon>}
                        <span>{toast.message}</span>
                    </div>
                ))}
            </div>

            {/* Confirm Dialog */}
            {confirmDialog && (
                confirmDialog.type === 'delete' || confirmDialog.type === 'popover' ? (
                    <>
                        {/* Invisible backdrop to close on click outside */}
                        <div style={{ position: 'fixed', inset: 0, zIndex: 9998 }} onClick={handleCancel}></div>

                        {/* Anchored Popover */}
                        <div className="confirm-popover" style={{
                            position: 'fixed',
                            zIndex: 9999,
                            top: confirmDialog.rect ? confirmDialog.rect.bottom + 8 : '50%',
                            right: confirmDialog.rect ? (window.innerWidth - confirmDialog.rect.right) : 'auto',
                            left: confirmDialog.rect ? 'auto' : '50%',
                            transform: confirmDialog.rect ? 'none' : 'translate(-50%, -50%)',
                            background: 'var(--card)',
                            border: '1px solid var(--border)',
                            boxShadow: '0 10px 15px -3px rgba(0,0,0,0.2)',
                            borderRadius: 'var(--radius-md)',
                            padding: '16px',
                            minWidth: '220px',
                            maxWidth: '280px',
                            animation: 'popIn 0.2s cubic-bezier(0.16, 1, 0.3, 1) forwards'
                        }}>
                            <div style={{ fontSize: '14px', color: 'var(--text-primary)', fontWeight: 600, marginBottom: confirmDialog.subMessage ? '6px' : '16px', textAlign: 'center' }}>
                                {confirmDialog.message}
                            </div>
                            {confirmDialog.subMessage && (
                                <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '16px', textAlign: 'center', whiteSpace: 'normal', lineHeight: 1.4 }}>
                                    {confirmDialog.subMessage}
                                </div>
                            )}
                            <div style={{ display: 'flex', gap: '8px', justifyContent: 'center' }}>
                                <button className="btn btn-outline" style={{ padding: '6px 16px', fontSize: '12px' }} onClick={handleCancel}>Cancel</button>
                                <button className="btn" style={{ padding: '6px 16px', fontSize: '12px', background: confirmDialog.confirmColor, color: 'white', border: 'none' }} onClick={handleConfirm}>{confirmDialog.confirmText}</button>
                            </div>
                        </div>
                    </>
                ) : (
                    <div className="modal-overlay animated-overlay" onClick={handleCancel}>
                        <div className="modal-content confirm-modal" onClick={e => e.stopPropagation()}>
                            <div className="confirm-icon" style={{ background: 'var(--primary)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <iconify-icon icon="lucide:log-out" style={{ fontSize: '24px' }}></iconify-icon>
                            </div>
                            <h3 style={{ margin: '0 0 8px 0', fontSize: '16px', fontWeight: 600, color: 'var(--text-primary)' }}>Sign Out</h3>
                            <p style={{ margin: '0 0 20px 0', fontSize: '13px', color: 'var(--text-secondary)' }}>{confirmDialog.message}</p>
                            <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
                                <button className="btn btn-outline" onClick={handleCancel}>Cancel</button>
                                <button className="btn btn-primary" onClick={handleConfirm}>Logout</button>
                            </div>
                        </div>
                    </div>
                )
            )}
        </ToastContext.Provider>
    )
}

export function useToast() {
    return useContext(ToastContext)
}
