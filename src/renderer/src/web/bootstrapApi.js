import { createMockApi } from './mockApi'

export function ensureApiBridge() {
  if (typeof window === 'undefined') return
  if (window.api) return
  window.api = createMockApi()
}
