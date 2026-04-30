import { useEffect, useMemo, useRef } from 'react'
import { shallowEqual, useDispatch, useSelector } from 'react-redux'
import { objectFunctions } from 'src/s48/Store/slices/objectFunctions'
import { setLookupList } from 'src/s48/Store/slices/objects'

/**
 * usePath
 *
 * Builds an ordered ancestor path for a given object by following parentId links.
 * - First param: starting `obId` (the leaf).
 * - Second param: `stopNameSpace` to treat as the root (compare base namespace before '>>').
 *   Supports simple wildcard suffix: e.g. `AMIGOS.CUSTOMER*` matches any base starting with `AMIGOS.CUSTOMER`
 * - Third param: `maxDepth` limit (defaults to 10).
 *
 * Returns a memoized object with:
 * - objects: array of store objects, ordered from furthest ancestor (root) to the starting object
 * - ids: array of obIds in the same order
 * - length: number of entries in the path
 * - loaded: boolean indicating if all objects in the path are loaded in the store
 */
export const usePath = (startObId, stopNameSpace = null, maxDepth = 10) => {
  const dispatch = useDispatch()

  // Entire object map; shallowEqual so re-renders when references actually change
  const objectData = useSelector(state => state?.objects?.objectData || {}, shallowEqual)

  // Normalize namespace to base segment (strip any ">>")
  const baseNs = ns => (ns ? String(ns).split('>>')[0] : null)
  // Prepare stop matcher with optional wildcard (suffix '*') support
  const stopRaw = stopNameSpace ? String(stopNameSpace) : null
  const stopNorm = stopRaw ? stopRaw.split('>>')[0] : null
  const stopIsWildcard = Boolean(stopNorm && stopNorm.endsWith('*'))
  const stopPrefix = stopIsWildcard ? stopNorm.slice(0, -1) : stopNorm
  const matchesStop = nsBase => {
    if (!stopPrefix) return false
    if (stopIsWildcard) return typeof nsBase === 'string' && nsBase.startsWith(stopPrefix)
    return nsBase === stopPrefix
  }

  // Build a deterministic cache key for the lookupLists cache
  const cacheKey = useMemo(() => {
    const nsKey = stopNorm ?? '*'
    const depthKey = Number.isFinite(maxDepth) ? String(maxDepth) : '*'
    return `PATH:${startObId ?? ''}:${nsKey}:${depthKey}`
  }, [startObId, stopNorm, maxDepth])

  // Iteratively ensure required objects are present in store by dispatching fetches for missing nodes.
  // We only fetch one missing hop per render to avoid thundering herd.
  useEffect(() => {
    if (!startObId) return

    let currentId = startObId
    let depth = 0
    const seen = new Set()

    while (currentId && depth < maxDepth) {
      if (seen.has(currentId)) break // cycle guard
      seen.add(currentId)

      const obj = objectData[currentId]
      if (!obj) {
        // Fetch this missing object and stop; the effect will run again when it arrives
        dispatch(objectFunctions.fetchObject(currentId))
        break
      }

      // If we've reached the stop root (namespace), don't go higher
      if (matchesStop(baseNs(obj.nameSpace))) break

      // If parent exists but not yet loaded, fetch it and stop this pass
      const parentId = obj?.parentId
      if (!parentId) break
      const parent = objectData[parentId]
      if (!parent) {
        dispatch(objectFunctions.fetchObject(parentId))
        break
      }

      currentId = parentId
      depth += 1
    }
  }, [dispatch, objectData, startObId, stopNorm, maxDepth])

  // Compute the path using currently available objects in the store.
  const { ids, objects, loaded } = useMemo(() => {
    const resultIds = []
    let loadedAll = true
    if (!startObId) return { ids: [], objects: [], loaded: true }

    let currentId = startObId
    let depth = 0
    const seen = new Set()

    while (currentId && depth < maxDepth) {
      if (seen.has(currentId)) {
        // cycle - stop
        break
      }
      seen.add(currentId)

      const obj = objectData[currentId]
      if (!obj) {
        // We include the id but mark as not fully loaded; cannot traverse higher yet
        resultIds.push(currentId)
        loadedAll = false
        break
      }
      resultIds.push(currentId)

      // Stop if we've hit the requested root namespace (supports wildcard)
      if (matchesStop(baseNs(obj.nameSpace))) {
        break
      }

      const parentId = obj?.parentId
      if (!parentId) break
      currentId = parentId
      depth += 1
    }

    // Convert bottom-up (leaf->root) to top-down (root->leaf)
    const orderedIds = resultIds.slice().reverse()
    const objList = orderedIds.map(id => objectData[id] || null)

    return { ids: orderedIds, objects: objList, loaded: loadedAll }
  }, [objectData, startObId, stopNorm, maxDepth])

  // Cache the latest path in objects.lookupLists so other parts of the app (or future renders) can reuse.
  const lastCachedKeyRef = useRef(null)
  const lastCachedSigRef = useRef('')
  useEffect(() => {
    try {
      if (!startObId) return
      // Create a small signature to avoid redundant cache writes
      const sig = `${ids.join('>')}:${loaded ? '1' : '0'}`
      if (lastCachedKeyRef.current === cacheKey && lastCachedSigRef.current === sig) return
      lastCachedKeyRef.current = cacheKey
      lastCachedSigRef.current = sig

      dispatch(
        setLookupList({
          key: cacheKey,
          data: {
            startObId,
            stopNameSpace: stopNameSpace ?? null,
            maxDepth,
            obIds: ids,
            ts: Date.now()
          }
        })
      )
    } catch (e) {
      // noop
    }
  }, [dispatch, cacheKey, ids, loaded, startObId, stopNameSpace, maxDepth])

  return useMemo(() => ({ objects, ids, length: ids.length, loaded }), [objects, ids, loaded])
}

export default usePath
