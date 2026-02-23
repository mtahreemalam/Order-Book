const STORAGE_KEY = 'orderbook_web_preview_state_v1'
const SUPPORT_PIN_HASH = 'd540bb71097dd07c7d1d6dd4e1b324c52ae6fdd6cb71f09da35f7beaebe20984'

const defaultSettings = {
  theme: 'light',
  company_name: 'Gloax Solutions',
  company_logo: '',
  company_icon: '',
  invoice_design: 'Standard',
  company_address: '',
  company_phone: '',
  company_gst: '',
  currency: 'PKR',
  tax_percent: '0',
  payment_terms: 'Due on receipt',
  user_pin_hash: ''
}

function nowIso() {
  return new Date().toISOString()
}

function seedState() {
  const products = [
    { id: 1, sku: 'AB-1', price: 120, pcs_per_pack: 9, dimensions: '162 x 9' },
    { id: 2, sku: 'AB-2', price: 550, pcs_per_pack: 9, dimensions: '132 x 9' },
    { id: 3, sku: 'AB-3', price: 320, pcs_per_pack: 9, dimensions: '166 x 9' },
    { id: 4, sku: 'AB-4', price: 500, pcs_per_pack: 6, dimensions: '206 x 6' },
    { id: 5, sku: 'AB-5', price: 120, pcs_per_pack: 6, dimensions: '205 x 6' },
    { id: 6, sku: 'AB-6', price: 500, pcs_per_pack: 9, dimensions: '145 x 9' }
  ]

  const customers = [
    { id: 1, name: 'Mr A', address: '123 Alpha St', phone: '555-0101', email: '' },
    { id: 2, name: 'Mr B', address: '456 Beta Ave', phone: '555-0102', email: '' },
    { id: 3, name: 'Mr C', address: '789 Gamma Rd', phone: '555-0103', email: '' },
    { id: 4, name: 'Mr D', address: '101 Delta Ln', phone: '555-0104', email: '' }
  ]

  const activeOrders = [
    {
      id: 1,
      customer_id: 1,
      customer: 'Mr A',
      customer_phone: '555-0101',
      customer_address: '123 Alpha St',
      customer_email: '',
      date: nowIso(),
      status: 'Pending',
      sort_index: 0,
      quantities: { 1: 2, 2: 1, 4: 1 },
      discountPercent: 8
    },
    {
      id: 2,
      customer_id: 2,
      customer: 'Mr B',
      customer_phone: '555-0102',
      customer_address: '456 Beta Ave',
      customer_email: '',
      date: nowIso(),
      status: 'Pending',
      sort_index: 1,
      quantities: { 3: 2, 5: 3 },
      discountPercent: 5
    }
  ]

  return {
    counters: { customer: 5, product: 7, order: 3, sheet: 1 },
    settings: { ...defaultSettings },
    customers,
    products,
    activeOrders,
    archivedSheets: []
  }
}

function loadState() {
  const raw = sessionStorage.getItem(STORAGE_KEY)
  if (!raw) {
    const seeded = seedState()
    saveState(seeded)
    return seeded
  }
  try {
    const parsed = JSON.parse(raw)
    return {
      ...seedState(),
      ...parsed,
      settings: { ...defaultSettings, ...(parsed.settings || {}) }
    }
  } catch {
    const seeded = seedState()
    saveState(seeded)
    return seeded
  }
}

function saveState(state) {
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state))
}

async function sha256(value) {
  const enc = new TextEncoder().encode(String(value || ''))
  const digest = await crypto.subtle.digest('SHA-256', enc)
  return Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, '0')).join('')
}

function productMap(state) {
  const map = {}
  state.products.forEach(p => { map[p.id] = p })
  return map
}

function buildSheetSummary(sheet, pMap) {
  let totalGross = 0
  let totalNet = 0
  sheet.orders.forEach(o => {
    const disc = Number(o.discountPercent || 0)
    Object.entries(o.quantities || {}).forEach(([pid, q]) => {
      const qty = Number(q || 0)
      if (!qty) return
      const p = pMap[Number(pid)]
      const gross = qty * Number(p?.price || 0)
      totalGross += gross
      totalNet += gross * (1 - disc / 100)
    })
  })
  return { totalGross, totalNet, orderCount: sheet.orders.length }
}

function normalizeOrder(order, idx, customerRef) {
  const customer = customerRef.find(c => c.id === order.customer_id)
  return {
    id: order.id,
    customer_id: order.customer_id,
    customer: customer?.name || order.customer || 'Unknown',
    customer_phone: customer?.phone || '',
    customer_address: customer?.address || '',
    customer_email: customer?.email || '',
    date: order.date || nowIso(),
    status: order.status || 'Pending',
    sort_index: idx,
    quantities: { ...(order.quantities || {}) },
    discountPercent: Number(order.discountPercent || 0)
  }
}

