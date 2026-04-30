import { merge } from 'lodash'
import { getObjectInstance } from './objectInstance'

// Feature flag via env; default false and can be enabled with NEXT_PUBLIC_S48_LAZY_WRAP=true
const LAZY_WRAP_ENABLED =
  typeof process !== 'undefined' && process.env && process.env.NEXT_PUBLIC_S48_LAZY_WRAP
    ? String(process.env.NEXT_PUBLIC_S48_LAZY_WRAP).toLowerCase() === 'true'
    : false

// Canonical cache by obId so the same object reference is reused
// and can be updated in-place on re-fetches
const proxyCache = new Map()

function buildInstance(state, extensionClass = null) {
  const raw = state.raw || {}
  const obj = getObjectInstance()

  // Lazily parse subObsJson once at construction
  if (raw?.subObsJson && typeof raw.subObs === 'undefined') {
    try {
      raw.subObs = JSON.parse(raw.subObsJson)
      if (raw.subObs === '' || !raw.subObs) raw.subObs = {}
    } catch (e) {
      console.error("Could not parse the object's subObsJson")
    }
  }

  merge(obj, raw)

  // Optional extension hook (kept consistent with historical behaviour)
  if (extensionClass) {
    try {
      obj.extension = new extensionClass(obj)
    } catch (e) {
      console.error('Could not create extension class', e?.message)
    }
  }

  return obj
}

export function createVirtualS48Object(raw, extensionClass = null) {
  if (!raw || typeof raw !== 'object') return raw
  const obId = raw.obId || `__noid__:${Math.random().toString(36).slice(2)}`
  //console.log(`======== createVirtualS48Object`, raw)
  // If we already have a proxy for this obId, update its raw and return the same proxy
  const existing = proxyCache.get(obId)
  if (existing) {
    // Update raw and latest extensionClass; drop instance to avoid stale derived caches
    existing.state.raw = raw
    existing.state.extensionClass = extensionClass || existing.state.extensionClass || null
    existing.state.instance = null
    return existing.proxy
  }

  const state = { raw, instance: null, extensionClass }

  const handler = {
    get(_target, prop, receiver) {
      if (prop === '__isVirtual') return true
      if (prop === '__raw') return state.raw
      if (prop === '__instance') return state.instance
      if (prop === 'toJSON') {
        // Ensure JSON.stringify works before/after instantiation
        return function toJSON() {
          if (!state.instance) state.instance = buildInstance(state, state.extensionClass)
          return state.instance
        }
      }
      if (!state.instance) state.instance = buildInstance(state, state.extensionClass)
      return Reflect.get(state.instance, prop, receiver)
    },
    set(_target, prop, value) {
      if (!state.instance) state.instance = buildInstance(state, state.extensionClass)
      return Reflect.set(state.instance, prop, value)
    },
    has(_target, prop) {
      // For objects, delegate to instance
      if (!state.instance) state.instance = buildInstance(state, state.extensionClass)
      return prop in state.instance
    },
    ownKeys(target) {
      // If the proxy target has been frozen by a consumer, we must comply strictly
      if (!Object.isExtensible(target)) return Reflect.ownKeys(target)
      if (!state.instance) state.instance = buildInstance(state, state.extensionClass)
      return Reflect.ownKeys(state.instance)
    },
    getOwnPropertyDescriptor(target, prop) {
      // If non-extensible, delegate to target to avoid exposing extra keys
      if (!Object.isExtensible(target)) return Object.getOwnPropertyDescriptor(target, prop)
      if (!state.instance) state.instance = buildInstance(state, state.extensionClass)
      return Object.getOwnPropertyDescriptor(state.instance, prop)
    }
  }

  const proxy = new Proxy({}, handler)
  proxyCache.set(obId, { proxy, state })
  return proxy
}

