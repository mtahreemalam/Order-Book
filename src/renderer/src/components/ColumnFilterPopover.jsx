import React, { useState, useEffect, useRef } from 'react'

/**
 * ColumnFilterPopover
 * Props:
 *   anchorEl     – the button element that opened the popover (for positioning)
 *   values       – string[] of all unique values in this column
 *   selected     – string[] of currently-checked values (empty = show all)
 *   onApply      – (string[]) => void
 *   onClose      – () => void
 *   label        – string header label for the popover title
 */
export default function ColumnFilterPopover({ anchorEl, anchorRect, values, selected, onApply, onClose, label }) {
    const [search, setSearch] = useState('')
    const [checked, setChecked] = useState(() => new Set(selected))
    const ref = useRef(null)

    // Position below the anchor button
    const [pos, setPos] = useState({ top: 0, left: 0 })
    useEffect(() => {
        if (anchorRect) {
            setPos({ top: anchorRect.bottom + 4, left: Math.max(4, anchorRect.left - 120) })
        } else if (anchorEl) {
            const rect = anchorEl.getBoundingClientRect()
            setPos({ top: rect.bottom + 4, left: Math.max(4, rect.left - 120) })
        }
    }, [anchorRect, anchorEl])

    // Close on outside click
    useEffect(() => {
        function handler(e) {
            if (ref.current && !ref.current.contains(e.target) && anchorEl && !anchorEl.contains(e.target)) {
                onClose()
            }
        }
        document.addEventListener('mousedown', handler)
        return () => document.removeEventListener('mousedown', handler)
    }, [anchorEl, onClose])

    const filtered = values.filter(v => String(v).toLowerCase().includes(search.toLowerCase()))
    const allChecked = filtered.length > 0 && filtered.every(v => checked.has(String(v)))

    const toggle = (v) => {
        const s = new Set(checked)
        const key = String(v)
        if (s.has(key)) s.delete(key)
        else s.add(key)
        setChecked(s)
    }

    const toggleAll = () => {
        if (allChecked) {
            const s = new Set(checked)
            filtered.forEach(v => s.delete(String(v)))
            setChecked(s)
        } else {
            const s = new Set(checked)
            filtered.forEach(v => s.add(String(v)))
            setChecked(s)
        }
    }

    const handleApply = () => {
        // If everything is selected (or nothing), treat as "no filter"
        const all = new Set(values.map(String))
        const isSameAsAll = checked.size === all.size && [...all].every(v => checked.has(v))
        onApply(isSameAsAll || checked.size === 0 ? [] : [...checked])
        onClose()
    }

    const handleClear = () => {
        setChecked(new Set())
        onApply([])
        onClose()
    }

    return (
        <div
            ref={ref}
            style={{
                position: 'fixed',
                top: pos.top,
                left: pos.left,
                width: 240,
                background: 'var(--card)',
                border: '1px solid var(--border)',
                borderRadius: 8,
                boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
                zIndex: 9999,
                display: 'flex',
                flexDirection: 'column',
            }}
            onMouseDown={e => e.stopPropagation()}
        >
            {/* Header */}
            <div style={{ padding: '10px 12px 6px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-primary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    {label}
                </span>
                <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--muted-foreground)', lineHeight: 1 }}>✕</button>
            </div>

            {/* Search */}
            <div style={{ padding: '8px 10px', borderBottom: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'var(--background)', border: '1px solid var(--border)', borderRadius: 6, padding: '5px 8px' }}>
                    <iconify-icon icon="lucide:search" style={{ fontSize: 13, color: 'var(--muted-foreground)', flexShrink: 0 }}></iconify-icon>
                    <input
                        autoFocus
                        type="text"
                        placeholder="Search…"
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        style={{ border: 'none', outline: 'none', background: 'none', fontSize: 13, color: 'var(--text-primary)', width: '100%' }}
                    />
                </div>
            </div>

            {/* Select All row */}
            <div style={{ padding: '6px 12px', borderBottom: '1px solid var(--border)' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12, color: 'var(--muted-foreground)', userSelect: 'none' }}>
                    <input type="checkbox" checked={allChecked} onChange={toggleAll} style={{ accentColor: 'var(--primary)', cursor: 'pointer' }} />
                    Select All
                    {checked.size > 0 && <span style={{ marginLeft: 'auto', color: 'var(--primary)', fontWeight: 600 }}>{checked.size} selected</span>}
                </label>
            </div>

            {/* Value list */}
            <div style={{ maxHeight: 200, overflowY: 'auto', padding: '4px 0' }}>
                {filtered.length === 0 ? (
                    <div style={{ padding: '12px', fontSize: 12, color: 'var(--muted-foreground)', textAlign: 'center' }}>No matches</div>
                ) : filtered.map((v, i) => (
                    <label key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '5px 12px', cursor: 'pointer', fontSize: 13, color: 'var(--text-primary)', userSelect: 'none' }}
                        onMouseEnter={e => e.currentTarget.style.background = 'var(--secondary)'}
                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                    >
                        <input
                            type="checkbox"
                            checked={checked.has(String(v))}
                            onChange={() => toggle(v)}
                            style={{ accentColor: 'var(--primary)', cursor: 'pointer' }}
                        />
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {v === '' || v === null || v === undefined ? '(empty)' : String(v)}
                        </span>
                    </label>
                ))}
            </div>

            {/* Action buttons */}
            <div style={{ display: 'flex', gap: 6, padding: '8px 10px', borderTop: '1px solid var(--border)' }}>
                <button
                    onClick={handleClear}
                    style={{ flex: 1, padding: '6px 0', border: '1px solid var(--border)', borderRadius: 6, background: 'var(--card)', color: 'var(--muted-foreground)', cursor: 'pointer', fontSize: 12, fontWeight: 500 }}
                >
                    Clear
                </button>
                <button
                    onClick={handleApply}
                    style={{ flex: 1, padding: '6px 0', border: 'none', borderRadius: 6, background: 'var(--primary)', color: '#fff', cursor: 'pointer', fontSize: 12, fontWeight: 600 }}
                >
                    Apply
                </button>
            </div>
        </div>
    )
}
