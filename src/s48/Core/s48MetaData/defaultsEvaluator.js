// Utilities to compute and apply metadata-driven defaults on object creation
import { parseTemplate } from 'src/s48/Utilities/templateStringParser'

// Control types that do not represent persisted data and should not produce defaults
const NON_DATA_CONTROL_TYPES = new Set([
  'TYPO',
  'CARD',
  'BOX',
  'ACCORDION',
  'TAB',
  'TABS',
  'ROW',
  'COLUMNS',
  'DIVIDER',
  'SPACER',
  'BUTTONROW',
  'INPUT_LAYOUT'
])

// Recursively walk controls to collect entries with default/defaultExpr
const collectDefaultEntries = (nodes, out = []) => {
  if (!Array.isArray(nodes)) return out
  for (const node of nodes) {
    if (!node || typeof node !== 'object') continue
    // If this node has nested controls or tabs, recurse
    if (Array.isArray(node.controls)) collectDefaultEntries(node.controls, out)
    if (Array.isArray(node.tabs)) collectDefaultEntries(node.tabs, out)

    // Collect if there's a key and either default or defaultExpr is present
    if (
      node.key &&
      (node.default !== undefined || node.defaultExpr !== undefined) &&
      // Skip non-data/display/layout controls (e.g., TYPO like columninfo)
      !NON_DATA_CONTROL_TYPES.has(String(node.type || '').toUpperCase())
    ) {
      out.push({ key: node.key, type: node.type, defaultVal: node.default, defaultExpr: node.defaultExpr })
    }
  }
  return out
}

// Resolve strings with ${...} via parseTemplate; for arrays/objects walk deep
const resolveDeepTemplates = (value, ctx) => {
  if (typeof value === 'string') {
    return value.includes('${') ? parseTemplate(value, ctx) : value
  }
  if (Array.isArray(value)) {
    return value.map(v => resolveDeepTemplates(v, ctx))
  }
  if (value && typeof value === 'object') {
    const out = {}
    for (const [k, v] of Object.entries(value)) {
      out[k] = resolveDeepTemplates(v, ctx)
    }
    return out
  }
  return value
}

// Build a flat map of defaults from metadata given a context (object draft)
export const computeDefaultsFromMeta = (metaData, ctx) => {
  try {
    const result = {}
    if (!metaData) return result
    const properties = Array.isArray(metaData.properties) ? metaData.properties : []
    // properties can be a grid (array of rows); flatten rows
    const topLevelControls = []
    for (const row of properties) {
      if (Array.isArray(row)) topLevelControls.push(...row)
      else if (row) topLevelControls.push(row)
    }

    const entries = collectDefaultEntries(topLevelControls, [])
    for (const e of entries) {
      let resolved = undefined
      if (e.defaultExpr !== undefined) {
        // Resolve expression (string may contain ${...})
        resolved = resolveDeepTemplates(String(e.defaultExpr), ctx)
      } else {
        resolved = resolveDeepTemplates(e.defaultVal, ctx)
      }
      // For JSON control types, ensure storage is a JSON string
      if (String(e.type || '').toUpperCase() === 'JSON' && typeof resolved !== 'string') {
        try {
          result[e.key] = JSON.stringify(resolved)
        } catch {
          result[e.key] = resolved // fallback
        }
      } else if ((typeof resolved === 'object' || Array.isArray(resolved)) && resolved !== null) {
        // Safety: if a non-JSON control ends up with an object/array default, stringify to avoid invalid GraphQL literals
        try {
          result[e.key] = JSON.stringify(resolved)
        } catch {
          result[e.key] = String(resolved)
        }
      } else {
        result[e.key] = resolved
      }
    }
    return result
  } catch (err) {
    console.error('computeDefaultsFromMeta error', err?.message)
    return {}
  }
}

// Apply defaults to object for keys that are unset/empty
export const applyDefaultsToObject = (obj, defaultsMap) => {
  if (!obj || !defaultsMap) return obj
  const protectExisting = obj?.overrideDefaults === true
  for (const [k, v] of Object.entries(defaultsMap)) {
    const current = obj[k]
    const isEmpty = current === undefined || current === null || current === ''
    if (protectExisting) {
      if (isEmpty) obj[k] = v
    } else {
      // Overwrite regardless of current value
      obj[k] = v
    }
  }
  return obj
}

export default {
  computeDefaultsFromMeta,
  applyDefaultsToObject
}