export function createVirtualS48ObjectList(rawList = [], extensionClass = null) {
  if (!Array.isArray(rawList)) return rawList

  // We return an Array-like Proxy that lazily materialises items on access
  const cache = new Map() // index -> proxy

  const handler = {
    get(target, prop, receiver) {
      if (prop === 'length') return rawList.length
      if (prop === Symbol.iterator) {
        return function* () {
          for (let i = 0; i < rawList.length; i++) {
            if (!cache.has(i)) cache.set(i, createVirtualS48Object(rawList[i], extensionClass))
            yield cache.get(i)
          }
        }
      }
      // Common array methods overridden to maintain laziness
      if (prop === 'map') {
        return function (fn, thisArg) {
          const result = new Array(rawList.length)
          for (let i = 0; i < rawList.length; i++) {
            if (!cache.has(i)) cache.set(i, createVirtualS48Object(rawList[i], extensionClass))
            result[i] = fn.call(thisArg, cache.get(i), i, receiver)
          }
          return result
        }
      }
      if (prop === 'forEach') {
        return function (fn, thisArg) {
          for (let i = 0; i < rawList.length; i++) {
            if (!cache.has(i)) cache.set(i, createVirtualS48Object(rawList[i], extensionClass))
            fn.call(thisArg, cache.get(i), i, receiver)
          }
        }
      }
      if (prop === 'find') {
        return function (fn, thisArg) {
          for (let i = 0; i < rawList.length; i++) {
            if (!cache.has(i)) cache.set(i, createVirtualS48Object(rawList[i], extensionClass))
            const val = cache.get(i)
            if (fn.call(thisArg, val, i, receiver)) return val
          }
          return undefined
        }
      }
      if (prop === 'filter') {
        return function (fn, thisArg) {
          const out = []
          for (let i = 0; i < rawList.length; i++) {
            if (!cache.has(i)) cache.set(i, createVirtualS48Object(rawList[i], extensionClass))
            const val = cache.get(i)
            if (fn.call(thisArg, val, i, receiver)) out.push(val)
          }
          return out
        }
      }
      if (prop === 'reduce') {
        return function (fn, initialValue) {
          let i = 0
          let acc
          if (arguments.length >= 2) {
            acc = initialValue
          } else {
            if (rawList.length === 0) throw new TypeError('Reduce of empty array with no initial value')
            if (!cache.has(0)) cache.set(0, createVirtualS48Object(rawList[0], extensionClass))
            acc = cache.get(0)
            i = 1
          }
          for (; i < rawList.length; i++) {
            if (!cache.has(i)) cache.set(i, createVirtualS48Object(rawList[i], extensionClass))
            acc = fn(acc, cache.get(i), i, receiver)
          }
          return acc
        }
      }
      if (prop === 'some') {
        return function (fn, thisArg) {
          for (let i = 0; i < rawList.length; i++) {
            if (!cache.has(i)) cache.set(i, createVirtualS48Object(rawList[i], extensionClass))
            if (fn.call(thisArg, cache.get(i), i, receiver)) return true
          }
          return false
        }
      }
      if (prop === 'every') {
        return function (fn, thisArg) {
          for (let i = 0; i < rawList.length; i++) {
            if (!cache.has(i)) cache.set(i, createVirtualS48Object(rawList[i], extensionClass))
            if (!fn.call(thisArg, cache.get(i), i, receiver)) return false
          }
          return true
        }
      }
      if (prop === 'at') {
        return function (idx) {
          const i = idx < 0 ? rawList.length + idx : idx
          if (!cache.has(i)) cache.set(i, createVirtualS48Object(rawList[i], extensionClass))
          return cache.get(i)
        }
      }
      if (typeof prop === 'string' && /^\d+$/.test(prop)) {
        const i = Number(prop)
        if (!cache.has(i)) cache.set(i, createVirtualS48Object(rawList[i], extensionClass))
        return cache.get(i)
      }
      // Fallback to target's own properties/methods if needed
      return Reflect.get(target, prop, receiver)
    },
    has(target, prop) {
      // Ensure array methods like reduce/some/every work by reporting index presence
      if (!Object.isExtensible(target)) return Reflect.has(target, prop)
      if (prop === 'length') return true
      if (typeof prop === 'string' && /^\d+$/.test(prop)) {
        const i = Number(prop)
        return i >= 0 && i < rawList.length
      }
      return Reflect.has(target, prop)
    },
    ownKeys(target) {
      // If the proxy target has been frozen by a consumer, strictly return its own keys
      if (!Object.isExtensible(target)) return Reflect.ownKeys(target)
      // Make it look like a dense array of the same length
      return Array.from({ length: rawList.length }, (_, i) => String(i))
    },
    getOwnPropertyDescriptor(target, prop) {
      if (!Object.isExtensible(target)) return Object.getOwnPropertyDescriptor(target, prop)
      if (prop === 'length') return { configurable: true, enumerable: false, value: rawList.length, writable: false }
      if (typeof prop === 'string' && /^\d+$/.test(prop)) {
        return { configurable: true, enumerable: true, writable: false, value: undefined }
      }
      return undefined
    }
  }

  // Use an empty array as the target; methods we override above
  return new Proxy([], handler)
}

export function isLazyWrapEnabled() {
  return LAZY_WRAP_ENABLED
}

export function clearVirtualObjectCache(obId) {
  if (!obId) return
  proxyCache.delete(obId)
}

export function clearAllVirtualObjectCache() {
  proxyCache.clear()
}
