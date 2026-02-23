import React, { useState, useEffect } from 'react'
import OrderSheetPreviewModal from './OrderSheetPreviewModal'

const fmt = (v) => `PKR ${Number(v || 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}`

function formatSheetDate(iso) {
    if (!iso) return { day: '—', month: '—', year: '—' }
    const d = new Date(iso)
    const weekday = d.toLocaleDateString('en-PK', { weekday: 'short' })
    const dayNum = d.getDate()
    const suffix = ['th', 'st', 'nd', 'rd'][((dayNum % 100) - 10 < 4 && (dayNum % 100) - 10 >= 0) || dayNum % 10 > 3 ? 0 : dayNum % 10] || 'th'
    return {
        day: `${weekday} ${dayNum}${suffix}`,
        month: d.toLocaleDateString('en-PK', { month: 'long' }),
        year: String(d.getFullYear())
    }
}

const FILTERS = [
    { label: 'This Week', key: 'week' },
    { label: 'This Month', key: 'month' },
    { label: 'All Time', key: 'all' },
]

function since(key) {
    const now = new Date()
    if (key === 'week') { now.setDate(now.getDate() - 7); return now }
    if (key === 'month') { now.setDate(1); now.setHours(0, 0, 0, 0); return now }
    return null
}

export default function History({ onOpenSheet }) {
    const [sheets, setSheets] = useState([])
    const [loading, setLoading] = useState(true)
    const [filter, setFilter] = useState('all')
    const [preview, setPreview] = useState(null)   // sheet being previewed

    useEffect(() => {
        window.api.getOrderSheets().then(res => {
            if (res.success) setSheets(res.sheets || [])
            setLoading(false)
        })
    }, [])

    const filtered = sheets.filter(s => {
        const cutoff = since(filter)
        return !cutoff || new Date(s.archived_date) >= cutoff
    })

    return (
        <div className="page-content">
            {/* Header */}
            <div className="page-header">
                <div>
                    <h1 className="page-title">Order History</h1>
                    <p className="page-subtitle">Previously processed order sheets, archived by date.</p>
                </div>
            </div>

            {/* Filter tabs */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                {FILTERS.map(f => (
                    <button
                        key={f.key}
                        onClick={() => setFilter(f.key)}
                        style={{
                            padding: '6px 14px', borderRadius: 20, fontSize: 13, fontWeight: 500, cursor: 'pointer',
                            border: '1px solid var(--border)',
                            background: filter === f.key ? 'var(--primary)' : 'var(--card)',
                            color: filter === f.key ? '#fff' : 'var(--muted-foreground)',
                            transition: 'all 0.15s ease'
                        }}
                    >{f.label}</button>
                ))}
                <span style={{ marginLeft: 'auto', fontSize: 13, color: 'var(--muted-foreground)' }}>
                    {filtered.length} sheet{filtered.length !== 1 ? 's' : ''}
                </span>
            </div>

            {/* Sheet cards */}
            {loading ? (
                <div style={{ textAlign: 'center', padding: 48, color: 'var(--muted-foreground)' }}>Loading…</div>
            ) : filtered.length === 0 ? (
                <div style={{ textAlign: 'center', padding: 48, color: 'var(--muted-foreground)' }}>
                    No archived sheets for this period. Process a sheet from the Order Book to see it here.
                </div>
            ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {filtered.map(sheet => {
                        const { day, month, year } = formatSheetDate(sheet.archived_date)
                        return (
                            <div
                                key={sheet.id}
                                onClick={() => setPreview(sheet)}
                                style={{
                                    background: 'var(--card)', border: '1px solid var(--border)',
                                    borderRadius: 10, padding: '0', cursor: 'pointer',
                                    display: 'flex', alignItems: 'stretch', overflow: 'hidden',
                                    transition: 'box-shadow 0.15s ease, border-color 0.15s ease'
                                }}
                                onMouseEnter={e => { e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.08)'; e.currentTarget.style.borderColor = 'var(--primary)' }}
                                onMouseLeave={e => { e.currentTarget.style.boxShadow = 'none'; e.currentTarget.style.borderColor = 'var(--border)' }}
                            >
                                {/* Date block — three visual columns */}
                                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 0, padding: '0 4px', background: 'var(--primary)', minWidth: 6, flexShrink: 0 }} />
                                <div style={{ display: 'flex', alignItems: 'center', gap: 0, padding: '14px 20px 14px 16px', borderRight: '1px solid var(--border)', minWidth: 230, flexShrink: 0 }}>
                                    <iconify-icon icon="lucide:calendar-days" style={{ fontSize: 20, color: 'var(--primary)', marginRight: 12, flexShrink: 0 }}></iconify-icon>
                                    <div style={{ display: 'flex', gap: 0, alignItems: 'baseline' }}>
                                        <span style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)' }}>{day}</span>
                                        <span style={{ fontSize: 13, color: 'var(--muted-foreground)', margin: '0 6px' }}>·</span>
                                        <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-secondary)' }}>{month}</span>
                                        <span style={{ fontSize: 13, color: 'var(--muted-foreground)', margin: '0 6px' }}>·</span>
                                        <span style={{ fontSize: 14, fontWeight: 500, color: 'var(--text-secondary)' }}>{year}</span>
                                    </div>
                                </div>

                                {/* Stats */}
                                <div style={{ flex: 1, display: 'flex', alignItems: 'center', padding: '14px 20px', gap: 32 }}>
                                    {sheet.notes && (
                                        <div style={{ flex: '0 1 300px', fontSize: 13, fontStyle: 'italic', color: 'var(--primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', borderRight: '1px solid var(--border)', paddingRight: '20px' }} title={sheet.notes}>
                                            "{sheet.notes}"
                                        </div>
                                    )}
                                    <div>
                                        <div style={{ fontSize: 11, color: 'var(--muted-foreground)', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 2 }}>Customers</div>
                                        <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-primary)' }}>{sheet.orderCount}</div>
                                    </div>
                                    <div>
                                        <div style={{ fontSize: 11, color: 'var(--muted-foreground)', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 2 }}>Gross</div>
                                        <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)' }}>{fmt(sheet.totalGross)}</div>
                                    </div>
                                    <div>
                                        <div style={{ fontSize: 11, color: 'var(--muted-foreground)', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 2 }}>Net Total</div>
                                        <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--primary)' }}>{fmt(sheet.totalNet)}</div>
                                    </div>
                                </div>

                                {/* View & Modify buttons */}
                                <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '0 20px', borderLeft: '1px solid var(--border)', flexShrink: 0 }} onClick={e => e.stopPropagation()}>
                                    <button onClick={() => setPreview(sheet)} className="dropdown-press" style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '7px 14px', border: '1px solid var(--border)', borderRadius: 6, background: 'var(--card)', color: 'var(--text-primary)', cursor: 'pointer', fontSize: 13, fontWeight: 500 }}>
                                        <iconify-icon icon="lucide:eye" style={{ fontSize: 14 }}></iconify-icon>
                                        View
                                    </button>
                                    <button onClick={() => onOpenSheet(sheet)} className="dropdown-press" style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '7px 14px', border: '1px solid var(--primary)', borderRadius: 6, background: 'var(--primary)', color: '#fff', cursor: 'pointer', fontSize: 13, fontWeight: 500 }}>
                                        <iconify-icon icon="lucide:edit-3" style={{ fontSize: 14 }}></iconify-icon>
                                        Modify
                                    </button>
                                </div>
                            </div>
                        )
                    })}
                </div>
            )}

            {/* Sheet Preview Modal */}
            {preview && (
                <OrderSheetPreviewModal
                    sheet={preview}
                    onClose={() => setPreview(null)}
                />
            )}
        </div>
    )
}
