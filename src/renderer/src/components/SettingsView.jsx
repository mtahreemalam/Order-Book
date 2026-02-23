import React, { useState, useEffect } from 'react'
import { useSettings } from '../context/SettingsContext'
import { useToast } from './ToastProvider'

export default function SettingsView() {
    const { settings, updateSettings } = useSettings()
    const { showToast } = useToast()

    // Local state for the form so we don't save immediately on every keystroke
    const [formData, setFormData] = useState({ ...settings })
    const [isSaving, setIsSaving] = useState(false)
    const [pinForm, setPinForm] = useState({ currentPin: '', newPin: '', confirmPin: '' })

    useEffect(() => {
        setFormData({ ...settings })
    }, [settings])

    const handleSave = async (e) => {
        e.preventDefault()
        setIsSaving(true)
        await updateSettings(formData)
        setTimeout(() => {
            setIsSaving(false)
            showToast('Settings saved successfully', 'success')
        }, 300)
    }

    const handlePinSave = async () => {
        if (!pinForm.newPin || pinForm.newPin.length < 4) {
            showToast('PIN must be at least 4 digits', 'error')
            return
        }
        if (pinForm.newPin !== pinForm.confirmPin) {
            showToast('New PIN and confirm PIN do not match', 'error')
            return
        }

        const res = await window.api.setUserPin(pinForm.currentPin, pinForm.newPin)
        if (res.success) {
            setPinForm({ currentPin: '', newPin: '', confirmPin: '' })
            showToast('PIN updated successfully', 'success')
        } else {
            showToast(res.error || 'Failed to update PIN', 'error')
        }
    }

    return (
        <div className="page-content">
            <div className="page-header">
                <div>
                    <h1 className="page-title">Settings & Profile</h1>
                    <p className="page-subtitle">Configure application behavior, appearance, and your company profile.</p>
                </div>
                <div style={{ display: 'flex', gap: '12px' }}>
                    <button
                        className="btn btn-primary"
                        onClick={handleSave}
                        disabled={isSaving}
                        style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
                    >
                        <iconify-icon icon="lucide:save" style={{ fontSize: '18px' }}></iconify-icon>
                        {isSaving ? 'Saving...' : 'Save Settings'}
                    </button>
                </div>
            </div>

            <div style={{ display: 'flex', gap: '32px', alignItems: 'flex-start', flexWrap: 'wrap' }}>

                {/* Application Preferences */}
                <div className="table-card" style={{ flex: '1 1 400px', padding: '24px' }}>
                    <h2 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '24px', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <iconify-icon icon="lucide:monitor" style={{ color: 'var(--primary)' }}></iconify-icon>
                        Application Preferences
                    </h2>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                        <div>
                            <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, color: 'var(--text-primary)', marginBottom: '8px' }}>Theme Mode</label>
                            <p style={{ fontSize: '12px', color: 'var(--text-secondary)', margin: '0 0 12px 0' }}>Select the visual appearance of the application.</p>
                            <div style={{ display: 'flex', gap: '16px' }}>
                                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                                    <input
                                        type="radio"
                                        name="theme"
                                        value="light"
                                        checked={formData.theme === 'light'}
                                        onChange={(e) => setFormData({ ...formData, theme: e.target.value })}
                                    />
                                    <span>Light</span>
                                </label>
                                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                                    <input
                                        type="radio"
                                        name="theme"
                                        value="dark"
                                        checked={formData.theme === 'dark'}
                                        onChange={(e) => setFormData({ ...formData, theme: e.target.value })}
                                    />
                                    <span>Dark</span>
                                </label>
                            </div>
                        </div>

                        <div style={{ borderTop: '1px solid var(--border)', paddingTop: '20px' }}>
                            <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, color: 'var(--text-primary)', marginBottom: '8px' }}>Invoice Design</label>
                            <p style={{ fontSize: '12px', color: 'var(--text-secondary)', margin: '0 0 12px 0' }}>Choose the layout style for generated invoices.</p>
                            <select
                                className="form-input"
                                value={formData.invoice_design}
                                onChange={(e) => setFormData({ ...formData, invoice_design: e.target.value })}
                                style={{ maxWidth: '300px' }}
                            >
                                <option value="Standard">Standard (Balance detail, Clean)</option>
                                <option value="Compact">Compact (Less whitespace)</option>
                                <option value="Detailed">Detailed (Grid lines, extra labels)</option>
                            </select>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginTop: '14px', maxWidth: '420px' }}>
                                <div>
                                    <label style={{ display: 'block', fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '4px' }}>Currency</label>
                                    <input
                                        type="text"
                                        className="form-input"
                                        value={formData.currency || ''}
                                        onChange={(e) => setFormData({ ...formData, currency: e.target.value })}
                                        placeholder="PKR"
                                    />
                                </div>
                                <div>
                                    <label style={{ display: 'block', fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '4px' }}>Tax %</label>
                                    <input
                                        type="number"
                                        className="form-input"
                                        value={formData.tax_percent || '0'}
                                        onChange={(e) => setFormData({ ...formData, tax_percent: e.target.value })}
                                        placeholder="0"
                                    />
                                </div>
                            </div>

                            <div style={{ marginTop: '12px', maxWidth: '420px' }}>
                                <label style={{ display: 'block', fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '4px' }}>Payment Terms</label>
                                <input
                                    type="text"
                                    className="form-input"
                                    value={formData.payment_terms || ''}
                                    onChange={(e) => setFormData({ ...formData, payment_terms: e.target.value })}
                                    placeholder="Due on receipt"
                                />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Company Profile */}
                <div className="table-card" style={{ flex: '1 1 400px', padding: '24px' }}>
                    <h2 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '24px', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <iconify-icon icon="lucide:building" style={{ color: 'var(--primary)' }}></iconify-icon>
                        Company Profile
                    </h2>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                        <div>
                            <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, color: 'var(--text-primary)', marginBottom: '8px' }}>ERP / Company Name</label>
                            <p style={{ fontSize: '12px', color: 'var(--text-secondary)', margin: '0 0 12px 0' }}>This name appears in the top left sidebar and on printed invoices.</p>
                            <input
                                type="text"
                                className="form-input"
                                value={formData.company_name}
                                onChange={(e) => setFormData({ ...formData, company_name: e.target.value })}
                                placeholder="e.g. Acme Corp"
                            />

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginTop: '12px' }}>
                                <div>
                                    <label style={{ display: 'block', fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '4px' }}>Company Phone</label>
                                    <input
                                        type="text"
                                        className="form-input"
                                        value={formData.company_phone || ''}
                                        onChange={(e) => setFormData({ ...formData, company_phone: e.target.value })}
                                        placeholder="+92..."
                                    />
                                </div>
                                <div>
                                    <label style={{ display: 'block', fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '4px' }}>GST / NTN</label>
                                    <input
                                        type="text"
                                        className="form-input"
                                        value={formData.company_gst || ''}
                                        onChange={(e) => setFormData({ ...formData, company_gst: e.target.value })}
                                        placeholder="GST-12345"
                                    />
                                </div>
                            </div>

                            <div style={{ marginTop: '12px' }}>
                                <label style={{ display: 'block', fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '4px' }}>Company Address</label>
                                <input
                                    type="text"
                                    className="form-input"
                                    value={formData.company_address || ''}
                                    onChange={(e) => setFormData({ ...formData, company_address: e.target.value })}
                                    placeholder="Street, City"
                                />
                            </div>
                        </div>

                        <div style={{ borderTop: '1px solid var(--border)', paddingTop: '20px' }}>
                            <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, color: 'var(--text-primary)', marginBottom: '12px' }}>Company Logo (Horizontal)</label>
                            <p style={{ fontSize: '12px', color: 'var(--text-secondary)', margin: '0 0 12px 0' }}>Used only in invoice templates. It will not change the app sidebar logo.</p>

                            {!formData.company_logo ? (
                                <label className="btn btn-outline" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', cursor: 'pointer', margin: 0 }}>
                                    <iconify-icon icon="lucide:upload"></iconify-icon>
                                    Upload Logo
                                    <input
                                        type="file"
                                        accept="image/png, image/jpeg, image/webp, image/svg+xml"
                                        style={{ display: 'none' }}
                                        onChange={(e) => {
                                            const file = e.target.files[0];
                                            if (file) {
                                                const reader = new FileReader();
                                                reader.onloadend = () => {
                                                    setFormData({ ...formData, company_logo: reader.result });
                                                };
                                                reader.readAsDataURL(file);
                                            }
                                        }}
                                    />
                                </label>
                            ) : (
                                <div style={{ position: 'relative', display: 'inline-block', padding: '16px', background: 'var(--muted)', borderRadius: 'var(--radius-md)' }}>
                                    <img src={formData.company_logo} alt="Preview" style={{ height: '48px', objectFit: 'contain', display: 'block' }} onError={(e) => { e.target.style.display = 'none'; showToast('Failed to load image preview', 'error') }} />
                                    <button
                                        onClick={() => setFormData({ ...formData, company_logo: '' })}
                                        style={{ position: 'absolute', top: '-8px', right: '-8px', background: 'var(--destructive)', color: 'white', width: '24px', height: '24px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', border: 'none', cursor: 'pointer', boxShadow: '0 2px 4px rgba(0,0,0,0.2)' }}
                                        title="Remove Logo"
                                        type="button"
                                    >
                                        <iconify-icon icon="lucide:x" style={{ fontSize: '14px' }}></iconify-icon>
                                    </button>
                                </div>
                            )}
                        </div>

                        <div style={{ borderTop: '1px solid var(--border)', paddingTop: '20px' }}>
                            <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, color: 'var(--text-primary)', marginBottom: '12px' }}>Company Icon (Square)</label>
                            <p style={{ fontSize: '12px', color: 'var(--text-secondary)', margin: '0 0 12px 0' }}>Used only in invoice templates. It will not change the app sidebar logo.</p>

                            {!formData.company_icon ? (
                                <label className="btn btn-outline" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', cursor: 'pointer', margin: 0 }}>
                                    <iconify-icon icon="lucide:upload"></iconify-icon>
                                    Upload Icon
                                    <input
                                        type="file"
                                        accept="image/png, image/jpeg, image/webp, image/svg+xml"
                                        style={{ display: 'none' }}
                                        onChange={(e) => {
                                            const file = e.target.files[0];
                                            if (file) {
                                                const reader = new FileReader();
                                                reader.onloadend = () => {
                                                    setFormData({ ...formData, company_icon: reader.result });
                                                };
                                                reader.readAsDataURL(file);
                                            }
                                        }}
                                    />
                                </label>
                            ) : (
                                <div style={{ position: 'relative', display: 'inline-block', padding: '12px', background: 'var(--muted)', borderRadius: 'var(--radius-md)' }}>
                                    <img src={formData.company_icon} alt="Preview" style={{ height: '48px', width: '48px', objectFit: 'contain', display: 'block' }} onError={(e) => { e.target.style.display = 'none'; showToast('Failed to load image preview', 'error') }} />
                                    <button
                                        onClick={() => setFormData({ ...formData, company_icon: '' })}
                                        style={{ position: 'absolute', top: '-8px', right: '-8px', background: 'var(--destructive)', color: 'white', width: '24px', height: '24px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', border: 'none', cursor: 'pointer', boxShadow: '0 2px 4px rgba(0,0,0,0.2)' }}
                                        title="Remove Icon"
                                        type="button"
                                    >
                                        <iconify-icon icon="lucide:x" style={{ fontSize: '14px' }}></iconify-icon>
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                <div className="table-card" style={{ flex: '1 1 400px', padding: '24px' }}>
                    <h2 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '24px', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <iconify-icon icon="lucide:shield"></iconify-icon>
                        Security PIN
                    </h2>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxWidth: '360px' }}>
                        <p style={{ fontSize: '12px', color: 'var(--text-secondary)', margin: 0 }}>Create or change user PIN. Admin PIN is controlled securely outside the app.</p>
                        <input
                            type="password"
                            className="form-input"
                            placeholder="Current PIN (leave empty if first time)"
                            value={pinForm.currentPin}
                            onChange={(e) => setPinForm({ ...pinForm, currentPin: e.target.value })}
                        />
                        <input
                            type="password"
                            className="form-input"
                            placeholder="New PIN"
                            value={pinForm.newPin}
                            onChange={(e) => setPinForm({ ...pinForm, newPin: e.target.value })}
                        />
                        <input
                            type="password"
                            className="form-input"
                            placeholder="Confirm New PIN"
                            value={pinForm.confirmPin}
                            onChange={(e) => setPinForm({ ...pinForm, confirmPin: e.target.value })}
                        />
                        <button className="btn btn-primary" type="button" onClick={handlePinSave}>Update PIN</button>
                    </div>
                </div>

            </div>

            <style>{`
                .form-input {
                    width: 100%;
                    padding: 8px 12px;
                    background: var(--input);
                    border: 1px solid var(--border);
                    border-radius: var(--radius-md);
                    font-size: 14px;
                    color: var(--text-primary);
                    transition: border-color 0.2s, box-shadow 0.2s;
                }
                .form-input:focus {
                    outline: none;
                    border-color: var(--primary);
                    box-shadow: 0 0 0 3px rgba(14, 165, 164, 0.1);
                }
            `}</style>
        </div>
    )
}
