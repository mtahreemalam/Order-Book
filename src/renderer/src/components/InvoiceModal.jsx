import React, { useEffect, useRef } from 'react'
import { useSettings } from '../context/SettingsContext'

const fmtMoney = (currency, v) => `${currency || 'PKR'} ${Number(v || 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}`
const fmtDate = (iso) => new Date(iso).toLocaleDateString('en-PK', { year: 'numeric', month: 'long', day: 'numeric' })

// ── Shared: build line items from an order + columnSlots ─────────────────────
function buildLineItems(order, columnSlots) {
    return columnSlots
        .filter(slot => slot && (order.quantities[slot.id] || 0) > 0)
        .map(slot => {
            const qty = order.quantities[slot.id] || 0
            const unitPrice = slot.price
            const gross = qty * unitPrice
            const disc = order.discountPercent || 0
            const net = gross * (1 - disc / 100)
            return { sku: slot.sku, dimensions: slot.dimensions, pcs: slot.pcs_per_pack, qty, unitPrice, gross, disc, net }
        })
}

// ── InvoicePage: pure printable body for one order ───────────────────────────
function InvoicePage({ order, columnSlots, style = {} }) {
    const { settings } = useSettings()
    return <InvoiceContent order={order} columnSlots={columnSlots} settings={settings} style={style} />
}

function InvoiceContent({ order, columnSlots, settings, style = {} }) {
    const lineItems = buildLineItems(order, columnSlots)
    const totalGross = lineItems.reduce((s, i) => s + i.gross, 0)
    const subtotal = lineItems.reduce((s, i) => s + i.net, 0)
    const disc = order.discountPercent || 0
    const currency = settings.currency || 'PKR'
    const taxPercent = Math.max(0, parseFloat(settings.tax_percent || '0') || 0)
    const taxAmount = subtotal * (taxPercent / 100)
    const grandTotal = subtotal + taxAmount
    const design = (settings.invoice_design || 'Standard').toLowerCase()
    const isCompact = design === 'compact'
    const isDetailed = design === 'detailed'
    const invoiceNo = `INV-${new Date(order.date || new Date().toISOString()).getFullYear()}-${String(order.id || 0).padStart(5, '0')}`

    return (
        <div className={`invoice-body invoice-design-${design}`} style={style}>
            <div className="invoice-top">
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                    {settings.company_logo && (
                        <img src={settings.company_logo} alt="Logo" style={{ height: '48px', objectFit: 'contain' }} />
                    )}
                    <div>
                        <div className="invoice-company-name">{settings.company_name || 'AcmeERP'}</div>
                        <div className="invoice-company-sub">Seller Details</div>
                        {settings.company_phone && <div className="invoice-meta">Phone: {settings.company_phone}</div>}
                        {settings.company_address && <div className="invoice-meta">Address: {settings.company_address}</div>}
                        {settings.company_gst && <div className="invoice-meta">GST: {settings.company_gst}</div>}
                    </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                    <div className="invoice-label">INVOICE</div>
                    <div className="invoice-meta">Unique Invoice #: {invoiceNo}</div>
                    <div className="invoice-meta">Date: {fmtDate(order.date || new Date().toISOString())}</div>
                    <div className="invoice-meta">Currency: {currency}</div>
                </div>
            </div>

            <div className="invoice-bill-to">
                <div className="invoice-section-title">Customer Details</div>
                <div className="invoice-customer-name">{order.customer || '—'}</div>
                {isDetailed && order.customer_phone && <div className="invoice-meta">Phone: {order.customer_phone}</div>}
                {isDetailed && order.customer_address && <div className="invoice-meta">Address: {order.customer_address}</div>}
                {isDetailed && order.customer_email && <div className="invoice-meta">Email: {order.customer_email}</div>}
            </div>

            <table className="invoice-table">
                <thead>
                    <tr>
                        <th style={{ textAlign: 'left' }}>Line Items</th>
                        {!isCompact && <th style={{ textAlign: 'left' }}>Dimensions</th>}
                        {!isCompact && <th style={{ textAlign: 'center' }}>Pcs/Pack</th>}
                        <th style={{ textAlign: 'center' }}>Qty</th>
                        <th style={{ textAlign: 'right' }}>Unit Price</th>
                        <th style={{ textAlign: 'right' }}>{isCompact ? 'Amount' : 'Gross'}</th>
                    </tr>
                </thead>
                <tbody>
                    {lineItems.length === 0 ? (
                        <tr><td colSpan={isCompact ? 4 : 6} style={{ textAlign: 'center', padding: '16px', color: '#94a3b8' }}>No items ordered</td></tr>
                    ) : lineItems.map((item, i) => (
                        <tr key={i}>
                            <td style={{ fontWeight: 600, color: 'var(--primary)' }}>{item.sku}</td>
                            {!isCompact && <td style={{ color: '#64748b' }}>{item.dimensions || '—'}</td>}
                            {!isCompact && <td style={{ textAlign: 'center' }}>{item.pcs}</td>}
                            <td style={{ textAlign: 'center', fontWeight: 600 }}>{item.qty}</td>
                            <td style={{ textAlign: 'right' }}>{fmtMoney(currency, item.unitPrice)}</td>
                            <td style={{ textAlign: 'right' }}>{fmtMoney(currency, item.gross)}</td>
                        </tr>
                    ))}
                </tbody>
            </table>

            <div className="invoice-totals">
                <div className="invoice-totals-row"><span>SubTotal</span><span>{fmtMoney(currency, totalGross)}</span></div>
                {disc > 0 && (
                    <div className="invoice-totals-row">
                        <span>Discount ({disc}%)</span>
                        <span style={{ color: '#ef4444' }}>- {fmtMoney(currency, totalGross - subtotal)}</span>
                    </div>
                )}
                <div className="invoice-totals-row"><span>Tax {taxPercent > 0 ? `(${taxPercent}%)` : ''}</span><span>{fmtMoney(currency, taxAmount)}</span></div>
                <div className="invoice-totals-row invoice-totals-net"><span>Grand Total</span><span>{fmtMoney(currency, grandTotal)}</span></div>
                {!isCompact && <div className="invoice-totals-row"><span>Payment Terms</span><span>{settings.payment_terms || 'Due on receipt'}</span></div>}
            </div>
            {isCompact && (
                <div className="invoice-meta" style={{ marginTop: 8, textAlign: 'right' }}>
                    Payment Terms: {settings.payment_terms || 'Due on receipt'}
                </div>
            )}
            <div className="invoice-footer">Thank you for your business.</div>
        </div>
    )
}

