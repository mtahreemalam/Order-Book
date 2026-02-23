import React, { useState, useEffect } from 'react'

const fmt = (v) => `PKR ${Number(v || 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}`
const fmtDate = (iso) => {
    if (!iso) return '—'
    const d = new Date(iso)
    const day = d.toLocaleDateString('en-PK', { weekday: 'short', day: 'numeric' })
    const month = d.toLocaleDateString('en-PK', { month: 'long' })
    const year = d.getFullYear()
    return `${day} · ${month} · ${year}`
}

export default function OrderSheetPreviewModal({ sheet, onClose }) {
    const [data, setData] = useState(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        window.api.getSheetOrders(sheet.id).then(res => {
            if (res.success) setData(res)
            setLoading(false)
        })
    }, [sheet.id])

    const products = data?.products || []
    const orders = data?.orders || []

    // Build totals per row
    const rowTotals = orders.map(order => {
        let gross = 0, net = 0
        products.forEach(p => {
            const qty = order.quantities?.[p.id] || 0
            const g = qty * p.price
            const disc = order.discountPercent || 0
            gross += g
            net += g * (1 - disc / 100)
        })
        return { gross, net, disc: order.discountPercent || 0 }
    })

    const grandGross = rowTotals.reduce((s, r) => s + r.gross, 0)
    const grandNet = rowTotals.reduce((s, r) => s + r.net, 0)

    return (
        <div
            style={{
                position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
                zIndex: 2000, display: 'flex', alignItems: 'center', justifyContent: 'center'
            }}
            onClick={onClose}
        >
            <div
                style={{
                    background: 'var(--card)', borderRadius: 12, boxShadow: '0 20px 60px rgba(0,0,0,0.25)',
                    width: '90vw', maxWidth: 1100, maxHeight: '85vh',
                    display: 'flex', flexDirection: 'column', overflow: 'hidden'
                }}
                onClick={e => e.stopPropagation()}
            >
                {/* Header */}
                <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
                    <div>
                        <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)' }}>Order Sheet Preview</div>
                        <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 2 }}>
                            Archived · {fmtDate(sheet.archived_date)} · {sheet.orderCount} customer{sheet.orderCount !== 1 ? 's' : ''}
                        </div>
                        {sheet.notes && (
                            <div style={{ fontSize: 12, color: 'var(--primary)', marginTop: 4, fontStyle: 'italic' }}>
                                "{sheet.notes}"
                            </div>
                        )}
                    </div>
                    <button onClick={onClose} style={{ border: '1px solid var(--border)', background: 'var(--card)', padding: '6px 14px', borderRadius: 6, cursor: 'pointer', color: 'var(--text-primary)', fontWeight: 500, fontSize: 13 }}>
                        Close
                    </button>
                </div>

                {/* Table body */}
                <div style={{ flex: 1, overflow: 'auto' }}>
                    {loading ? (
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 200, color: 'var(--text-secondary)' }}>Loading sheet…</div>
                    ) : orders.length === 0 ? (
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 200, color: 'var(--text-secondary)' }}>No orders in this sheet.</div>
                    ) : (
                        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                            <thead style={{ position: 'sticky', top: 0, background: 'var(--secondary)', zIndex: 10 }}>
                                <tr>
                                    <th style={{ textAlign: 'left', padding: '8px 14px', fontWeight: 600, borderBottom: '1px solid var(--border)', minWidth: 160, position: 'sticky', left: 0, background: 'var(--secondary)', zIndex: 11 }}>Customer</th>
                                    {products.map(p => (
                                        <th key={p.id} style={{ textAlign: 'center', padding: '8px 10px', fontWeight: 600, borderBottom: '1px solid var(--border)', minWidth: 90 }}>
                                            <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--primary)' }}>{p.sku}</div>
                                            <div style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 400 }}>PKR {p.price?.toLocaleString()}</div>
                                        </th>
                                    ))}
                                    <th style={{ textAlign: 'right', padding: '8px 10px', fontWeight: 600, borderBottom: '1px solid var(--border)', minWidth: 100 }}>Gross</th>
                                    <th style={{ textAlign: 'center', padding: '8px 10px', fontWeight: 600, borderBottom: '1px solid var(--border)', minWidth: 70 }}>Disc %</th>
                                    <th style={{ textAlign: 'right', padding: '8px 10px', fontWeight: 600, borderBottom: '1px solid var(--border)', minWidth: 100 }}>Net Total</th>
                                </tr>
                            </thead>
                            <tbody>
                                {orders.map((order, idx) => (
                                    <tr key={order.id} style={{ borderBottom: '1px solid var(--border)', background: idx % 2 === 0 ? 'var(--card)' : 'var(--background)' }}>
                                        <td style={{ padding: '8px 14px', fontWeight: 600, color: 'var(--text-primary)', position: 'sticky', left: 0, background: idx % 2 === 0 ? 'var(--card)' : 'var(--background)', zIndex: 5 }}>{order.customer}</td>
                                        {products.map(p => {
                                            const qty = order.quantities?.[p.id] || 0
                                            return (
                                                <td key={p.id} style={{ textAlign: 'center', padding: '8px 10px', color: qty > 0 ? 'var(--text-primary)' : 'var(--muted-foreground)', fontWeight: qty > 0 ? 600 : 400 }}>
                                                    {qty > 0 ? qty : '—'}
                                                </td>
                                            )
                                        })}
                                        <td style={{ textAlign: 'right', padding: '8px 10px', fontSize: 13 }}>{fmt(rowTotals[idx].gross)}</td>
                                        <td style={{ textAlign: 'center', padding: '8px 10px', color: rowTotals[idx].disc > 0 ? '#ef4444' : 'var(--muted-foreground)' }}>
                                            {rowTotals[idx].disc > 0 ? `-${rowTotals[idx].disc}%` : '—'}
                                        </td>
                                        <td style={{ textAlign: 'right', padding: '8px 10px', fontWeight: 700, color: 'var(--primary)' }}>{fmt(rowTotals[idx].net)}</td>
                                    </tr>
                                ))}
                            </tbody>
                            <tfoot>
                                <tr style={{ background: 'var(--secondary)', fontWeight: 700 }}>
                                    <td style={{ padding: '8px 14px', position: 'sticky', left: 0, background: 'var(--secondary)', zIndex: 5 }}>Total</td>
                                    {products.map(p => {
                                        const col = orders.reduce((s, o) => s + (o.quantities?.[p.id] || 0), 0)
                                        return <td key={p.id} style={{ textAlign: 'center', padding: '8px 10px', color: col > 0 ? 'var(--primary)' : 'var(--muted-foreground)' }}>{col > 0 ? col : '—'}</td>
                                    })}
                                    <td style={{ textAlign: 'right', padding: '8px 10px' }}>{fmt(grandGross)}</td>
                                    <td></td>
                                    <td style={{ textAlign: 'right', padding: '8px 10px', color: 'var(--primary)' }}>{fmt(grandNet)}</td>
                                </tr>
                            </tfoot>
                        </table>
                    )}
                </div>
            </div>
        </div>
    )
}
