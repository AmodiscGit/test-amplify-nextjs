//Parses a string template with ${xxx.xxxx} to replace with data
//use ${xxxx.xxx??defaultvalue} to include a default if data is null
//Also supports limited function calls, e.g. ${generateId()}
import { getId } from 'src/s48/Core/s48Utilities/idGenerator'

const supportedFns = {
  generateId: () => getId()
}

export const parseTemplate = (template, data) => {
  // Replace placeholders within a string
  const replaceInString = str => {
    if (typeof str !== 'string') return str
    return str.replace(/\$\{([^}]+)\}/g, (_, expression) => resolveValue(expression, data))
  }

  // Parse a comma-separated argument list of simple string literals '...'/"..."
  const parseArgs = argStr => {
    if (!argStr || !argStr.trim()) return []
    // Very simple split: does not support escaped commas or quotes; intended for basic cases
    const parts = argStr.split(',')
    return parts
      .map(s => s.trim())
      .map(s => {
        if ((s.startsWith("'") && s.endsWith("'")) || (s.startsWith('"') && s.endsWith('"'))) {
          return s.slice(1, -1)
        }
        return s
      })
  }

  // Apply a small whitelist of string methods with optional args to a value
  const applyChain = (val, chain) => {
    if (!chain) return val
    let out = val
    if (typeof out !== 'string') return out
    // Iterate through consecutive .methodName(args) calls at the beginning of the chain string
    let rest = chain

    const methodAliases = {
      toLowerCase: 'toLowerCase',
      toLoweCase: 'toLowerCase', // common typo
      lower: 'toLowerCase',
      toUpperCase: 'toUpperCase',
      upper: 'toUpperCase',
      trim: 'trim',
      replace: 'replace',
      replaceAll: 'replaceAll'
    }
    while (typeof rest === 'string' && rest.length) {
      const m = /^\.([a-zA-Z_][a-zA-Z0-9_]*)\(([^()]*)\)/.exec(rest)
      if (!m) break
      const requested = m[1]
      const args = parseArgs(m[2])
      rest = rest.slice(m[0].length)
      const method = methodAliases[requested]
      try {
        if (!method) {
          console.warn('parseTemplate: blocked or unknown chained method', requested)
          continue
        }
        if (method === 'toLowerCase' || method === 'toUpperCase' || method === 'trim') {
          if (typeof out === 'string') out = out[method]()
          continue
        }
        if (method === 'replace' || method === 'replaceAll') {
          if (typeof out !== 'string') continue
          const find = args[0] ?? ''
          const repl = args[1] ?? ''
          if (find === '') continue
          if (method === 'replaceAll' && typeof out.replaceAll === 'function') {
            out = out.replaceAll(find, repl)
          } else {
            // Global literal replace (no regex): split/join to replace all occurrences
            out = out.split(find).join(repl)
          }
          continue
        }
      } catch (e) {
        console.warn('parseTemplate: chained method failed', requested, e?.message)
      }
    }
    return out
  }

  const resolveValue = (expression, data) => {
    // Helpers
    const stripOuterParens = s => {
      if (!s) return s
      let str = s.trim()
      while (str.startsWith('(') && str.endsWith(')')) {
        // ensure outer parens are balanced
        let depth = 0
        let balanced = true
        for (let i = 0; i < str.length; i++) {
          const ch = str[i]
          if (ch === '(') depth++
          else if (ch === ')') {
            depth--
            if (depth === 0 && i !== str.length - 1) {
              balanced = false
              break
            }
          }
        }
        if (!balanced || depth !== 0) break
        str = str.slice(1, -1).trim()
      }
      return str
    }

    const indexOfTopLevelNullish = s => {
      let inS = false
      let inD = false
      for (let i = 0; i < s.length - 1; i++) {
        const a = s[i]
        const b = s[i + 1]
        if (!inD && a === "'" && !inS) inS = true
        else if (inS && a === "'") inS = false
        else if (!inS && a === '"' && !inD) inD = true
        else if (inD && a === '"') inD = false
        if (!inS && !inD && a === '?' && b === '?') return i
      }
      return -1
    }

    const parseDefaultLiteral = s => {
      if (s === undefined || s === null) return ''
      const t = s.trim()
      if ((t.startsWith("'") && t.endsWith("'")) || (t.startsWith('"') && t.endsWith('"'))) return t.slice(1, -1)
      if (t === 'null' || t === 'undefined') return ''
      return t
    }

    const rawOriginal = (expression || '').trim()
    const raw = stripOuterParens(rawOriginal)

    // Handle top-level ternary conditionals: cond ? a : b
    const findTopLevelTernary = s => {
      let depth = 0
      let inS = false
      let inD = false
      let qPos = -1
      for (let i = 0; i < s.length; i++) {
        const ch = s[i]
        if (!inD && ch === "'" && !inS) inS = true
        else if (inS && ch === "'") inS = false
        else if (!inS && ch === '"' && !inD) inD = true
        else if (inD && ch === '"') inD = false
        else if (!inS && !inD) {
          if (ch === '(') depth++
          else if (ch === ')') depth = Math.max(0, depth - 1)
          else if (ch === '?' && depth === 0 && qPos === -1) qPos = i
          else if (ch === ':' && depth === 0 && qPos !== -1) return { qPos, cPos: i }
        }
      }
      return null
    }

    const tern = findTopLevelTernary(raw)
    if (tern) {
      const condStr = stripOuterParens(raw.slice(0, tern.qPos).trim())
      const whenTrue = raw.slice(tern.qPos + 1, tern.cPos).trim()
      const whenFalse = raw.slice(tern.cPos + 1).trim()
      const condVal = resolveValue(condStr, data)
      const pickRaw = condVal ? whenTrue : whenFalse
      const pick = stripOuterParens(pickRaw)
      // If pick is a quoted literal, return without further parsing
      if ((pick.startsWith("'") && pick.endsWith("'")) || (pick.startsWith('"') && pick.endsWith('"'))) {
        return pick.slice(1, -1)
      }
      return resolveValue(pick, data)
    }
    // Separate method chain from base expression first
    let chain = ''
    let baseExpr = raw
    const methodStart = raw.search(/\.[a-zA-Z_][a-zA-Z0-9_]*\s*\(/)
    if (methodStart !== -1) {
      baseExpr = raw.slice(0, methodStart)
      chain = raw.slice(methodStart)
    }

    // Remove wrapping parentheses around base expression
    baseExpr = stripOuterParens(baseExpr)

    // Extract nullish default from base expression only
    let defIdx = indexOfTopLevelNullish(baseExpr)
    let baseCore = baseExpr
    let defaultRaw = undefined
    if (defIdx !== -1) {
      baseCore = baseExpr.slice(0, defIdx).trim()
      defaultRaw = stripOuterParens(baseExpr.slice(defIdx + 2).trim())
    }
    const defaultValue = parseDefaultLiteral(defaultRaw)

    // Evaluate base: function call or path
    let value
    const fnMatch = /^([a-zA-Z_][a-zA-Z0-9_]*)\(\)$/.exec(baseCore)
    if (fnMatch) {
      const fn = supportedFns[fnMatch[1]]
      if (typeof fn === 'function') {
        try {
          value = fn()
        } catch (e) {
          console.error('parseTemplate: function evaluation failed', baseCore, e?.message)
          value = undefined
        }
      }
    } else if (baseCore) {
      value = baseCore.split('.').reduce((acc, key) => (acc != null ? acc[key] : undefined), data)
      if (value === undefined && data && typeof data === 'object' && data.data && typeof data.data === 'object') {
        value = baseCore.split('.').reduce((acc, key) => (acc != null ? acc[key] : undefined), data.data)
      }
    }

    // Apply default if nullish
    if (value === undefined || value === null) value = defaultValue

    // Apply whitelisted string methods if requested and applicable
    if (chain && typeof value === 'string') value = applyChain(value, chain)

    // Resolve nested placeholders
    if (typeof value === 'string' && value.includes('${')) value = parseTemplate(value, data)

    return value !== undefined && value !== null ? value : defaultValue
  }

  // Walk any structure: strings, arrays, objects
  const walk = val => {
    if (typeof val === 'string') return replaceInString(val)
    if (Array.isArray(val)) return val.map(walk)
    if (val && typeof val === 'object') {
      const out = {}
      for (const [k, v] of Object.entries(val)) out[k] = walk(v)
      return out
    }
    return val
  }

  try {
    return walk(template)
  } catch (error) {
    console.error('parseTemplate: Error parsing template', error)
    return template
  }
}