// ── PrintAllContainer: renders ALL invoices in one hidden div, fires one print ─
export function PrintAllContainer({ orders, columnSlots, onClose }) {
    const didPrint = useRef(false)

    useEffect(() => {
        if (didPrint.current) return
        didPrint.current = true
        setTimeout(async () => {
            await window.api.printPage()
            onClose()
        }, 300)
    }, [onClose])

    return (
        <>
            {/* Hidden off-screen container visible only during print */}
            <div className="print-all-container">
                {orders.map((order, idx) => (
                    <div
                        key={order.id}
                        style={{ pageBreakAfter: idx < orders.length - 1 ? 'always' : 'auto' }}
                    >
                        <InvoicePage order={order} columnSlots={columnSlots} />
                    </div>
                ))}
            </div>

            <style>{`
                .print-all-container {
                    position: fixed; top: 0; left: 0; width: 100%; height: 100%;
                    background: white; z-index: 99999;
                    opacity: 0; pointer-events: none;
                    overflow: visible;
                }
                @media print {
                    body > * { display: none !important; }
                    .print-all-container {
                        display: block !important;
                        opacity: 1 !important;
                        position: fixed !important;
                        top: 0; left: 0; width: 100%; height: auto;
                        overflow: visible !important;
                    }
                    .invoice-modal { display: none !important; }
                    .invoice-overlay { display: none !important; }
                    .invoice-body { padding: 32px !important; }
                }
                ${invoiceStyles}
            `}</style>
        </>
    )
}

