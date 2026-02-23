import React, { useMemo, useState, useEffect } from 'react'
import { useToast } from './ToastProvider'

export default function Products() {
    const [products, setProducts] = useState([])
    const [isLoading, setIsLoading] = useState(true)
    const [newProduct, setNewProduct] = useState({ sku: '', price: '', pcs_per_pack: '', dimensions: '' })
    const [searchTerm, setSearchTerm] = useState('')
    const { showToast, showConfirm } = useToast()

    const filteredProducts = useMemo(() => {
        const q = searchTerm.trim().toLowerCase()
        if (!q) return products
        return products.filter(p =>
            (p.sku || '').toLowerCase().includes(q) ||
            (p.dimensions || '').toLowerCase().includes(q)
        )
    }, [products, searchTerm])

    const loadProducts = async () => {
        setIsLoading(true)
        const res = await window.api.getProducts()
        if (res.success) {
            setProducts(res.products || [])
        }
        setIsLoading(false)
    }

    useEffect(() => {
        loadProducts()
    }, [])

    const handleSave = async (e) => {
        e.preventDefault()
        if (!newProduct.sku || !newProduct.price || !newProduct.pcs_per_pack) {
            showToast('SKU, Price, and Pcs/Pack are required', 'error')
            return
        }
        const res = await window.api.saveProduct(newProduct)
        if (res.success) {
            setNewProduct({ sku: '', price: '', pcs_per_pack: '', dimensions: '' })
            showToast('Product saved successfully!', 'success')
            loadProducts()
        } else {
            showToast('Error saving product: ' + res.error, 'error')
        }
    }

    const handleDelete = async (id) => {
        const res = await window.api.deleteProduct(id)
        if (res.success) {
            showToast('Product deleted successfully', 'success')
            loadProducts()
        } else {
            showToast(res.error, 'error')
        }
    }

    const promptDelete = (id, e) => {
        showConfirm('Are you sure?', () => {
            handleDelete(id)
        }, { type: 'delete', event: e })
    }

    const handleUpdate = async (product, field, value) => {
        const updated = { ...product, [field]: value }
        const res = await window.api.saveProduct(updated)
        if (res.success) {
            setProducts(prev => prev.map(p => p.id === product.id ? updated : p))
        }
    }

    return (
        <div className="page-content">
            <div className="page-header">
                <div>
                    <h1 className="page-title">Manage Products</h1>
                    <p className="page-subtitle">Configure inventory items, pricing, and packaging metadata. <span style={{ color: 'var(--primary)', fontWeight: 600 }}>Tip: Click values to edit inline.</span></p>
                </div>
            </div>

            <div style={{ display: 'flex', gap: '24px', alignItems: 'flex-start' }}>
                {/* Add Form */}
                <div className="table-card" style={{ flex: '0 0 320px', padding: '20px' }}>
                    <h2 style={{ fontSize: '15px', fontWeight: 600, marginBottom: '16px', color: 'var(--text-primary)' }}>Add New Product</h2>
                    <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        <div>
                            <label style={{ display: 'block', fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '4px' }}>SKU Code *</label>
                            <input
                                type="text"
                                value={newProduct.sku}
                                onChange={e => setNewProduct({ ...newProduct, sku: e.target.value })}
                                className="form-input"
                                placeholder="e.g. AB-123"
                            />
                        </div>
                        <div style={{ display: 'flex', gap: '12px' }}>
                            <div style={{ flex: 1 }}>
                                <label style={{ display: 'block', fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '4px' }}>Price *</label>
                                <input
                                    type="number"
                                    value={newProduct.price}
                                    onChange={e => setNewProduct({ ...newProduct, price: e.target.value })}
                                    className="form-input"
                                    placeholder="0"
                                />
                            </div>
                            <div style={{ flex: 1 }}>
                                <label style={{ display: 'block', fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '4px' }}>Pcs/Pack *</label>
                                <input
                                    type="number"
                                    value={newProduct.pcs_per_pack}
                                    onChange={e => setNewProduct({ ...newProduct, pcs_per_pack: e.target.value })}
                                    className="form-input"
                                    placeholder="9"
                                />
                            </div>
                        </div>
                        <div>
                            <label style={{ display: 'block', fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '4px' }}>Dimensions</label>
                            <input
                                type="text"
                                value={newProduct.dimensions}
                                onChange={e => setNewProduct({ ...newProduct, dimensions: e.target.value })}
                                className="form-input"
                                placeholder="150x150"
                            />
                        </div>
                        <button type="submit" className="btn btn-primary" style={{ marginTop: '8px' }}>Save Product</button>
                    </form>
                </div>

                {/* List View */}
                <div className="table-card" style={{ flex: 1 }}>
                    <div style={{ padding: '12px 14px', borderBottom: '1px solid var(--border)' }}>
                        <input
                            className="form-input"
                            value={searchTerm}
                            onChange={e => setSearchTerm(e.target.value)}
                            placeholder="Search SKU or dimensions..."
                        />
                    </div>
                    <div className="table-container" style={{ maxHeight: '70vh', overflowY: 'auto' }}>
                        <table className="sheet-table" style={{ width: '100%', tableLayout: 'fixed' }}>
                            <thead style={{ position: 'sticky', top: 0, background: 'var(--secondary)', zIndex: 10 }}>
                                <tr>
                                    <th style={{ width: '150px', textAlign: 'left' }}>SKU</th>
                                    <th style={{ textAlign: 'right' }}>Price</th>
                                    <th style={{ textAlign: 'center' }}>Pcs/Pack</th>
                                    <th style={{ textAlign: 'left' }}>Dimensions</th>
                                    <th style={{ width: '80px', textAlign: 'right' }}>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {isLoading ? (
                                    <tr><td colSpan="5" style={{ textAlign: 'center', padding: '24px', color: 'var(--text-secondary)' }}>Loading...</td></tr>
                                ) : filteredProducts.length === 0 ? (
                                    <tr><td colSpan="5" style={{ textAlign: 'center', padding: '24px', color: 'var(--text-secondary)' }}>No products found.</td></tr>
                                ) : (
                                    filteredProducts.map(p => (
                                        <tr key={p.id}>
                                            <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{p.sku}</td>
                                            <td style={{ textAlign: 'right' }}>
                                                <input
                                                    type="number"
                                                    value={p.price}
                                                    onChange={(e) => handleUpdate(p, 'price', e.target.value)}
                                                    style={{ width: '100%', textAlign: 'right', border: 'none', background: 'transparent', color: 'var(--primary)', fontWeight: 600 }}
                                                />
                                            </td>
                                            <td style={{ textAlign: 'center' }}>
                                                <input
                                                    type="number"
                                                    value={p.pcs_per_pack}
                                                    onChange={(e) => handleUpdate(p, 'pcs_per_pack', e.target.value)}
                                                    style={{ width: '60px', textAlign: 'center', border: 'none', background: 'transparent', color: 'var(--text-primary)' }}
                                                />
                                            </td>
                                            <td style={{ textAlign: 'left' }}>
                                                <input
                                                    type="text"
                                                    value={p.dimensions || ''}
                                                    onChange={(e) => handleUpdate(p, 'dimensions', e.target.value)}
                                                    placeholder="-"
                                                    style={{ width: '100%', border: 'none', background: 'transparent', color: 'var(--text-secondary)' }}
                                                />
                                            </td>
                                            <td style={{ textAlign: 'right' }}>
                                                <button className="icon-btn" onClick={(e) => { e.stopPropagation(); promptDelete(p.id, e); }} title="Delete Product">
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
