import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'

const fmt = (v) => v ? `PKR ${Number(v).toLocaleString(undefined, { maximumFractionDigits: 0 })}` : 'PKR 0'
const fmtDate = (iso) => new Date(iso).toLocaleDateString('en-PK', { month: 'short', day: 'numeric', year: 'numeric' })

function StatCard({ icon, label, value, sub, color = 'var(--primary)', bg }) {
    return (
        <div style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: '12px', padding: '20px 24px', display: 'flex', alignItems: 'center', gap: '16px', flex: 1 }}>
            <div style={{
                width: '48px',
                height: '48px',
                borderRadius: '12px',
                background: bg || (color.startsWith('var') ? `color-mix(in srgb, ${color}, transparent 85%)` : color + '18'),
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
            }}>
                <iconify-icon icon={icon} style={{ fontSize: '22px', color }}></iconify-icon>
            </div>
            <div>
                <div style={{ fontSize: '11px', color: 'var(--muted-foreground)', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: 600 }}>{label}</div>
                <div style={{ fontSize: '22px', fontWeight: 700, color: 'var(--foreground)' }}>{value}</div>
                {sub && <div style={{ fontSize: '12px', color: 'var(--muted-foreground)', marginTop: '2px' }}>{sub}</div>}
            </div>
        </div>
    )
}

export default function Dashboard() {
    const [history, setHistory] = useState([])
    const [pending, setPending] = useState([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        Promise.all([
            window.api.getHistoricalOrders().catch(() => ({ success: false })),
            window.api.getOrders().catch(() => ({ success: false }))
        ]).then(([h, o]) => {
            if (h.success) setHistory(h.orders || [])
            if (o.success) setPending((o.orders || []).filter(r => r?.customer_id))
            setLoading(false)
        })
    }, [])

    // ── Derived stats ──
    const totalRevenue = history.reduce((s, o) => s + (o.totalNet || 0), 0)
    const totalOrders = history.length
    const activeOrders = pending.length

    // Top customer by revenue
    const customerMap = {}
    history.forEach(o => {
        if (o.customer) customerMap[o.customer] = (customerMap[o.customer] || 0) + (o.totalNet || 0)
    })
    const sortedCustomers = Object.entries(customerMap).sort((a, b) => b[1] - a[1])
    const topCustomer = sortedCustomers.length > 0 ? sortedCustomers[0] : null

    // Top product by quantity
    const productMap = {}
    history.forEach(o => {
        (o.items || []).forEach(i => {
            if (i.product_code) productMap[i.product_code] = (productMap[i.product_code] || 0) + (i.quantity || 0)
        })
    })
    const sortedProducts = Object.entries(productMap).sort((a, b) => b[1] - a[1])
    const topProduct = sortedProducts.length > 0 ? sortedProducts[0] : null

    // Recent 5 orders
    const recent = [...history].slice(0, 5)

    return (
        <div className="page-content">
            <div className="page-header">
                <div>
                    <h1 className="page-title">Dashboard</h1>
                    <p className="page-subtitle">Overview of your wholesale business.</p>
                </div>
            </div>

            {loading ? (
                <p style={{ color: 'var(--muted-foreground)', padding: '20px' }}>Loading insights...</p>
            ) : (
                <>
                    {/* Stat Cards */}
                    <div style={{ display: 'flex', gap: '16px', marginBottom: '24px', flexWrap: 'wrap' }}>
                        <StatCard icon="lucide:trending-up" label="Total Revenue" value={fmt(totalRevenue)} sub={`${totalOrders} completed orders`} color="var(--primary)" />
                        <StatCard icon="lucide:clock" label="Active Orders" value={activeOrders} sub="In current sheet" color="#8b5cf6" />
                        <StatCard icon="lucide:user-check" label="Top Customer" value={topCustomer ? topCustomer[0] : '—'} sub={topCustomer ? fmt(topCustomer[1]) : 'No data'} color="#f59e0b" />
                        <StatCard icon="lucide:package" label="Top Product" value={topProduct ? topProduct[0] : '—'} sub={topProduct ? `${topProduct[1]} packs sold` : 'No data'} color="#10b981" />
                    </div>

                    {/* Recent Orders */}
                    <div className="table-card">
                        <div className="table-toolbar" style={{ justifyContent: 'space-between' }}>
                            <div className="tabs"><div className="tab active">Recent Orders</div></div>
                            <Link to="/history" style={{ fontSize: '13px', color: 'var(--primary)', textDecoration: 'none' }}>View all →</Link>
                        </div>
                        <div className="table-container">
                            <table className="sheet-table" style={{ width: '100%' }}>
                                <thead>
                                    <tr>
                                        <th style={{ textAlign: 'left' }}>Customer</th>
                                        <th style={{ textAlign: 'left' }}>Date</th>
                                        <th style={{ textAlign: 'left' }}>Items</th>
                                        <th style={{ textAlign: 'right' }}>Gross</th>
                                        <th style={{ textAlign: 'right' }}>Net Total</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {recent.length === 0 ? (
                                        <tr><td colSpan={5} style={{ textAlign: 'center', padding: '24px', color: 'var(--muted-foreground)' }}>
                                            No completed orders yet. <Link to="/" style={{ color: 'var(--primary)' }}>Go to Order Book →</Link>
                                        </td></tr>
                                    ) : recent.map(o => (
                                        <tr key={o.id}>
                                            <td style={{ fontWeight: 500 }}>{o.customer}</td>
                                            <td style={{ color: 'var(--muted-foreground)', fontSize: '13px' }}>{fmtDate(o.date)}</td>
                                            <td style={{ fontSize: '12px', color: 'var(--muted-foreground)' }}>
                                                {o.items.map(i => `${i.product_code}×${i.quantity}`).join(', ')}
                                            </td>
                                            <td style={{ textAlign: 'right', fontSize: '13px' }}>{fmt(o.totalGross)}</td>
                                            <td style={{ textAlign: 'right', fontWeight: 600, color: 'var(--primary)' }}>{fmt(o.totalNet)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </>
            )}
        </div>
    )
}