// ── Shared CSS string ─────────────────────────────────────────────────────────
const invoiceStyles = `
    .invoice-overlay {
        position: fixed; inset: 0; background: rgba(0,0,0,0.3); z-index: 1000;
        display: flex; align-items: center; justify-content: center;
        padding: 24px;
    }
    .invoice-modal {
        background: var(--card);
        border-radius: var(--radius-lg);
        box-shadow: 0 8px 40px rgba(0, 0, 0, 0.08), 0 1px 3px rgba(0, 0, 0, 0.03);
        width: 100%;
        max-width: 960px;
        max-height: 92vh;
        display: flex; flex-direction: column; overflow: hidden;
    }
    .invoice-modal-header {
        display: flex; align-items: center; justify-content: space-between;
        padding: 16px 20px; border-bottom: 1px solid var(--border);
        background: var(--card);
    }
    .invoice-body {
        padding: 40px 48px 32px;
        overflow-y: auto;
        flex: 1;
        background: var(--card);
        color: var(--card-foreground);
    }
    .invoice-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; }
    .invoice-company-name { font-size: 20px; font-weight: 700; color: var(--foreground); }
    .invoice-company-sub { font-size: 13px; color: var(--muted-foreground); margin-top: 2px; }
    .invoice-label { font-size: 24px; font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase; color: var(--primary); }
    .invoice-meta { font-size: 12px; color: var(--muted-foreground); margin-top: 4px; }
    .invoice-bill-to {
        margin-bottom: 20px;
        padding: 16px 20px;
        background: var(--secondary);
        border-radius: var(--radius-md);
    }
    .invoice-section-title {
        font-size: 12px;
        text-transform: uppercase;
        letter-spacing: 0.08em;
        color: var(--muted-foreground);
        font-weight: 600;
        margin-bottom: 6px;
    }
    .invoice-customer-name { font-size: 15px; font-weight: 600; color: var(--foreground); }
    .invoice-table { width: 100%; border-collapse: collapse; margin-bottom: 24px; }
    .invoice-table th {
        font-size: 12px;
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.06em;
        color: var(--muted-foreground);
        padding: 10px 0;
        border-bottom: 1px solid var(--border);
        background: transparent;
    }
    .invoice-table td {
        padding: 10px 0;
        border-bottom: 1px solid var(--border);
        font-size: 13px;
        color: var(--foreground);
    }
    .invoice-table tr:last-child td { border-bottom: none; }
    .invoice-totals { margin-left: auto; width: 320px; display: flex; flex-direction: column; gap: 8px; }
    .invoice-totals-row {
        display: flex;
        justify-content: space-between;
        font-size: 13px;
        color: var(--muted-foreground);
        border-bottom: 1px solid var(--border);
        padding: 6px 0;
    }
    .invoice-totals-row > span:last-child { font-weight: 600; color: var(--foreground); }
    .invoice-totals-net {
        border-top: 1px solid var(--border);
        margin-top: 4px;
        padding-top: 8px;
        font-size: 16px;
        font-weight: 700;
        color: var(--primary);
    }
    .invoice-totals-net > span:last-child { font-size: 18px; color: var(--primary); }
    .invoice-footer { text-align: center; font-size: 12px; color: var(--muted-foreground); margin-top: 32px; padding-top: 16px; border-top: 1px solid var(--border); }
`

// ── InvoiceModal: single invoice with View/Print UI ───────────────────────────
export default function InvoiceModal({ order, columnSlots, onClose, autoPrint = false }) {
    const printRef = useRef(null)
    const didPrint = useRef(false)
    const { settings } = useSettings()

    useEffect(() => {
        if (autoPrint && !didPrint.current) {
            didPrint.current = true
            setTimeout(async () => {
                await window.api.printPage()
                onClose()
            }, 300)
        }
    }, [autoPrint, onClose])

    if (!order) return null

    return (
        <>
            <div
                className="invoice-overlay"
                onClick={onClose}
                style={autoPrint ? { opacity: 0, pointerEvents: 'none' } : undefined}
            >
                <div className="invoice-modal" ref={printRef} onClick={e => e.stopPropagation()}>
                    <div className="invoice-modal-header no-print">
                        <h2 style={{ margin: 0, fontSize: '16px', fontWeight: 600 }}>Invoice Preview</h2>
                        <div style={{ display: 'flex', gap: '8px' }}>
                            <button className="btn btn-primary" onClick={() => window.api.printPage()} style={{ gap: '6px' }}>
                                <iconify-icon icon="lucide:printer" style={{ fontSize: '15px' }}></iconify-icon>
                                Print
                            </button>
                            <button className="btn btn-outline" onClick={onClose}>Close</button>
                        </div>
                    </div>

                    <InvoiceContent order={order} columnSlots={columnSlots} settings={settings} />
                </div>
            </div>

            <style>{`
                @media print {
                    body > * { display: none !important; }
                    .invoice-overlay { position: fixed !important; top: 0; left: 0; width: 100%; height: 100%; display: block !important; background: white; z-index: 99999; }
                    .invoice-modal { box-shadow: none !important; border: none !important; max-height: none !important; overflow: visible !important; width: 100% !important; max-width: none !important; }
                    .no-print { display: none !important; }
                    .invoice-body { padding: 32px !important; }
                }
                ${invoiceStyles}
            `}</style>
        </>
    )
}

