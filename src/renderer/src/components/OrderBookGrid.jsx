import React, { useState, useMemo, useEffect, useCallback, useRef, memo } from 'react'
import {
    DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors,
} from '@dnd-kit/core'
import {
    arrayMove, SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy, useSortable
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import Select from 'react-select'
import InvoiceModal, { PrintAllContainer } from './InvoiceModal'
import ColumnFilterPopover from './ColumnFilterPopover'
import { useToast } from './ToastProvider'

function formatTabDate(iso) {
    if (!iso) return 'Unknown Date'
    const d = new Date(iso)
    const weekday = d.toLocaleDateString('en-PK', { weekday: 'short' })
    const dayNum = d.getDate()
    const suffix = ['th', 'st', 'nd', 'rd'][((dayNum % 100) - 10 < 4 && (dayNum % 100) - 10 >= 0) || dayNum % 10 > 3 ? 0 : dayNum % 10] || 'th'
    const month = d.toLocaleDateString('en-PK', { month: 'long' })
    const year = String(d.getFullYear())
    return `${weekday} ${dayNum}${suffix} · ${month} · ${year}`
}

// ─── Drag Handle ─────────────────────────────────────────────────────────────
const DragHandle = ({ id }) => {
    const { attributes, listeners, setNodeRef } = useSortable({ id })
    return (
        <button ref={setNodeRef} {...attributes} {...listeners}
            style={{ cursor: 'grab', marginRight: '4px', border: 'none', background: 'transparent', padding: 0, opacity: 0.3, lineHeight: 1, flexShrink: 0 }}
            title="Drag to reorder"
        >
            <iconify-icon icon="lucide:grip-vertical" style={{ fontSize: '13px' }}></iconify-icon>
        </button>
    )
}

// ─── Select styles ────────────────────────────────────────────────────────────
const framelessSelect = {
    control: (b) => ({ 
        ...b, 
        border: 0, 
        boxShadow: 'none', 
        background: 'transparent', 
        cursor: 'pointer', 
        minHeight: 'auto', 
        transition: 'transform 0.05s ease',
        '&:active': { transform: 'scale(0.96)' }
    }),
    valueContainer: (b) => ({ ...b, padding: 0 }),
    input: (b) => ({ ...b, margin: 0, padding: 0 }),
    singleValue: (b) => ({ ...b, fontSize: '13px', fontWeight: 700, color: 'var(--foreground)' }),
    placeholder: (b) => ({ ...b, fontSize: '13px', color: 'var(--muted-foreground)' }),
    menuPortal: (b) => ({ ...b, zIndex: 9999 }),
}
const slotPickerStyles = {
    control: (b) => ({ 
        ...b, 
        border: '1px solid transparent', 
        boxShadow: 'none', 
        background: 'var(--muted)', 
        cursor: 'pointer', 
        minHeight: 'auto', 
        borderRadius: '6px', 
        padding: '6px 12px', 
        transition: 'transform 0.05s ease', 
        fontSize: '14px',
        color: 'var(--muted-foreground)',
        display: 'flex',
        alignItems: 'center',
        '&:active': { transform: 'scale(0.96)' }
    }),
    valueContainer: (b) => ({ ...b, padding: 0 }),
    input: (b) => ({ ...b, margin: 0, padding: 0, fontSize: '14px' }),
    singleValue: (b) => ({ ...b, fontSize: '14px', fontWeight: 500, color: 'var(--muted-foreground)' }),
    placeholder: (b) => ({ ...b, fontSize: '14px', color: 'var(--muted-foreground)' }),
    menuPortal: (b) => ({ ...b, zIndex: 9999 }),
}

// ─── Inline X button ─────────────────────────────────────────────────────────
const XBtn = ({ onClick, title = 'Remove' }) => (
    <button onClick={onClick} title={title}
        className="dropdown-press"
        style={{ width: '14px', height: '14px', borderRadius: '50%', border: '1px solid var(--border)', background: 'var(--card)', cursor: 'pointer', fontSize: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, lineHeight: 1, padding: 0 }}>
        ✕
    </button>
)

// ─── Memoised Order Row ───────────────────────────────────────────────────────
const OrderRow = memo(({ order, columnSlots, customers, handlers, onView, onPrint, isLastRow }) => {
    const { transform, transition, setNodeRef, isDragging } = useSortable({ id: order.id })
    const trStyle = {
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.8 : 1,
        position: 'relative',
        zIndex: isDragging ? 60 : (isLastRow ? 45 : 0)
    }

    let gross = 0
    columnSlots.forEach(slot => { if (slot) gross += (order.quantities[slot.id] || 0) * slot.price })
    const net = gross * (1 - (order.discountPercent || 0) / 100)
    const fmt = (v) => v ? `PKR ${v.toLocaleString(undefined, { maximumFractionDigits: 0 })}` : '-'

    return (
        <tr ref={setNodeRef} style={trStyle}>
            {/* Customer – sticky left */}
            <td style={{ position: 'sticky', left: 0, zIndex: isLastRow ? 55 : 10, background: 'var(--card)', width: '220px', minWidth: '220px', maxWidth: '220px', overflow: 'visible' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '2px' }}>
                    <DragHandle id={order.id} />
                    <div style={{ flex: 1, overflow: 'hidden' }}>
                        <Select
                            className="dropdown-press"
                            value={order.customer_id ? { value: order.customer_id, label: order.customer } : null}
                            onChange={(opt) => handlers.onCustomerChange(order.id, opt)}
                            options={customers}
                            placeholder="Select customer…"
                            menuPortalTarget={document.body}
                            menuPosition="fixed"
                            styles={framelessSelect}
                            components={{ DropdownIndicator: () => null, IndicatorSeparator: () => null }}
                        />
                    </div>
                    <XBtn onClick={() => handlers.onDelete(order.id)} title="Remove row" />
                </div>
                {isLastRow && (
                    <button
                        onClick={() => handlers.onAddRow(-1)}
                        title="Add row"
                        style={{
                            position: 'absolute',
                            left: '50%',
                            bottom: -12,
                            transform: 'translateX(-50%)',
                            width: 24,
                            height: 24,
                            borderRadius: '999px',
                            border: '1px solid var(--border)',
                            background: 'var(--card)',
                            color: 'var(--muted-foreground)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                            zIndex: 70,
                            boxShadow: '0 2px 8px rgba(0, 0, 0, 0.08)'
                        }}
                    >
                        <iconify-icon icon="lucide:plus" style={{ fontSize: 14 }}></iconify-icon>
                    </button>
                )}
            </td>

            {/* Quantity cells */}
            {columnSlots.map((slot, si) => (
                <td key={si} style={{ width: '110px', minWidth: '110px', maxWidth: '110px', textAlign: 'center' }}>
                    {slot ? (
                        <input
                            type="number" min="0"
                            value={order.quantities[slot.id] ?? ''}
                            onChange={(e) => handlers.onQtyChange(order.id, slot.id, e.target.value)}
                            style={{ width: '100%', border: 'none', background: 'transparent', textAlign: 'center', outline: 'none', fontSize: '15px', fontWeight: 600, color: 'var(--foreground)' }}
                            placeholder="-"
                        />
                    ) : (
                        <span style={{ color: 'var(--muted-foreground)', fontSize: '12px' }}>—</span>
                    )}
                </td>
            ))}

            {/* Gross */}
            <td style={{ textAlign: 'center', width: '110px', minWidth: '110px', maxWidth: '110px', fontSize: '13px' }}>{fmt(gross)}</td>
            {/* Discount */}
            <td style={{ textAlign: 'center', width: '90px', minWidth: '90px', maxWidth: '90px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '2px' }}>
                    <input type="number" min="0" max="100"
                        value={order.discountPercent ?? ''}
                        onChange={(e) => handlers.onDiscountChange(order.id, e.target.value)}
                        style={{ width: '36px', border: 'none', background: 'transparent', textAlign: 'right', outline: 'none', fontSize: '13px' }}
                        placeholder="0" />
                    <span>%</span>
                </div>
            </td>
            {/* Net */}
            <td style={{ textAlign: 'center', width: '110px', minWidth: '110px', maxWidth: '110px', color: 'var(--primary)', fontWeight: 700, fontSize: '13px' }}>{fmt(net)}</td>
            {/* Invoice Actions */}
            <td style={{ width: '150px', minWidth: '150px', maxWidth: '150px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', justifyContent: 'center' }}>
                    <button className="icon-btn" title="View Invoice" onClick={() => onView(order)}
                        style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '12px', padding: '3px 8px' }}>
                        <iconify-icon icon="lucide:eye" style={{ fontSize: '13px' }}></iconify-icon>
                        View
                    </button>
                    <button className="icon-btn" title="Print Invoice" onClick={() => onPrint(order)}
                        style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '12px', padding: '3px 8px' }}>
                        <iconify-icon icon="lucide:printer" style={{ fontSize: '13px' }}></iconify-icon>
                        Print
                    </button>
                </div>
            </td>
        </tr>
    )
}, (prev, next) => (
    prev.order === next.order &&
    prev.columnSlots === next.columnSlots &&
    prev.customers === next.customers &&
    prev.isLastRow === next.isLastRow &&
    prev.onView === next.onView &&
    prev.onPrint === next.onPrint
))

