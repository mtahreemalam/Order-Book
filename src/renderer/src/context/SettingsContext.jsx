import React, { createContext, useContext, useState, useEffect } from 'react'

const SettingsContext = createContext()

export function SettingsProvider({ children }) {
    const [settings, setSettings] = useState({
        theme: 'light',
        company_name: 'My ERP System',
        company_logo: '',
        invoice_design: 'Standard',
        company_address: '',
        company_phone: '',
        company_gst: '',
        currency: 'PKR',
        tax_percent: '0',
        payment_terms: 'Due on receipt'
    })
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        const loadSettings = async () => {
            try {
                const res = await window.api.getSettings()
                if (res.success && res.settings) {
                    setSettings(prev => ({ ...prev, ...res.settings }))
                }
            } catch (error) {
                console.error('Failed to load settings', error)
            } finally {
                setLoading(false)
            }
        }
        loadSettings()
    }, [])

    useEffect(() => {
        // Apply theme to document root
        document.documentElement.setAttribute('data-theme', settings.theme)
    }, [settings.theme])

    const updateSettings = async (newSettings) => {
        const optimistic = { ...settings, ...newSettings }
        setSettings(optimistic)
        try {
            await window.api.saveSettings(newSettings)
        } catch (error) {
            console.error('Failed to save settings', error)
            // Could revert on failure if needed
        }
    }

    if (loading) return null

    return (
        <SettingsContext.Provider value={{ settings, updateSettings }}>
            {children}
        </SettingsContext.Provider>
    )
}

export function useSettings() {
    return useContext(SettingsContext)
}
