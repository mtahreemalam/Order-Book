import React, { useMemo, useState, useEffect } from 'react'
import { useToast } from './ToastProvider'

export default function Customers() {
    const [customers, setCustomers] = useState([])
    const [isLoading, setIsLoading] = useState(true)
    const [newCustomer, setNewCustomer] = useState({ name: '', phone: '', address: '', email: '' })
    const [searchTerm, setSearchTerm] = useState('')
    const { showToast, showConfirm } = useToast()

    const filteredCustomers = useMemo(() => {
        const q = searchTerm.trim().toLowerCase()
        if (!q) return customers
        return customers.filter(c =>
            (c.name || '').toLowerCase().includes(q) ||
            (c.phone || '').toLowerCase().includes(q) ||
            (c.email || '').toLowerCase().includes(q) ||
            (c.address || '').toLowerCase().includes(q)
        )
    }, [customers, searchTerm])

    const loadCustomers = async () => {
        setIsLoading(true)
        const res = await window.api.getCustomers()
        if (res.success) {
            setCustomers(res.customers || [])
        }
        setIsLoading(false)
    }

    useEffect(() => {
        loadCustomers()
    }, [])

    const handleSave = async (e) => {
        e.preventDefault()
        if (!newCustomer.name) {
            showToast('Name is required', 'error')
            return
        }
        const res = await window.api.saveCustomer(newCustomer)
        if (res.success) {
            setNewCustomer({ name: '', phone: '', address: '', email: '' })
            showToast('Customer saved successfully!', 'success')
            loadCustomers()
        } else {
            showToast('Error saving customer: ' + res.error, 'error')
        }
    }

    const handleDelete = async (id) => {
        const res = await window.api.deleteCustomer(id)
        if (res.success) {
            showToast('Customer deleted successfully', 'success')
            loadCustomers()
        } else {
            showToast(res.error, 'error')
        }
    }

    const promptDelete = (id, e) => {
        showConfirm('Are you sure?', () => {
            handleDelete(id)
        }, { type: 'delete', event: e })
    }

    return (
        <div className="page-content">
            <div className="page-header">
                <div>
                    <h1 className="page-title">Manage Customers</h1>
                    <p className="page-subtitle">Add, edit, and remove clients from your local database.</p>
                </div>
            </div>

            <div style={{ display: 'flex', gap: '24px', alignItems: 'flex-start' }}>
                {/* Add Form */}
                <div className="table-card" style={{ flex: '0 0 350px', padding: '20px' }}>
                    <h2 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '16px', color: 'var(--text-primary)' }}>Add New Customer</h2>
                    <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        <div>
                            <label style={{ display: 'block', fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '4px' }}>Name *</label>
                            <input
                                type="text"
                                value={newCustomer.name}
                                onChange={e => setNewCustomer({ ...newCustomer, name: e.target.value })}
                                className="form-input"
                                placeholder="E.g. Acme Corp"
                            />
                        </div>
                        <div>
                            <label style={{ display: 'block', fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '4px' }}>Phone</label>
                            <input
                                type="text"
                                value={newCustomer.phone}
                                onChange={e => setNewCustomer({ ...newCustomer, phone: e.target.value })}
                                className="form-input"
                                placeholder="+1 555-0199 (optional)"
                            />
                        </div>
                        <div>
                            <label style={{ display: 'block', fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '4px' }}>Email</label>
                            <input
                                type="email"
                                value={newCustomer.email}
                                onChange={e => setNewCustomer({ ...newCustomer, email: e.target.value })}
                                className="form-input"
                                placeholder="contact@example.com (optional)"
                            />
                        </div>
                        <div>
                            <label style={{ display: 'block', fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '4px' }}>Address</label>
                            <input
                                type="text"
                                value={newCustomer.address}
                                onChange={e => setNewCustomer({ ...newCustomer, address: e.target.value })}
                                className="form-input"
                                placeholder="123 Industrial Pkwy (optional)"
                            />
                        </div>
                        <button type="submit" className="btn btn-primary" style={{ marginTop: '8px' }}>Save Customer</button>
                    </form>
                </div>

                {/* List View */}
                <div className="table-card" style={{ flex: 1 }}>
                    <div style={{ padding: '12px 14px', borderBottom: '1px solid var(--border)' }}>
                        <input
                            className="form-input"
                            value={searchTerm}
                            onChange={e => setSearchTerm(e.target.value)}
                            placeholder="Search customers..."
                        />
                    </div>
                    <div className="table-container" style={{ maxHeight: '70vh', overflowY: 'auto' }}>
                        <table className="sheet-table" style={{ width: '100%' }}>
                            <thead>
                                <tr>
                                    <th className="text-left">Name</th>
                                    <th className="text-left">Phone</th>
                                    <th className="text-left">Email</th>
                                    <th className="text-left">Address</th>
                                    <th className="text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {isLoading ? (
                                    <tr><td colSpan="5" className="text-center" style={{ padding: '24px', color: 'var(--text-secondary)' }}>Loading...</td></tr>
                                ) : filteredCustomers.length === 0 ? (
                                    <tr><td colSpan="5" className="text-center" style={{ padding: '24px', color: 'var(--text-secondary)' }}>No customers found.</td></tr>
                                ) : (
                                    filteredCustomers.map(c => (
                                        <tr key={c.id}>
                                            <td className="text-left" style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{c.name}</td>
                                            <td className="text-left">{c.phone || '-'}</td>
                                            <td className="text-left" style={{ color: 'var(--text-secondary)' }}>{c.email || '-'}</td>
                                            <td className="text-left" style={{ color: 'var(--text-secondary)' }}>{c.address || '-'}</td>
                                            <td className="text-right">
                                                <button className="icon-btn" onClick={(e) => { e.stopPropagation(); promptDelete(c.id, e); }} title="Delete Customer">
                                                    <iconify-icon icon="lucide:trash-2" style={{ fontSize: "14px", color: 'var(--destructive-foreground)' }}></iconify-icon>
                                                </button>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            <style>{`
                .form-input {
                    width: 100%;
                    padding: 8px 12px;
                    background: var(--background);
                    border: 1px solid var(--border);
                    border-radius: 6px;
                    color: var(--text-primary);
                    font-size: 14px;
                    outline: none;
                }
                .form-input:focus {
                    border-color: var(--primary);
                }
            `}</style>
        </div>
    )
}