// ─── Main Component ───────────────────────────────────────────────────────────
const MAX_SLOTS = 12

export default function OrderBookGrid({ search = '', openSheets = [], activeSheet = null, setActiveSheet, closeSheet, isMainTabOpen = true, setIsMainTabOpen }) {
    const { showToast, showConfirm } = useToast()
    const [allProducts, setAllProducts] = useState([])
    const [columnSlots, setColumnSlots] = useState([])
    const [customers, setCustomers] = useState([])
    const [orders, setOrders] = useState([])
    const [invoiceOrder, setInvoiceOrder] = useState(null)
    const [printAllOrders, setPrintAllOrders] = useState(null)
    const [columnFilters, setColumnFilters] = useState({}) // { [key]: string[] of allowed values }
    const [openFilter, setOpenFilter] = useState(null)   // { key, label, anchorEl }
    const [processStatus, setProcessStatus] = useState('idle') // 'idle' | 'processing' | 'sweep'
    const [sheetComment, setSheetComment] = useState('')
    const currentSheetLabel = useMemo(() => formatTabDate(new Date().toISOString()), [])
    const draftKey = useMemo(() => `orderbook-draft-${activeSheet ?? 'main'}`, [activeSheet])
    const [draftReady, setDraftReady] = useState(false)

    // Derive unique filterable values for each column
    const filterValues = useMemo(() => {
        const customerVals = [...new Set(orders.map(o => o.customer || '').filter(Boolean))].sort()
        const out = { customer: customerVals }
        columnSlots.forEach(slot => {
            if (slot) {
                const vals = [...new Set(orders.map(o => {
                    const q = o.quantities?.[slot.id]
                    return q > 0 ? String(q) : '0'
                }))].sort((a, b) => Number(a) - Number(b))
                out[`slot_${slot.id}`] = vals
            }
        })
        return out
    }, [orders, columnSlots])

    const filteredOrders = useMemo(() => {
        let result = orders
        // Text search
        if (search) {
            result = result.filter(o => {
                const customerName = customers.find(c => c.value === o.customer_id)?.label || ''
                return customerName.toLowerCase().includes(search.toLowerCase())
            })
        }
        // Column filters
        Object.entries(columnFilters).forEach(([key, allowed]) => {
            if (!allowed || allowed.length === 0) return
            const set = new Set(allowed)
            if (key === 'customer') {
                result = result.filter(o => set.has(o.customer || ''))
            } else if (key.startsWith('slot_')) {
                const productId = parseInt(key.replace('slot_', ''), 10)
                result = result.filter(o => {
                    const q = o.quantities?.[productId]
                    return set.has(q > 0 ? String(q) : '0')
                })
            }
        })
        return result
    }, [orders, customers, search, columnFilters])

    const setColumnFilter = useCallback((key, allowed) => {
        setColumnFilters(prev => ({ ...prev, [key]: allowed }))
    }, [])

    const hasFilter = (key) => columnFilters[key]?.length > 0

    const openFilterFor = (key, label, e) => {
        e.stopPropagation()
        const rect = e.currentTarget.getBoundingClientRect()
        setOpenFilter(prev => prev?.key === key ? null : { key, label, anchorEl: e.currentTarget, anchorRect: rect })
    }

    // ── Load ──────────────────────────────────────────────────────────────────
    const loadData = useCallback(async () => {
        let ordRes;
        if (activeSheet) {
            ordRes = await window.api.getSheetOrders(activeSheet)
        } else {
            ordRes = await window.api.getOrders()
        }
        
        const custRes = await window.api.getCustomers()

        if (ordRes.success) {
            const prods = ordRes.products || []
            setAllProducts(prods)
            const dbOrders = ordRes.orders || []
            setOrders(dbOrders)
            setColumnSlots(prods)

            if (activeSheet) {
                const sheet = openSheets.find(s => s.id === activeSheet)
                setSheetComment(sheet?.notes || '')
            } else {
                setSheetComment('') // Active sheet comment
            }

            try {
                const rawDraft = sessionStorage.getItem(draftKey)
                if (rawDraft) {
                    const parsed = JSON.parse(rawDraft)
                    if (Array.isArray(parsed.orders)) setOrders(parsed.orders)
                    if (Array.isArray(parsed.columnSlotIds)) {
                        const restoredSlots = parsed.columnSlotIds.map(id => {
                            if (!id) return null
                            return prods.find(p => p.id === id) || null
                        })
                        setColumnSlots(restoredSlots)
                    }
                    if (typeof parsed.sheetComment === 'string') setSheetComment(parsed.sheetComment)
                }
            } catch {
                sessionStorage.removeItem(draftKey)
            }

            setDraftReady(true)
        }
        if (custRes.success) setCustomers((custRes.customers || []).map(c => ({ value: c.id, label: c.name })))
    }, [activeSheet, openSheets, draftKey])

    useEffect(() => { loadData() }, [loadData])
    useEffect(() => { setDraftReady(false) }, [draftKey])

    useEffect(() => {
        if (!draftReady) return
        const payload = {
            orders,
            columnSlotIds: columnSlots.map(s => s?.id || null),
            sheetComment
        }
        sessionStorage.setItem(draftKey, JSON.stringify(payload))
    }, [orders, columnSlots, sheetComment, draftKey, draftReady])

    // ── Stable handlers ───────────────────────────────────────────────────────
    const onQtyChange = useCallback((orderId, productId, value) => {
        const qty = parseInt(value, 10) || 0
        setOrders(prev => prev.map(o => o.id === orderId ? { ...o, quantities: { ...o.quantities, [productId]: qty } } : o))
    }, [])
    const onDiscountChange = useCallback((orderId, value) => {
        setOrders(prev => prev.map(o => o.id === orderId ? { ...o, discountPercent: parseFloat(value) || 0 } : o))
    }, [])
    const onCustomerChange = useCallback((orderId, option) => {
        if (!option) return
        setOrders(prev => prev.map(o => o.id === orderId ? { ...o, customer_id: option.value, customer: option.label } : o))
    }, [])
    const onAddRow = useCallback((insertAfterIndex = -1) => {
        const newRow = { id: `temp-${Date.now()}`, customer_id: null, customer: null, date: new Date().toISOString(), status: 'Pending', sort_index: 0, quantities: {}, discountPercent: 0 }
        setOrders(prev => {
            const copy = [...prev]
            if (insertAfterIndex === -1) copy.push(newRow)
            else copy.splice(insertAfterIndex + 1, 0, newRow)
            return copy
        })
    }, [])
    const onDelete = useCallback(async (orderId) => {
        setOrders(prev => prev.filter(o => o.id !== orderId))
        if (typeof orderId === 'number' || !String(orderId).startsWith('temp-')) {
            await window.api.softDeleteOrder(orderId)
        }
    }, [])

    const stableHandlers = useRef({ onQtyChange, onDiscountChange, onCustomerChange, onAddRow, onDelete })
    stableHandlers.current.onQtyChange = onQtyChange
    stableHandlers.current.onDiscountChange = onDiscountChange
    stableHandlers.current.onCustomerChange = onCustomerChange
    stableHandlers.current.onAddRow = onAddRow
    stableHandlers.current.onDelete = onDelete

    // ── Column slot management ────────────────────────────────────────────────
    const handleSlotChange = useCallback((slotIndex, option) => {
        setColumnSlots(prev => {
            const next = [...prev]
            next[slotIndex] = option ? allProducts.find(p => p.id === option.value) || null : null
            return next
        })
    }, [allProducts])

    const handleRemoveSlot = useCallback((slotIndex) => {
        setColumnSlots(prev => prev.filter((_, i) => i !== slotIndex))
    }, [])

    const handleAddSlot = useCallback(() => {
        setColumnSlots(prev => prev.length < MAX_SLOTS ? [...prev, null] : prev)
    }, [])

    // Assigned product IDs for exclusion
    const assignedProductIds = useMemo(() => new Set(columnSlots.filter(Boolean).map(s => s.id)), [columnSlots])
    const slotOptionsFor = useCallback((slotIndex) => {
        const thisId = columnSlots[slotIndex]?.id
        return allProducts.filter(p => !assignedProductIds.has(p.id) || p.id === thisId).map(p => ({ value: p.id, label: p.sku }))
    }, [allProducts, columnSlots, assignedProductIds])

    // Customer exclusion per row
    const usedCustomerIds = useMemo(() => new Set(orders.filter(o => o.customer_id).map(o => o.customer_id)), [orders])

    // ── Save / Archive ────────────────────────────────────────────────────────
    const handleArchiveSheet = (e) => {
        if (activeSheet) {
            // Modifying an existing sheet
            showConfirm('Update this sheet?', async () => {
                const valid = orders.filter(o => o.customer_id)
                const res = await window.api.saveArchivedSheet(activeSheet, valid, sheetComment)
                if (res.success) {
                    sessionStorage.removeItem(draftKey)
                    showToast('Sheet updated successfully', 'success')
                } else {
                    showToast('Failed to update: ' + res.error, 'error')
                }
            }, {
                type: 'popover',
                event: e,
                subMessage: 'Changes will be saved to this archived sheet',
                confirmText: 'Save',
                confirmColor: 'var(--primary)'
            })
            return
        }

        showConfirm('Are you sure?', async () => {
            const valid = orders.filter(o => o.customer_id)
            if (valid.length > 0) await window.api.saveOrderSheet(valid)

            // Call the new processSheet
            const res = await window.api.processSheet(sheetComment)
            if (res.success) {
                sessionStorage.removeItem(draftKey)
                setProcessStatus('processing')
                // Wait for gray out
                setTimeout(() => {
                    setProcessStatus('sweep')
                    // Wait for sweep out
                    setTimeout(async () => {
                        await loadData()
                        setProcessStatus('idle')
                        setSheetComment('')
                        showToast('Sheet successfully archived', 'success')
                    }, 400)
                }, 600)
            } else {
                showToast('Failed to process: ' + res.error, 'error')
            }
        }, {
            type: 'popover',
            event: e,
            subMessage: 'Order book will be logged and new book opened',
            confirmText: 'Process',
            confirmColor: 'var(--primary)'
        })
    }

    // ── Totals ────────────────────────────────────────────────────────────────
    const totals = useMemo(() => {
        const slotTotals = columnSlots.map(() => 0)
        let totalGross = 0, totalNet = 0
        orders.forEach(o => {
            let g = 0
            columnSlots.forEach((slot, i) => {
                if (slot) { slotTotals[i] += (o.quantities[slot.id] || 0); g += (o.quantities[slot.id] || 0) * slot.price }
            })
            totalGross += g; totalNet += g * (1 - (o.discountPercent || 0) / 100)
        })
        return { slotTotals, totalGross, totalNet }
    }, [orders, columnSlots])

    const fmt = (v) => v ? `PKR ${v.toLocaleString(undefined, { maximumFractionDigits: 0 })}` : '-'

    // ── DnD ──────────────────────────────────────────────────────────────────
    const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }))
    const handleDragEnd = useCallback(({ active, over }) => {
        if (!over || active.id === over.id) return
        setOrders(prev => {
            const oi = prev.findIndex(r => r.id === active.id), ni = prev.findIndex(r => r.id === over.id)
            if (oi === -1 || ni === -1) return prev
            const reordered = arrayMove(prev, oi, ni)
            window.api.updateRowOrder(reordered.map(o => o.id).filter(id => typeof id === 'number'))
            return reordered
        })
    }, [])

    // Scroll ref for dropdown close
    const tableContainerRef = useRef(null)
    const closeOnTableScroll = useCallback(() => true, [])

    // ── Render ────────────────────────────────────────────────────────────────
    return (
        <div className="page-content">
            {/* Page Header */}
            <div className="page-header">
                <div>
                    <h1 className="page-title">Order Book</h1>
                    <p className="page-subtitle">Manage wholesale orders, quantities, and bulk invoicing.</p>
                </div>
                <div className="page-actions">
                    <button className="btn btn-outline" onClick={() => {
                        const rowsWithItems = orders.filter(o => o.customer_id && Object.values(o.quantities).some(q => q > 0))
                        if (rowsWithItems.length === 0) return
                        setPrintAllOrders(rowsWithItems)
                    }}>
                        <iconify-icon icon="lucide:printer" style={{ fontSize: '16px' }}></iconify-icon>
                        Print All
                    </button>
                    <button className="btn btn-outline" onClick={async () => {
                        // Generate CSV string
                        const headers = ['Customer', ...columnSlots.filter(s => s).map(s => s.sku), 'Gross', 'Net']
                        const rows = orders.filter(o => o.customer_id).map(o => {
                            const customerName = customers.find(c => c.value === o.customer_id)?.label || ''
                            const skus = columnSlots.filter(s => s).map(s => o.quantities[s.id] || 0)
                            const gross = Object.entries(o.quantities).reduce((acc, [pid, qty]) => {
                                const p = allProducts.find(prod => prod.id == pid)
                                return acc + (p ? p.price * qty : 0)
                            }, 0)
                            const net = gross * (1 - (o.discountPercent || 0) / 100)
                            return [customerName, ...skus, gross, net]
                        })
                        const csvContent = [headers, ...rows].map(r => r.join(',')).join('\n')
                        await window.api.exportCsv(csvContent)
                    }}>
                        <iconify-icon icon="lucide:download" style={{ fontSize: '16px' }}></iconify-icon>
                        Export CSV
                    </button>
                    <button className="btn btn-primary" onClick={handleArchiveSheet}>
                        <iconify-icon icon={activeSheet ? "lucide:save" : "lucide:archive"} style={{ fontSize: '16px' }}></iconify-icon>
                        {activeSheet ? "Save Sheet" : "Process and Save"}
                    </button>
                </div>
            </div>

            {/* Table Card — auto height, no flex-1 */}
            <div className="table-card" style={{
                transition: 'all 0.4s ease-out',
                filter: processStatus === 'processing' ? 'grayscale(100%) opacity(50%)' : 'none',
                opacity: processStatus === 'sweep' ? 0 : 1,
                transform: processStatus === 'sweep' ? 'translateY(20px) scale(0.98)' : 'translateY(0)',
                pointerEvents: processStatus !== 'idle' ? 'none' : 'auto'
            }}>
                <div className="table-toolbar">
                    <div className="sheet-tabs">
                        {isMainTabOpen && (
                            <div
                                className={`sheet-tab ${activeSheet === null ? 'active' : ''}`}
                                onClick={() => setActiveSheet(null)}
                            >
                                <span>{currentSheetLabel}</span>
                                <button
                                    onClick={(e) => { e.stopPropagation(); closeSheet(null, true) }}
                                    className="sheet-tab-close"
                                >
                                    <iconify-icon icon="lucide:x" style={{ fontSize: 12 }}></iconify-icon>
                                </button>
                            </div>
                        )}
                        {openSheets.map(s => (
                            <div
                                key={s.id}
                                className={`sheet-tab ${activeSheet === s.id ? 'active' : ''}`}
                                onClick={() => setActiveSheet(s.id)}
                            >
                                <span>{s.tabLabel || `Sheet #${s.id}`}</span>
                                <button
                                    onClick={(e) => { e.stopPropagation(); closeSheet(s.id); }}
                                    className="sheet-tab-close"
                                >
                                    <iconify-icon icon="lucide:x" style={{ fontSize: 12 }}></iconify-icon>
                                </button>
                            </div>
                        ))}
                    </div>
                    <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 12 }}>
                        <input
                            type="text"
                            placeholder="Notes: For e.g. Summar Collection Baby Boy"
                            value={sheetComment}
                            onChange={e => setSheetComment(e.target.value)}
                            style={{
                                padding: '6px 12px',
                                borderRadius: '6px',
                                border: '1px solid var(--border)',
                                background: 'var(--card)',
                                color: 'var(--text-primary)',
                                fontSize: '13px',
                                width: '300px',
                                outline: 'none'
                            }}
                        />
                    </div>
                </div>

                {(!isMainTabOpen && openSheets.length === 0) ? (
                    <div style={{ padding: '36px 20px', textAlign: 'center', color: 'var(--muted-foreground)' }}>
                        <div style={{ fontSize: 14, marginBottom: 10 }}>No active sheet open.</div>
                        <button
                            className="btn btn-outline"
                            onClick={() => {
                                setIsMainTabOpen?.(true)
                                setActiveSheet(null)
                            }}
                        >
                            Add New Sheet
                        </button>
                    </div>
                ) : (
                <div className="table-container" ref={tableContainerRef} style={{ overflow: 'auto', position: 'relative' }}>
                    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                        <table className="sheet-table" style={{ tableLayout: 'fixed', width: 'max-content', minWidth: '100%', borderCollapse: 'collapse' }}>
                            <colgroup>
                                <col style={{ width: '220px' }} />
                                {columnSlots.map((_, i) => <col key={i} style={{ width: '110px' }} />)}
                                <col style={{ width: '110px' }} /> {/* gross */}
                                <col style={{ width: '90px' }} />  {/* disc */}
                                <col style={{ width: '110px' }} /> {/* net */}
                                <col style={{ width: '150px' }} /> {/* actions */}
                            </colgroup>

                            {/* ── Head ── */}
                            <thead style={{ position: 'sticky', top: 0, zIndex: 20 }}>
                                <tr>
                                    <th style={{ position: 'sticky', left: 0, zIndex: 30, background: 'var(--background)', textAlign: 'left', padding: '8px 12px' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 4 }}>
                                            <span style={{ color: 'var(--muted-foreground)', fontSize: '13px', fontWeight: 600 }}>Customer</span>
                                        </div>
                                        {columnSlots.length === 0 && (
                                            <button
                                                onClick={handleAddSlot}
                                                title="Add column"
                                                style={{
                                                    position: 'absolute',
                                                    right: -12,
                                                    top: '50%',
                                                    transform: 'translateY(-50%)',
                                                    width: 24,
                                                    height: 24,
                                                    borderRadius: '999px',
                                                    border: '1px solid var(--border)',
                                                    background: 'var(--card)',
                                                    color: 'var(--muted-foreground)',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    cursor: 'pointer',
                                                    zIndex: 40,
                                                    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.08)'
                                                }}
                                            >
                                                <iconify-icon icon="lucide:plus" style={{ fontSize: 14 }}></iconify-icon>
                                            </button>
                                        )}
                                    </th>
                                    {columnSlots.map((slot, i) => (
                                        <th key={i} style={{ textAlign: 'center', padding: '4px 6px', verticalAlign: 'middle', position: 'relative', background: 'transparent', borderTop: 'none', overflow: 'visible' }}>
                                            {slot ? (
                                                <div style={{ position: 'relative', display: 'flex', justifyContent: 'center', width: '100%', padding: '4px' }}>
                                                    {/* Card-like product info */}
                                                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', border: '1px solid var(--border)', borderRadius: '8px', background: 'var(--card)', padding: '12px 8px 8px 8px', width: '100%', minHeight: '120px' }}>
                                                        <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--foreground)' }}>
                                                            {slot.sku}
                                                        </div>
                                                        <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--muted-foreground)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px', marginTop: '4px' }}>
                                                            <span>{slot.pcs_per_pack} PCS</span>
                                                            <span style={{ fontWeight: 500 }}>{slot.dimensions}</span>
                                                        </div>
                                                        <div style={{ marginTop: 'auto', background: 'var(--secondary)', border: '1px solid var(--border)', borderRadius: '6px', padding: '6px 10px', fontSize: '13px', fontWeight: 700, color: 'var(--foreground)', width: '100%', textAlign: 'center' }}>
                                                            PKR {slot.price?.toLocaleString()}
                                                        </div>
                                                    </div>
                                                    {/* Invisible Select for reassigning */}
                                                    <div style={{ position: 'absolute', inset: 0, opacity: 0 }}>
                                                        <Select
                                                            className="dropdown-press"
                                                            value={null}
                                                            onChange={(opt) => handleSlotChange(i, opt)}
                                                            options={slotOptionsFor(i)}
                                                            menuPortalTarget={document.body}
                                                            menuPosition="fixed"
                                                            styles={{ ...slotPickerStyles, control: (b) => ({ ...b, height: '100%', cursor: 'pointer' }) }}
                                                            placeholder=""
                                                            components={{ IndicatorSeparator: () => null, DropdownIndicator: () => null }}
                                                        />
                                                    </div>
                                                    {/* ✕ remove column */}
                                                    <div style={{ position: 'absolute', top: -4, right: -4, zIndex: 2 }}>
                                                        <XBtn onClick={() => handleRemoveSlot(i)} title="Remove column" />
                                                    </div>
                                                </div>
                                            ) : (
                                                <div style={{ position: 'relative', display: 'inline-block', width: '100%' }}>
                                                    <Select
                                                        className="dropdown-press"
                                                        value={null}
                                                        onChange={(opt) => handleSlotChange(i, opt)}
                                                        options={slotOptionsFor(i)}
                                                        menuPortalTarget={document.body}
                                                        menuPosition="fixed"
                                                        styles={slotPickerStyles}
                                                        placeholder="＋"
                                                        components={{ IndicatorSeparator: () => null, DropdownIndicator: () => null }}
                                                    />
                                                    <div style={{ position: 'absolute', top: -4, right: -4, zIndex: 2 }}>
                                                        <XBtn onClick={() => handleRemoveSlot(i)} title="Remove column" />
                                                    </div>
                                                </div>
                                            )}
                                        </th>
                                    ))}

                                    <th style={{ textAlign: 'center', padding: '8px 12px', background: 'var(--background)', color: 'var(--muted-foreground)', position: 'relative', overflow: 'visible' }}>
                                        {columnSlots.length > 0 && (
                                            <button
                                                onClick={handleAddSlot}
                                                title="Add column"
                                                style={{
                                                    position: 'absolute',
                                                    left: -12,
                                                    top: '50%',
                                                    transform: 'translateY(-50%)',
                                                    width: 24,
                                                    height: 24,
                                                    borderRadius: '999px',
                                                    border: '1px solid var(--border)',
                                                    background: 'var(--card)',
                                                    color: 'var(--muted-foreground)',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    cursor: 'pointer',
                                                    zIndex: 80,
                                                    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.08)'
                                                }}
                                            >
                                                <iconify-icon icon="lucide:plus" style={{ fontSize: 14 }}></iconify-icon>
                                            </button>
                                        )}
                                        <span style={{ fontSize: '13px', fontWeight: 600 }}>Gross</span>
                                    </th>
                                    <th style={{ textAlign: 'center', background: 'var(--background)', color: 'var(--muted-foreground)' }}><span style={{ fontSize: '13px', fontWeight: 600 }}>Disc %</span></th>
                                    <th style={{ textAlign: 'center', background: 'var(--background)', color: 'var(--muted-foreground)' }}><span style={{ fontSize: '13px', fontWeight: 600 }}>Net Total</span></th>
                                    <th style={{ textAlign: 'center', background: 'var(--background)', color: 'var(--muted-foreground)' }}><span style={{ fontSize: '13px', fontWeight: 600 }}>Actions</span></th>
                                </tr>
                            </thead>

                            {/* ── Body ── */}
                            <tbody>
                                <SortableContext items={filteredOrders.map(o => o.id)} strategy={verticalListSortingStrategy}>
                                    {filteredOrders.map((order) => (
                                        <OrderRow
                                            key={order.id}
                                            order={order}
                                            columnSlots={columnSlots}
                                            customers={customers.filter(c => !usedCustomerIds.has(c.value) || c.value === order.customer_id)}
                                            handlers={stableHandlers.current}
                                            onView={(o) => {
                                                setInvoiceOrder({ order: o, autoPrint: false })
                                            }}
                                            onPrint={(o) => {
                                                setInvoiceOrder({ order: o, autoPrint: true })
                                            }}
                                            isLastRow={order.id === filteredOrders[filteredOrders.length - 1]?.id}
                                        />
                                    ))}
                                </SortableContext>
                            </tbody>

                            {/* ── Grand Total footer ── */}
                            <tfoot style={{ position: 'sticky', bottom: 0, zIndex: 20 }}>
                                <tr style={{ background: 'var(--background)', borderTop: '2px solid var(--border)' }}>
                                    <td style={{ position: 'sticky', left: 0, zIndex: 30, background: 'var(--background)', fontWeight: 700, padding: '10px 12px', color: 'var(--muted-foreground)', overflow: 'visible' }}>
                                        Grand Total
                                        {filteredOrders.length === 0 && (
                                            <button
                                                onClick={() => stableHandlers.current.onAddRow(-1)}
                                                title="Add row"
                                                style={{
                                                    position: 'absolute',
                                                    left: '50%',
                                                    bottom: -12,
                                                    transform: 'translateX(-50%)',
                                                    width: 24,
                                                    height: 24,
                                                    borderRadius: '999px',
                                                    border: '1px solid var(--border)',
                                                    background: 'var(--card)',
                                                    color: 'var(--muted-foreground)',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    cursor: 'pointer',
                                                    zIndex: 40,
                                                    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.08)'
                                                }}
                                            >
                                                <iconify-icon icon="lucide:plus" style={{ fontSize: 14 }}></iconify-icon>
                                            </button>
                                        )}
                                    </td>
                                    {columnSlots.map((slot, i) => (
                                        <td key={i} style={{ textAlign: 'center', fontWeight: 600, fontSize: '15px', color: 'var(--foreground)' }}>
                                            {slot ? (totals.slotTotals[i] || '-') : '-'}
                                        </td>
                                    ))}
                                    <td style={{ textAlign: 'center', fontWeight: 600, background: 'var(--background)', color: 'var(--muted-foreground)' }}>{fmt(totals.totalGross)}</td>
                                    <td style={{ textAlign: 'center', background: 'var(--background)', color: 'var(--muted-foreground)' }}>-</td>
                                    <td style={{ textAlign: 'center', fontWeight: 700, color: 'var(--primary)', fontSize: '15px', background: 'var(--background)' }}>{fmt(totals.totalNet)}</td>
                                    <td style={{ background: 'var(--background)' }}></td>
                                </tr>
                            </tfoot>
                        </table>
                    </DndContext>

                </div>
                )}
            </div>

            {/* Invoice Modal */}
            {invoiceOrder && (
                <InvoiceModal
                    order={invoiceOrder.order}
                    columnSlots={columnSlots}
                    autoPrint={invoiceOrder.autoPrint}
                    onClose={() => setInvoiceOrder(null)}
                />
            )}

            {/* PrintAll: renders all invoices at once, one print dialog */}
            {printAllOrders && (
                <PrintAllContainer
                    orders={printAllOrders}
                    columnSlots={columnSlots}
                    onClose={() => setPrintAllOrders(null)}
                />
            )}
            {/* Column Filter Popover */}
            {openFilter && (
                <ColumnFilterPopover
                    anchorEl={openFilter.anchorEl}
                    anchorRect={openFilter.anchorRect}
                    label={openFilter.label}
                    values={filterValues[openFilter.key] || []}
                    selected={columnFilters[openFilter.key] || []}
                    onApply={(vals) => setColumnFilter(openFilter.key, vals)}
                    onClose={() => setOpenFilter(null)}
                />
            )}
        </div>
    )
}
