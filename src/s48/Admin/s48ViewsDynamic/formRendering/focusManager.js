// Simple focus manager to focus controls by a path and programmatically switch tabs
// Path format example:
//   "tab:MainTabs=details/email" -> selects tabKey "details" on TabControl with key "MainTabs", then focuses control with key "email"
// You can chain deeper nesting with additional segments separated by '/'

// Map of scope -> Map of tabControlKey -> { selectTab: (tabKey) => void, tabKeys?: string[] }
const tabRegistrations = new Map()

const scopeKey = scope => {
  if (!scope) return '__global__'
  if (typeof scope === 'object') {
    if (scope.winId) return `win:${String(scope.winId)}`
    if (scope.obId) return `ob:${String(scope.obId)}`
  }
  return String(scope)
}

// Lightweight runtime debug toggle. Enable in dev console: window.__s48FocusDebug = true
const dbg = (...args) => {
  try {
    if (typeof window !== 'undefined' && window.__s48FocusDebug) {
      // eslint-disable-next-line no-console
      console.log('[FocusMgr]', ...args)
    }
  } catch (_) {}
}

// registerTabControl(key, fn) or registerTabControl(key, { selectTab, tabKeys })
// scope can be a string or an object { winId?, obId? }
export const registerTabControl = (tabControlKey, selectTabOrConfig, scope) => {
  if (!tabControlKey) return () => {}
  let entry = null
  if (typeof selectTabOrConfig === 'function') {
    entry = { selectTab: selectTabOrConfig }
  } else if (selectTabOrConfig && typeof selectTabOrConfig.selectTab === 'function') {
    entry = { selectTab: selectTabOrConfig.selectTab, tabKeys: selectTabOrConfig.tabKeys || [] }
  }
  if (!entry) return () => {}
  const sk = scopeKey(scope)
  let scopeMap = tabRegistrations.get(sk)
  if (!scopeMap) {
    scopeMap = new Map()
    tabRegistrations.set(sk, scopeMap)
  }
  scopeMap.set(tabControlKey, entry)
  dbg('registerTabControl', { tabControlKey, scope: sk, tabKeys: entry.tabKeys })
  return () => {
    const m = tabRegistrations.get(sk)
    m?.delete(tabControlKey)
    if (m && m.size === 0) tabRegistrations.delete(sk)
  }
}

export const selectTab = (tabControlKey, tabKey, scope) => {
  const entry = tabRegistrations.get(scopeKey(scope))?.get(tabControlKey)
  if (entry?.selectTab) {
    dbg('selectTab', { tabControlKey, tabKey, scope: scopeKey(scope) })
    entry.selectTab(tabKey)
  } else {
    dbg('selectTab-miss', { tabControlKey, tabKey, scope: scopeKey(scope) })
  }
}

// Utility to parse a focus path into actions
// Returns { obId?: string, tabSegments: Array<{tabControlKey, tabKey}>, controlKey: string }
export const parseFocusPath = path => {
  const result = { winId: undefined, obId: undefined, tabSegments: [], controlKey: null }
  if (!path || typeof path !== 'string') return result
  const segments = path.split('/').filter(Boolean)
  for (const seg of segments) {
    if (seg.startsWith('win:')) {
      result.winId = seg.slice(4)
      continue
    }
    if (seg.startsWith('ob:')) {
      // Format: ob:<obId>
      result.obId = seg.slice(3)
      continue
    }
    if (seg.startsWith('tab:')) {
      // Format: tab:<tabControlKey>=<tabKey>
      const body = seg.slice(4)
      const [tabControlKey, tabKey] = body.split('=')
      if (tabControlKey && tabKey) {
        result.tabSegments.push({ tabControlKey, tabKey })
      }
    } else {
      // treat as the final control key (last non-tab wins)
      result.controlKey = seg
    }
  }
  return result
}

// Determine if an element is effectively hidden (display:none or zero rects)
const isHiddenElement = el => {
  if (!el) return true
  const style = window.getComputedStyle(el)
  if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') return true
  const rects = el.getClientRects?.()
  return !rects || rects.length === 0
}