export function createMockApi() {
  return {
    async getAppMeta() {
      return { success: true, version: import.meta.env.VITE_APP_VERSION || 'preview', productName: 'Gloax OrderBook' }
    },

    async getAuthStatus() {
      const state = loadState()
      return { success: true, hasUserPin: Boolean(state.settings.user_pin_hash) }
    },

    async verifyUserPin(pin) {
      const state = loadState()
      const h = await sha256(pin)
      if (state.settings.user_pin_hash && h === state.settings.user_pin_hash) return { success: true, role: 'user' }
      return { success: false, error: 'Invalid PIN' }
    },

    async verifySupportPin(pin) {
      const h = await sha256(pin)
      if (h === SUPPORT_PIN_HASH) return { success: true, role: 'admin' }
      return { success: false, error: 'Invalid support PIN' }
    },

    async setUserPin(currentPin, newPin) {
      const state = loadState()
      if (state.settings.user_pin_hash) {
        const cur = await sha256(currentPin)
        if (cur !== state.settings.user_pin_hash) {
          return { success: false, error: 'Current PIN is incorrect' }
        }
      }
      state.settings.user_pin_hash = await sha256(newPin)
      saveState(state)
      return { success: true }
    },

    async getSettings() {
      const state = loadState()
      return { success: true, settings: { ...state.settings } }
    },

    async saveSettings(newSettings) {
      const state = loadState()
      state.settings = { ...state.settings, ...newSettings }
      saveState(state)
      return { success: true }
    },

    async getCustomers() {
      const state = loadState()
      const customers = [...state.customers].sort((a, b) => a.name.localeCompare(b.name))
      return { success: true, customers }
    },

    async saveCustomer(customer) {
      const state = loadState()
      const name = String(customer.name || '').trim()
      const exists = state.customers.find(c => c.name.trim().toLowerCase() === name.toLowerCase() && Number(c.id) !== Number(customer.id || 0))
      if (exists) return { success: false, error: 'Customer name already exists' }

      if (customer.id) {
        state.customers = state.customers.map(c => (c.id === customer.id ? { ...c, ...customer, name } : c))
      } else {
        const row = { id: state.counters.customer++, name, phone: customer.phone || '', address: customer.address || '', email: customer.email || '' }
        state.customers.push(row)
      }
      saveState(state)
      return { success: true }
    },

    async deleteCustomer(id) {
      const state = loadState()
      const usedInActive = state.activeOrders.some(o => o.customer_id === id)
      const usedInHistory = state.archivedSheets.some(s => s.orders.some(o => o.customer_id === id))
      if (usedInActive || usedInHistory) return { success: false, error: 'Customer Exists in Order book/Order History' }
      state.customers = state.customers.filter(c => c.id !== id)
      saveState(state)
      return { success: true }
    },

    async getProducts() {
      const state = loadState()
      const products = [...state.products].sort((a, b) => a.sku.localeCompare(b.sku))
      return { success: true, products }
    },

    async saveProduct(product) {
      const state = loadState()
      const sku = String(product.sku || '').trim()
      const exists = state.products.find(p => p.sku.trim().toLowerCase() === sku.toLowerCase() && Number(p.id) !== Number(product.id || 0))
      if (exists) return { success: false, error: 'SKU already exists' }

      if (product.id) {
        state.products = state.products.map(p => (p.id === product.id ? { ...p, ...product, sku } : p))
      } else {
        state.products.push({ id: state.counters.product++, sku, price: Number(product.price || 0), pcs_per_pack: Number(product.pcs_per_pack || 0), dimensions: product.dimensions || '' })
      }
      saveState(state)
      return { success: true }
    },

    async deleteProduct(id) {
      const state = loadState()
      const usedInActive = state.activeOrders.some(o => Number(o.quantities?.[id] || 0) > 0)
      const usedInHistory = state.archivedSheets.some(s => s.orders.some(o => Number(o.quantities?.[id] || 0) > 0))
      if (usedInActive || usedInHistory) return { success: false, error: 'SKU Exists in Order book/Order History' }
      state.products = state.products.filter(p => p.id !== id)
      saveState(state)
      return { success: true }
    },

    async getOrders() {
      const state = loadState()
      const orders = [...state.activeOrders]
        .sort((a, b) => a.sort_index - b.sort_index)
        .map((o, idx) => normalizeOrder(o, idx, state.customers))
      return { success: true, products: state.products, orders }
    },

    async saveOrderSheet(ordersData) {
      const state = loadState()
      const normalized = (ordersData || [])
        .filter(o => o.customer_id)
        .map((o, idx) => {
          const id = typeof o.id === 'number' ? o.id : state.counters.order++
          return normalizeOrder({ ...o, id }, idx, state.customers)
        })
      state.activeOrders = normalized
      saveState(state)
      return { success: true }
    },

    async saveArchivedSheet(sheetId, ordersData, comment) {
      const state = loadState()
      const sheet = state.archivedSheets.find(s => s.id === sheetId)
      if (!sheet) return { success: false, error: 'Sheet not found' }
      sheet.orders = (ordersData || []).map((o, idx) => {
        const id = typeof o.id === 'number' ? o.id : state.counters.order++
        return normalizeOrder({ ...o, id }, idx, state.customers)
      })
      sheet.notes = comment || ''
      saveState(state)
      return { success: true }
    },

    async processSheet(comment) {
      const state = loadState()
      const active = state.activeOrders.filter(o => o.customer_id)
      if (active.length === 0) return { success: false, error: 'No active orders to process.' }
      const sheetId = state.counters.sheet++
      state.archivedSheets.unshift({ id: sheetId, archived_date: nowIso(), notes: comment || '', orders: active })
      state.activeOrders = []
      saveState(state)
      return { success: true, sheetId }
    },

    async getOrderSheets() {
      const state = loadState()
      const pMap = productMap(state)
      const sheets = state.archivedSheets.map(s => {
        const summary = buildSheetSummary(s, pMap)
        return {
          id: s.id,
          archived_date: s.archived_date,
          notes: s.notes,
          orderCount: summary.orderCount,
          totalGross: summary.totalGross,
          totalNet: summary.totalNet
        }
      })
      return { success: true, sheets }
    },

    async getSheetOrders(sheetId) {
      const state = loadState()
      const sheet = state.archivedSheets.find(s => s.id === sheetId)
      if (!sheet) return { success: false, error: 'Sheet not found' }
      const orders = sheet.orders.map((o, idx) => normalizeOrder(o, idx, state.customers))
      return { success: true, orders, products: state.products }
    },

    async getHistoricalOrders() {
      const state = loadState()
      const pMap = productMap(state)
      const orders = []
      state.archivedSheets.forEach(s => {
        s.orders.forEach(o => {
          const items = Object.entries(o.quantities || {})
            .filter(([, q]) => Number(q || 0) > 0)
            .map(([pid, q]) => {
              const product = pMap[Number(pid)]
              const qty = Number(q || 0)
              const gross = qty * Number(product?.price || 0)
              const disc = Number(o.discountPercent || 0)
              const net = gross * (1 - disc / 100)
              return { product_code: product?.sku || `P-${pid}`, quantity: qty, gross_amount: gross, net_amount: net }
            })
          orders.push({
            id: o.id,
            customer: o.customer,
            date: o.date,
            totalGross: items.reduce((s1, i) => s1 + i.gross_amount, 0),
            totalNet: items.reduce((s1, i) => s1 + i.net_amount, 0),
            items
          })
        })
      })
      orders.sort((a, b) => Number(b.id) - Number(a.id))
      return { success: true, orders }
    },

    async updateRowOrder(orderIds) {
      const state = loadState()
      const byId = new Map(state.activeOrders.map(o => [o.id, o]))
      const ordered = []
      ;(orderIds || []).forEach(id => {
        if (byId.has(id)) ordered.push(byId.get(id))
      })
      state.activeOrders.forEach(o => {
        if (!ordered.find(x => x.id === o.id)) ordered.push(o)
      })
      state.activeOrders = ordered.map((o, idx) => ({ ...o, sort_index: idx }))
      saveState(state)
      return { success: true }
    },

    async softDeleteOrder(orderId) {
      const state = loadState()
      state.activeOrders = state.activeOrders.filter(o => o.id !== orderId)
      saveState(state)
      return { success: true }
    },

    async wipeColumnQuantities(productId) {
      const state = loadState()
      state.activeOrders = state.activeOrders.map(o => {
        const next = { ...(o.quantities || {}) }
        delete next[productId]
        return { ...o, quantities: next }
      })
      saveState(state)
      return { success: true }
    },

    async archiveSheet() {
      return { success: true }
    },

    async viewInvoice() {
      return { success: true }
    },

    async printAll() {
      window.print()
      return { success: true }
    },

    async printPage() {
      window.print()
      return { success: true }
    },

    async exportCsv(csvContent) {
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `order-book-${new Date().toISOString().slice(0, 10)}.csv`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
      return { success: true }
    }
  }
}