// Try to locate the DOM node for a control by key and focus an input within it
const focusDomForControlKey = (controlKey, { winId, obId, scroll = true, highlight = true } = {}) => {
  if (!controlKey) return false
  let container = null
  // Prefer scoping strictly by winId OR obId; do NOT cross-fallback when scoped
  if (winId) {
    const winSel = `[data-win-id="${CSS.escape(String(winId))}"][data-control-key="${CSS.escape(
      controlKey
    )}"] , [data-win-id="${CSS.escape(String(winId))}"] [data-control-key="${CSS.escape(controlKey)}"]`
    container = document.querySelector(winSel)
    dbg('queryByWin', { winId, controlKey, found: Boolean(container) })
  } else if (obId) {
    const obSel = `[data-ob-id="${CSS.escape(String(obId))}"][data-control-key="${CSS.escape(
      controlKey
    )}"] , [data-ob-id="${CSS.escape(String(obId))}"] [data-control-key="${CSS.escape(controlKey)}"]`
    container = document.querySelector(obSel)
    dbg('queryByOb', { obId, controlKey, found: Boolean(container) })
  } else {
    // Only when no scope is provided should we consider a global lookup
    container = document.querySelector(`[data-control-key="${CSS.escape(controlKey)}"]`)
    dbg('queryGlobal', { controlKey, found: Boolean(container) })
  }
  if (!container) return false

  // If the container is in a hidden tab, switch that tab within the same scope
  if (isHiddenElement(container)) {
    const tabAncestor = container.closest('[data-tab-control-key][data-tab-key]')
    if (tabAncestor) {
      const tabControlKey = tabAncestor.getAttribute('data-tab-control-key')
      const tabKey = tabAncestor.getAttribute('data-tab-key')
      // Use the provided scope preferentially (more deterministic than DOM walk)
      const scope = winId ? { winId } : obId ? { obId } : undefined
      if (tabControlKey && tabKey) {
        dbg('hiddenInTabSwitch', { tabControlKey, tabKey, scope: scopeKey(scope) })
        selectTab(tabControlKey, tabKey, scope)
      }
    }
  }

  if (scroll) {
    try {
      container.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' })
    } catch {}
  }

  // Find focusable element inside
  const focusable = container.querySelector(
    'input, textarea, select, [contenteditable="true"], [tabindex]:not([tabindex="-1"])'
  )
  const target = focusable || container
  try {
    target.focus({ preventScroll: true })
  } catch {}

  if (highlight) {
    const originalOutline = container.style.outline
    container.style.outline = '2px solid var(--mui-palette-primary-main, #1976d2)'
    container.style.outlineOffset = '2px'
    setTimeout(() => {
      container.style.outline = originalOutline
    }, 1200)
  }
  return true
}

// Try each registered tab control's tabs to find and focus the control by key
const tryFocusAcrossTabs = async (controlKey, opts = {}) => {
  // For each tab control in this obId scope, iterate known tab keys and test
  const scope = opts?.winId ? { winId: opts.winId } : opts?.obId ? { obId: opts.obId } : undefined
  const sk = scopeKey(scope)
  const scopeMap = tabRegistrations.get(sk)
  dbg('tryAcrossTabs', { controlKey, scope: sk, hasScopeMap: Boolean(scopeMap) })
  if (!scopeMap) return false
  const entries = Array.from(scopeMap.entries())
  for (const [tabControlKey, entry] of entries) {
    const keys = Array.isArray(entry.tabKeys) ? entry.tabKeys : []
    for (const tabKey of keys) {
      dbg('tryTab', { tabControlKey, tabKey, scope: sk })
      // Ensure selection happens within the same scope for safety and consistent logs
      selectTab(tabControlKey, tabKey, scope)
      // wait for render
      // eslint-disable-next-line no-await-in-loop
      await new Promise(r => setTimeout(r, 40))
      if (focusDomForControlKey(controlKey, opts)) {
        dbg('tryAcrossTabsSuccess', {
          derivedPath: `${
            opts?.winId ? `win:${opts.winId}` : opts?.obId ? `ob:${opts.obId}` : ''
          }/tab:${tabControlKey}=${tabKey}/${controlKey}`
        })
        return true
      }
    }
  }
  return false
}

// Public API to focus a control by path.
// Example: focusControl('tab:MainTabs=details/email')
export const focusControl = async (path, opts = {}) => {
  const { winId, obId, tabSegments, controlKey } = parseFocusPath(path)
  dbg('focusControl', { path, parsed: { winId, obId, tabSegments, controlKey } })
  // Ensure tabs are selected in order
  for (const { tabControlKey, tabKey } of tabSegments) {
    selectTab(tabControlKey, tabKey, winId ? { winId } : { obId })
    // wait a tick for UI to update
    // eslint-disable-next-line no-await-in-loop
    await new Promise(r => setTimeout(r, 30))
  }

  // Try to focus immediately, retry briefly if not found yet
  const start = performance.now()
  while (performance.now() - start < 600) {
    if (focusDomForControlKey(controlKey, { ...opts, winId, obId })) return true
    // eslint-disable-next-line no-await-in-loop
    await new Promise(r => setTimeout(r, 50))
  }
  // Fallback: if path had no explicit tab segments, try across tabs
  if (!tabSegments || tabSegments.length === 0) {
    if (await tryFocusAcrossTabs(controlKey, { ...opts, winId, obId })) return true
  }
  return false
}

// Optional convenience: attach to window for manual debugging
export const exposeFocusToWindow = () => {
  if (typeof window !== 'undefined') {
    window.__s48FocusControl = focusControl
  }
}

export default {
  registerTabControl,
  selectTab,
  parseFocusPath,
  focusControl,
  exposeFocusToWindow
}
