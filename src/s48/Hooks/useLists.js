/* eslint-disable react-hooks/rules-of-hooks, react-hooks/exhaustive-deps */
import chalk from 'chalk'
import { useEffect, useMemo, useState } from 'react'
import { useSelector, shallowEqual, useDispatch } from 'react-redux'
import { objectFunctions } from 'src/s48/Store/slices/objectFunctions'
import { setProperty } from 'src/s48/Store/slices/objects'
import { getListKey } from 'src/s48/Store/slices/lists'
import { setListFreeTextCount } from 'src/s48/Store/slices/lists'
import {
  loadByNameSpaceList,
  loadByWorkflowNodeList,
  loadByParentList,
  loadByParentListAndName,
  loadByParentListAndNameSpace,
  loadBySiloAList,
  loadBySiloBList,
  loadBySiloCList,
  loadBySiloDList,
  loadBySiloEList,
  loadBySiloFList,
  loadBySiloGList,
  loadByAssignedToList,
  loadByAssignedFromList
} from 'src/s48/Store/slices/lists'
//import { list } from 'aws-amplify/storage'

// One-time deprecation notifier
const __USELISTS_DEPRECATION_SEEN = new Set()

const warnOnce = (key, message) => {
  if (!__USELISTS_DEPRECATION_SEEN.has(key)) {
    __USELISTS_DEPRECATION_SEEN.add(key)
    console.warn(message)
  }
}

const NORMALIZED_LIST_TYPES = new Set(['NAMESPACE', 'PARENT', 'PARENT_NAMESPACE', 'WORKFLOW_NODE', 'SILO'])

const LEGACY_LIST_TYPES = new Set([
  'nameSpaceLists',
  'nameSpace',
  'parentLists',
  'parentIds',
  'parentListsNameSpace',
  'wfNodeLists',
  'assignedToLists',
  'assignedFromLists',
  'siloALists',
  'siloBLists',
  'siloCLists',
  'siloDLists',
  'siloELists',
  'siloFLists',
  'siloGLists'
])

/**
 * Legacy and proposed param shapes for useLists. These typedefs are for IntelliSense only.
 * We have NOT changed runtime behavior yet.
 *
 * - Prefer using specific keys (namespace, parentId, nodeId, siloValue) instead of primaryKey/secondaryKey.
 * - The proposed normalized API is exported as a typedef to guide future changes, not yet enforced.
 */

/**
 * @typedef {Object} UseListsFilter
 * @property {string} key
 * @property {any} value
 */

/**
 * Legacy params currently accepted by useLists (runtime behavior).
 * @typedef {Object} LegacyUseListsParams
 * @property {('nameSpaceLists'|'nameSpace'|'parentLists'|'parentIds'|'parentListsNameSpace'|'wfNodeLists'|'assignedToLists'|'assignedFromLists'|'siloALists'|'siloBLists'|'siloCLists'|'siloDLists'|'none')} listType
 * @property {string} [primaryKey] - @deprecated Use a specific key: namespace | parentId | nodeId | siloValue.
 * @property {string} [secondaryKey] - @deprecated Use: name (for NAMESPACE/PARENT) or namespace (for PARENT_NAMESPACE).
 * @property {string} [nameSpace] - @deprecated Use namespace.
 * @property {string} [siloNameSpace] - @deprecated Use namespace with SILO.
 * @property {string} [siloValue] - Prefer value for SILO.
 * @property {boolean} [forceLoad] - When true, force a refresh.
 * @property {boolean} [stateOnly] - If true, only read state (no dispatch) unless forceLoad.
 * @property {boolean} [asRef]
 * @property {any} [extension] - @deprecated Use itemExtension in proposed API.
 * @property {string} [listName]
 * @property {string} [callerDebug] - @deprecated Use caller.
 * @property {string} [filterKey]
 * @property {any} [filterValue]
 * @property {boolean} [debugLogs] - @deprecated Use debug.
 * @property {string} [search]
 */

/**
 * Proposed normalized API (documentation only; not yet wired to runtime):
 * @typedef {(
 *  { listType: 'NAMESPACE', namespace: string, name?: string } |
 *  { listType: 'PARENT', parentId: string, name?: string } |
 *  { listType: 'PARENT_NAMESPACE', parentId: string, namespace: string } |
 *  { listType: 'WORKFLOW_NODE', nodeId: string } |
 *  { listType: 'SILO', layer: 'A'|'B'|'C'|'D', namespace: string, value: string }
 * ) & {
 *  loadMode?: 'auto'|'force'|'state',
 *  asRef?: boolean,
 *  filter?: UseListsFilter | ((item:any)=>boolean),
 *  search?: string,
 *  itemExtension?: new (obj:any)=>unknown,
 *  listName?: string,
 *  debug?: boolean,
 *  caller?: string
 * }} NormalizedUseListsParams
 */

/**
 * @enum {string}
 */
export const ListType = {
  NAME_SPACE: 'nameSpaceLists',
  NAME_SPACE2: 'nameSpace',
  CHILDREN: 'parentLists',
  CHILDREN_NAMESPACE: 'parentListsNameSpace',
  WORKFLOW_NODE: 'wfNodeLists',
  ASSIGNED_TO: 'assignedToLists',
  ASSIGNED_FROM: 'assignedFromLists',
  SILOA: 'siloALists',
  SILOB: 'siloBLists',
  SILOC: 'siloCLists',
  SILOD: 'siloDLists',
  SILOE: 'siloELists',
  SILOF: 'siloFLists',
  SILOG: 'siloGLists'
}

Object.freeze(ListType)

/**
 * Enumeration for list types.
 * This enum is used to restrict and document the valid values for the "listType" parameter in the "useLists" hook.
 *
 * @readonly
 * @enum {string}
 * @property {string} NAME_SPACE - Represents the list type for name space lists.
 * @property {string} CHILDREN - Represents the list type for parent lists.
 * @property {string} WORKFLOW_NODE - Represents the list type for workflow node lists.
 * @property {string} ASSIGNED_TO - Represents the list type for assigned-to lists.
 * @property {string} SILO - Represents the list type for silo lists.
 */

/**
 * Custom hook to manage and retrieve list data from the Redux store.
 *
 * @function useLists
 * @param {Object} params - An object to configure the hook.
 * @param {string} params.listType - nameSpaceLists, parentLists, parentListsNameSpace, wfNodeLists, assignedToLists,siloLists   The type of list to load. Must be one of the values defined in ListType.
 * @param {string} [params.primaryKey] - Primary key for accessing the list from the Redux state NOT USED FOR SILOS.
 * @param {string} [params.secondaryKey] - Optional secondary key for accessing nested list data.
 * @param {string} [params.siloNameSpace] - Namespace for silo filter .
 * @param {string} [params.siloValue] - Actual value for silo search.
 * @param {boolean} [params.forceLoad]
 * @param {boolean} [params.stateOnly] - If true, only retrieves data from the Redux state without dispatching any load action.
 * @param {boolean} [params.callerDebug] - for debugging purposes - optionally add what code is calling the hook.
 * @returns {Object} An object containing the property "objects" which holds the list data.
 */
/**
 * Custom hook to manage and retrieve list data from the Redux store.
 *
 * NOTE: Runtime accepts LegacyUseListsParams today. See typedefs above for the proposed normalized API.
 *
 * @param {LegacyUseListsParams} params
 * @returns {any} proxied list result with helpers: objects/items, list, objectsMap, length/count, reload()
 */
export const useLists = ({
  listType,
  primaryKey,
  secondaryKey,
  nameSpace,
  siloNameSpace,
  siloValue,
  forceLoad,
  stateOnly,
  asRef,
  extension,
  listName, //TODO: save custom lists by name
  callerDebug,
  filterKey,
  filterValue,
  debugLogs,
  search, //optional free text search
  disableGlobalSearch, // when true, ignore global search state
  // normalized API fields (optional)
  namespace,
  parentId,
  nodeId,
  layer,
  value,
  name,
  loadMode,
  filter,
  itemExtension,
  debug,
  caller
}) => {
  // Feature toggle: disable freetext count syncing end-to-end
  const __DISABLE_FREETEXT_SYNC__ = true
  const logUseLists = debugLogs ?? false

  // Never exit early before calling hooks; guard behavior via this flag
  const __disabled = !listType || listType === 'none'
  if (!listType) {
    console.warn(`useLists: listType is required. If you dont want to load a list use 'none' as listType`)
  }

  // if (listType === 'siloALists') {
  //   console.log(`>>>> listType`, {
  //     listType,
  //     params: {
  //       listType,
  //       primaryKey,
  //       secondaryKey,
  //       nameSpace,
  //       siloNameSpace,
  //       siloValue
  //     }
  //   })
  // }

  const log = (message, ...args) => {
    if (logUseLists || debugLogs) {
      console.log(chalk.blue.bgWhiteBright(`📋 useLists: ${message}`), ...args)
    }
  }

  if (forceLoad === true) {
    log(`forceLoad is true`, { listType, callerDebug })
  }

  // Optional: enforce that listType must be one of the allowed enum values, including normalized values.
  const allowedTypes = new Set([...Object.values(ListType), ...NORMALIZED_LIST_TYPES])
  if (!allowedTypes.has(listType)) {
    console.warn(`Invalid listType: ${listType}. Must be one of ${Array.from(allowedTypes).join(', ')}.`)
  }

  const dispatch = useDispatch()

  // Pull global free-text search from both sources used across the app
  // 1) common.states[currentStateName].searchQuery (legacy)
  const commonSearch = useSelector(state => {
    try {
      const common = state?.common
      if (!common) return ''
      const stateName = common?.currentStateName
      if (!stateName) return ''
      const states = common?.states
      if (!states || typeof states !== 'object') return ''
      const stateObj = states[stateName]
      if (!stateObj) return ''
      const q = stateObj.searchQuery || ''
      return typeof q === 'string' ? q.trim() : ''
    } catch {
      return ''
    }
  })
  // 2) global.globalSearchValue (used by DynamicTableV2/search bar)
  const globalSearchValue = useSelector(state => {
    try {
      const global = state?.global
      if (!global) return ''
      const q = global.globalSearchValue
      return typeof q === 'string' ? q.trim() : ''
    } catch {
      return ''
    }
  })

  // Effective free-text search: prefer explicit param, else global; empty string treated as no search
  const effectiveSearch = useMemo(() => {
    const explicit = typeof search === 'string' ? search.trim() : ''
    if (explicit) return explicit
    // If disableGlobalSearch is true, do not consider any global/common search state
    if (disableGlobalSearch) return undefined
    if (globalSearchValue) return globalSearchValue
    if (commonSearch) return commonSearch
    return undefined
  }, [search, globalSearchValue, commonSearch, disableGlobalSearch])

  const getSilo = () => {
    if (listType && listType.indexOf('silo') > -1) {
      return listType.charAt(4)
    }
    return ''
  }

  const [reloadTrigger, setReloadTrigger] = useState(false)

  // Deprecation notices for legacy fields (once per runtime)
  if (primaryKey != null)
    warnOnce(
      'useLists:primaryKey',
      'useLists: "primaryKey" is deprecated; prefer specific keys like namespace, parentId, nodeId, or value (for SILO).'
    )
  if (secondaryKey != null)
    warnOnce(
      'useLists:secondaryKey',
      'useLists: "secondaryKey" is deprecated; prefer "name" or "namespace" where appropriate.'
    )
  if (nameSpace != null) warnOnce('useLists:nameSpace', 'useLists: "nameSpace" is deprecated; use "namespace".')
  if (siloNameSpace != null)
    warnOnce('useLists:siloNameSpace', 'useLists: "siloNameSpace" is deprecated; use "namespace" with listType SILO.')
  if (siloValue != null)
    warnOnce('useLists:siloValue', 'useLists: "siloValue" is deprecated; use "value" with listType SILO.')
  if (typeof forceLoad === 'boolean')
    warnOnce('useLists:forceLoad', 'useLists: "forceLoad" is deprecated; use loadMode="force".')
  if (typeof stateOnly === 'boolean')
    warnOnce('useLists:stateOnly', 'useLists: "stateOnly" is deprecated; use loadMode="state".')
  if (filterKey != null || filterValue != null)
    warnOnce(
      'useLists:filterKeyValue',
      'useLists: "filterKey"/"filterValue" are deprecated; pass a filter object or predicate.'
    )
  if (extension != null) warnOnce('useLists:extension', 'useLists: "extension" is deprecated; use "itemExtension".')
  if (debugLogs != null) warnOnce('useLists:debugLogs', 'useLists: "debugLogs" is deprecated; use "debug".')
  if (callerDebug != null) warnOnce('useLists:callerDebug', 'useLists: "callerDebug" is deprecated; use "caller".')

  // Normalize incoming params to a single shape for internal use
  const isNormalizedType = NORMALIZED_LIST_TYPES.has(listType)

  let nType = isNormalizedType
    ? listType
    : listType === 'nameSpaceLists' || listType === 'nameSpace'
    ? 'NAMESPACE'
    : listType === 'parentLists' || listType === 'parentIds'
    ? 'PARENT'
    : listType === 'parentListsNameSpace'
    ? 'PARENT_NAMESPACE'
    : listType === 'wfNodeLists'
    ? 'WORKFLOW_NODE'
    : listType && listType.toLowerCase().startsWith('silo')
    ? 'SILO'
    : listType

  // Derive normalized keys
  let nNamespace = namespace
  let nParentId = parentId
  let nNodeId = nodeId
  let nLayer = layer
  let nValue = value
  let nName = name

  if (!isNormalizedType) {
    switch (nType) {
      case 'NAMESPACE':
        nNamespace = namespace ?? nameSpace ?? primaryKey
        nName = name ?? secondaryKey
        break
      case 'PARENT':
        nParentId = parentId ?? primaryKey
        nName = name ?? secondaryKey
        break
      case 'PARENT_NAMESPACE':
        nParentId = parentId ?? primaryKey
        nNamespace = namespace ?? nameSpace ?? secondaryKey
        break
      case 'WORKFLOW_NODE':
        nNodeId = nodeId ?? primaryKey
        break
      case 'SILO': {
        // Infer layer from legacy listType if present
        if (!nLayer) {
          if (listType === 'siloALists') nLayer = 'A'
          else if (listType === 'siloBLists') nLayer = 'B'
          else if (listType === 'siloCLists') nLayer = 'C'
          else if (listType === 'siloDLists') nLayer = 'D'
          else if (listType === 'siloELists') nLayer = 'E'
          else if (listType === 'siloFLists') nLayer = 'F'
          else if (listType === 'siloGLists') nLayer = 'G'
        }
        nNamespace = namespace ?? siloNameSpace ?? nameSpace
        nValue = value ?? siloValue ?? primaryKey
        break
      }
      default:
        break
    }
  }

  // Effective legacy listType used for store access and keying
  const effectiveListType = (() => {
    switch (nType) {
      case 'NAMESPACE':
        return 'nameSpaceLists'
      case 'PARENT':
        return 'parentLists'
      case 'PARENT_NAMESPACE':
        return 'parentListsNameSpace'
      case 'WORKFLOW_NODE':
        return 'wfNodeLists'
      case 'SILO':
        return nLayer ? `silo${String(nLayer).toUpperCase()}Lists` : 'siloALists'
      default:
        // Fallback to original listType when not recognized
        return listType
    }
  })()

  const listResult = useSelector(state => {
    try {
      if (__disabled) return null
      if (!state) return null
      //very importatn we use this common function to get the storekey
      const storeKey = getListKey(effectiveListType, {
        // legacy-compatible fields
        listType: effectiveListType,
        primaryKey,
        secondaryKey,
        // Ensure legacy fields are populated from normalized values too
        nameSpace: nNamespace ?? nameSpace ?? siloNameSpace,
        siloNameSpace,
        siloValue: nValue ?? siloValue,
        listName,
        // normalized fields
        namespace: nNamespace,
        parentId: nParentId,
        nodeId: nNodeId,
        layer: nLayer,
        value: nValue,
        name: nName
      })
      // console.log('{{{{{{ useLists looking for storeKey', storeKey)

      if (storeKey) {
        const lists = state?.lists
        if (!lists || typeof lists !== 'object') return null
        const typeMap = lists[effectiveListType]
        if (!typeMap || typeof typeMap !== 'object') return null
        const listState = typeMap[storeKey] || null
        return listState
      } else {
        log(`{{{{{{ useLists NOT FOUND FOR:`, storeKey)
        return null
      }
    } catch (err) {
      console.warn('Error in listResult selector:', err)
      return null
    }
  }, shallowEqual)

  // Object state access needed for freetext sync effect and proxies
  const objectData = useSelector(state => {
    try {
      return state?.objects?.objectData || {}
    } catch (err) {
      console.warn('Error accessing objectData:', err)
      return {}
    }
  }, shallowEqual)

  const originState = useSelector(state => {
    try {
      return state?.objects?.objectState || {}
    } catch (err) {
      console.warn('Error accessing objectState:', err)
      return {}
    }
  }, shallowEqual)

  // Compute and sync freetextcount at the store level, without altering returned items.
  useEffect(() => {
    if (__DISABLE_FREETEXT_SYNC__) return
    try {
      // Variant identifier for lists that apply an additional permanent filter on top of the base list
      const variantId =
        filterKey != null && filterValue != null ? `${String(filterKey)}=${String(filterValue)}` : undefined

      // Determine the store key for this list
      const storeKey = getListKey(effectiveListType, {
        listType: effectiveListType,
        primaryKey,
        secondaryKey,
        nameSpace: nNamespace ?? nameSpace ?? siloNameSpace,
        siloNameSpace,
        siloValue: nValue ?? siloValue,
        listName,
        // normalized fields
        namespace: nNamespace,
        parentId: nParentId,
        nodeId: nNodeId,
        layer: nLayer,
        value: nValue,
        name: nName
      })

      if (!storeKey) return
      // If the list hasn't been created yet, skip
      if (!listResult || !listResult._root) {
        // No list entry in state yet; only clear metadata if an entry exists AND non-default freetext meta is present
        const store = window.__REDUX_STORE__?.getState?.()
        const freshEntry = store?.lists?.[effectiveListType]?.[storeKey]
        if (freshEntry) {
          if (variantId) {
            const v = freshEntry?.freetextVariants?.[variantId]

            const isDefault = !v || (v.count == null && v.applied !== true && v.query == null)
            if (!isDefault) {
              dispatch(
                setListFreeTextCount({
                  listName: effectiveListType,
                  listKey: storeKey,
                  freetextcount: null,
                  freetextapplied: false,
                  freetextquery: null,
                  variantId
                })
              )
            }
          } else {
            const isDefault =
              (freshEntry?.freetextcount ?? null) == null &&
              (freshEntry?.freetextapplied ?? false) !== true &&
              (freshEntry?.freetextquery ?? null) == null
            if (!isDefault) {
              dispatch(
                setListFreeTextCount({
                  listName: effectiveListType,
                  listKey: storeKey,
                  freetextcount: null,
                  freetextapplied: false,
                  freetextquery: null
                })
              )
            }
          }
        }
        return
      }

      // Prefer explicit hook param search; fall back to global search
      const q = effectiveSearch
      if (!q) {
        // No search applied; clear only if non-default meta is present
        const fresh = window.__REDUX_STORE__?.getState?.()?.lists?.[effectiveListType]?.[storeKey] || listResult
        if (variantId) {
          const v = fresh?.freetextVariants?.[variantId]

          const isDefault = !v || (v.count == null && v.applied !== true && v.query == null)
          if (!isDefault) {
            dispatch(
              setListFreeTextCount({
                listName: effectiveListType,
                listKey: storeKey,
                freetextcount: null,
                freetextapplied: false,
                freetextquery: null,
                variantId
              })
            )
          }
        } else {
          const isDefault =
            (fresh?.freetextcount ?? null) == null &&
            (fresh?.freetextapplied ?? false) !== true &&
            (fresh?.freetextquery ?? null) == null
          if (!isDefault) {
            dispatch(
              setListFreeTextCount({
                listName: effectiveListType,
                listKey: storeKey,
                freetextcount: null,
                freetextapplied: false,
                freetextquery: null
              })
            )
          }
        }
        return
      }

      // Compute filtered count using same logic as buildItems (search + optional filterKey/value)
      let count = 0
      if (listResult && listResult._root) {
        listResult._root.forEach((entry, key) => {
          const obId = (entry && entry.obId) || key
          const _ob = objectData[obId]
          let include = true
          if (q && _ob?.s48FreeText && _ob.s48FreeText.indexOf(q) === -1) include = false
          if (q && !_ob?.s48FreeText) include = false
          if (include && filterKey != null && filterValue != null) {
            if (!_ob || _ob[filterKey] !== filterValue) include = false
          }
          if (include) count += 1
        })
      }

      // Avoid dispatch if nothing changed (read fresh meta via selector to avoid stale read)
      const meta = (() => {
        try {
          const store = window.__REDUX_STORE__?.getState?.() // optional global if available
          if (!store) return null
          const fresh = store?.lists?.[effectiveListType]?.[storeKey]
          return fresh || null
        } catch {
          return listResult || null
        }
      })()
      const v = variantId ? meta?.freetextVariants?.[variantId] : null
      const metaCount = (v ? v.count : meta?.freetextcount) ?? null
      const metaApplied = v ? !!v.applied : !!meta?.freetextapplied
      const metaQuery = (v ? v.query : meta?.freetextquery) ?? null
      if (metaCount === count && metaApplied === true && metaQuery === q) {
        return
      }

      // If the filtered count equals the original full size AND previously there was no meta, skip dispatch
      const fullSize = listResult?._root?.size ?? 0
      if (count === fullSize && metaApplied === false && (metaQuery == null || metaQuery === '')) {
        return
      }
      // console.debug('[useLists][freetext-sync] set count', { listType: effectiveListType, storeKey, q, count })
      dispatch(
        setListFreeTextCount({
          listName: effectiveListType,
          listKey: storeKey,
          freetextcount: count,
          freetextapplied: true,
          freetextquery: q,
          variantId
        })
      )
    } catch (e) {
      // no-op
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    dispatch,
    effectiveListType,
    listResult,
    objectData,
    effectiveSearch,
    // keys affecting the storeKey
    primaryKey,
    secondaryKey,
    nameSpace,
    siloNameSpace,
    siloValue,
    nNamespace,
    nParentId,
    nNodeId,
    nLayer,
    nValue,
    nName,
    listName,
    filterKey,
    filterValue
  ])

  // Compute if we should issue a load
  const shouldLoad = useMemo(() => {
    // Determine key presence based on normalized list type
    let hasKeys = false
    switch (nType) {
      case 'NAMESPACE':
        hasKeys = !!nNamespace
        break
      case 'PARENT':
        hasKeys = !!nParentId
        break
      case 'PARENT_NAMESPACE':
        hasKeys = !!(nParentId && nNamespace)
        break
      case 'WORKFLOW_NODE':
        hasKeys = !!nNodeId
        break
      case 'SILO':
        hasKeys = !!(nNamespace && nValue)
        break
      default:
        hasKeys = !!(primaryKey || (siloNameSpace && siloValue))
        break
    }
    if (!hasKeys) return false

    const modeForce = loadMode === 'force' || forceLoad === true
    const modeState = loadMode === 'state' || stateOnly === true

    if (modeState && !modeForce && !reloadTrigger) return false
    if (modeForce || reloadTrigger) return true
    return !listResult
  }, [
    nType,
    nNamespace,
    nParentId,
    nNodeId,
    nValue,
    loadMode,
    forceLoad,
    stateOnly,
    reloadTrigger,
    listResult,
    primaryKey,
    siloNameSpace,
    siloValue
  ])

  // Once the list reloads (i.e. listResult changes), set reloadTrigger back to false.
  useEffect(() => {
    if (reloadTrigger) {
      setReloadTrigger(false)
    }
  }, [listResult, reloadTrigger])

  // Dispatch loaders only when needed
  useEffect(() => {
    try {
      if (__disabled || !shouldLoad) return

      const _forceLoad = loadMode === 'force' || forceLoad === true || reloadTrigger
      switch (nType) {
        case 'NAMESPACE':
          if (nNamespace) {
            dispatch(
              loadByNameSpaceList({
                nameSpace: nNamespace,
                name: nName,
                forceLoad: _forceLoad,
                asRef
              })
            )
          }
          break
        case 'WORKFLOW_NODE':
          if (nNodeId) {
            dispatch(
              loadByWorkflowNodeList({
                nodeId: nNodeId,
                forceLoad: _forceLoad,
                asRef
              })
            )
          }
          break
        case 'PARENT':
          if (nParentId) {
            if (!nName) {
              dispatch(
                loadByParentList({
                  parentId: nParentId,
                  forceLoad: _forceLoad,
                  asRef
                })
              )
            } else {
              dispatch(
                loadByParentListAndName({
                  parentId: nParentId,
                  name: nName,
                  forceLoad: _forceLoad,
                  asRef
                })
              )
            }
          }
          break
        case 'PARENT_NAMESPACE':
          if (nParentId && nNamespace) {
            dispatch(
              loadByParentListAndNameSpace({
                parentId: nParentId,
                nameSpace: nNamespace,
                forceLoad: _forceLoad,
                asRef
              })
            )
          }
          break
        case 'SILO':
          if (nNamespace && nValue) {
            const common = {
              nameSpace: nNamespace,
              siloValue: nValue,
              forceLoad: _forceLoad,
              asRef
            }
            if (String(nLayer).toUpperCase() === 'A') dispatch(loadBySiloAList(common))
            else if (String(nLayer).toUpperCase() === 'B') dispatch(loadBySiloBList(common))
            else if (String(nLayer).toUpperCase() === 'C') dispatch(loadBySiloCList(common))
            else if (String(nLayer).toUpperCase() === 'D') dispatch(loadBySiloDList(common))
            else if (String(nLayer).toUpperCase() === 'E') dispatch(loadBySiloEList(common))
            else if (String(nLayer).toUpperCase() === 'F') dispatch(loadBySiloFList(common))
            else if (String(nLayer).toUpperCase() === 'G') dispatch(loadBySiloGList(common))
          }
          break
        default:
          // Fallback for any unhandled legacy type
          switch (listType) {
            case 'nameSpaceLists':
            case 'nameSpace':
              if (primaryKey) {
                dispatch(
                  loadByNameSpaceList({
                    nameSpace: primaryKey ?? nameSpace,
                    name: secondaryKey,
                    forceLoad: _forceLoad,
                    asRef
                  })
                )
              }
              break
            case 'wfNodeLists':
              if (primaryKey) {
                dispatch(
                  loadByWorkflowNodeList({
                    nodeId: primaryKey,
                    forceLoad: _forceLoad,
                    asRef
                  })
                )
              }
              break
            case 'parentLists':
            case 'parentIds':
              if (primaryKey) {
                if (!secondaryKey) {
                  dispatch(
                    loadByParentList({
                      parentId: primaryKey,
                      forceLoad: _forceLoad,
                      asRef
                    })
                  )
                } else {
                  dispatch(
                    loadByParentListAndName({
                      parentId: primaryKey,
                      name: secondaryKey,
                      forceLoad: _forceLoad,
                      asRef
                    })
                  )
                }
              }
              break
            case 'parentListsNameSpace':
              if (primaryKey && (secondaryKey || nameSpace)) {
                dispatch(
                  loadByParentListAndNameSpace({
                    parentId: primaryKey,
                    nameSpace: nameSpace ?? secondaryKey,
                    forceLoad: _forceLoad,
                    asRef
                  })
                )
              }
              break
            case 'siloALists':
              if ((siloNameSpace ?? nameSpace) && (siloValue ?? primaryKey)) {
                dispatch(
                  loadBySiloAList({
                    nameSpace: siloNameSpace ?? nameSpace,
                    siloValue: siloValue ?? primaryKey,
                    forceLoad: _forceLoad,
                    asRef
                  })
                )
              }
              break
            case 'siloBLists':
              if ((siloNameSpace ?? nameSpace) && (siloValue ?? primaryKey)) {
                dispatch(
                  loadBySiloBList({
                    nameSpace: siloNameSpace ?? nameSpace,
                    siloValue: siloValue ?? primaryKey,
                    forceLoad: _forceLoad,
                    asRef
                  })
                )
              }
              break
            case 'siloCLists':
              if ((siloNameSpace ?? nameSpace) && (siloValue ?? primaryKey)) {
                dispatch(
                  loadBySiloCList({
                    nameSpace: siloNameSpace ?? nameSpace,
                    siloValue: siloValue ?? primaryKey,
                    forceLoad: _forceLoad,
                    asRef
                  })
                )
              }
              break
            case 'siloDLists':
              if ((siloNameSpace ?? nameSpace) && (siloValue ?? primaryKey)) {
                dispatch(
                  loadBySiloDList({
                    nameSpace: siloNameSpace ?? nameSpace,
                    siloValue: siloValue ?? primaryKey,
                    forceLoad: _forceLoad,
                    asRef
                  })
                )
              }
              break
            case 'siloELists':
              if ((siloNameSpace ?? nameSpace) && (siloValue ?? primaryKey)) {
                dispatch(
                  loadBySiloEList({
                    nameSpace: siloNameSpace ?? nameSpace,
                    siloValue: siloValue ?? primaryKey,
                    forceLoad: _forceLoad,
                    asRef
                  })
                )
              }
              break
            case 'siloFLists':
              if ((siloNameSpace ?? nameSpace) && (siloValue ?? primaryKey)) {
                dispatch(
                  loadBySiloFList({
                    nameSpace: siloNameSpace ?? nameSpace,
                    siloValue: siloValue ?? primaryKey,
                    forceLoad: _forceLoad,
                    asRef
                  })
                )
              }
              break
            case 'siloGLists':
              if ((siloNameSpace ?? nameSpace) && (siloValue ?? primaryKey)) {
                dispatch(
                  loadBySiloGList({
                    nameSpace: siloNameSpace ?? nameSpace,
                    siloValue: siloValue ?? primaryKey,
                    forceLoad: _forceLoad,
                    asRef
                  })
                )
              }
              break
            case 'assignedToLists':
              if (primaryKey) {
                dispatch(
                  loadByAssignedToList({
                    assignedToId: primaryKey,
                    nameSpace: nameSpace,
                    forceLoad: _forceLoad,
                    asRef
                  })
                )
              }
              break
            case 'assignedFromLists':
              if (primaryKey) {
                dispatch(
                  loadByAssignedFromList({
                    assignedById: primaryKey,
                    nameSpace: nameSpace,
                    forceLoad: _forceLoad,
                    asRef
                  })
                )
              }
              break
            default:
              break
          }
      }
    } catch (error) {
      console.error('useLists error', error.message)
    }
  }, [
    shouldLoad,
    dispatch,
    listType,
    primaryKey,
    secondaryKey,
    nameSpace,
    siloNameSpace,
    siloValue,
    forceLoad,
    reloadTrigger,
    asRef,
    // normalized deps
    nType,
    nNamespace,
    nParentId,
    nNodeId,
    nValue,
    nName,
    layer,
    loadMode
  ])

  //  [obId]?.originObject || null, shallowEqual)

  const extCtor = itemExtension ?? extension

  const proxiedList = useMemo(() => {
    const target = listResult || {}

    // Helper to build filtered items array (applies search + key/value filters)
    const buildItems = () => {
      if (!target._root) return []

      let items = Array.from(target._root.entries()).map(([key, entry]) => {
        const obId = (entry && entry.obId) || key
        let _ob = objectData[obId]
        let include = true
        if (effectiveSearch && _ob?.s48FreeText && _ob.s48FreeText.indexOf(effectiveSearch) === -1) {
          include = false
        }
        if (effectiveSearch && !_ob?.s48FreeText) {
          include = false
        }
        if (include) {
          if (!_ob) _ob = { obId }

          let proxiedObj = new Proxy(_ob, {
            set(t, p, v) {
              dispatch(setProperty({ obId, key: p, value: v }))
              return true
            },
            get(t, p) {
              if (p === 'isEdited') return originState[obId]?.originObject?.hash !== _ob?.hash
              if (p === 'save') dispatch(objectFunctions.saveObject({ obId }))
              if (p === 'listExtension') {
                if (extCtor) {
                  return new extCtor(_ob)
                } else return null
              }
              if (['revertEdits', 'cancel', 'revert'].includes(p)) dispatch(objectFunctions.revertEdit({ obId }))
              return t[p]
            }
          })

          return proxiedObj
        }
        // If not included, return undefined so it can be filtered out
        return undefined
      })
      // Only filter out undefined if search is active (i.e. some items may be excluded)
      if (effectiveSearch) {
        items = items.filter(Boolean)
      }
      if (filterKey != null && filterValue != null) {
        items = items.filter(obj => obj[filterKey] === filterValue)
      }
      return items
    }
    // Lazy, per-instance cache so we don't rebuild items multiple times per access sequence
    let __itemsCache
    let __itemsCacheReady = false

    const ensureItems = () => {
      if (!__itemsCacheReady) {
        __itemsCache = buildItems()
        __itemsCacheReady = true
      }
      return __itemsCache
    }
    return new Proxy(target, {
      get(target, prop) {
        if (prop === 'reload') {
          return () => setReloadTrigger(prev => !prev)
        }

        if (prop === 'objectsMap') return target._root || {}
        if (prop === 'list') return target._root

        if (prop === 'objects' || prop === 'items') {
          return ensureItems()
        }
        // length/count always reflect the current visible objects (after applying search + optional filters)
        if (prop === 'length' || prop === 'count') {
          const items = ensureItems()
          return Array.isArray(items) ? items.length : 0
        }
        // Expose filteredCount (after applying search + filterKey/Value)
        if (prop === 'filteredCount') {
          const items = ensureItems()
          return Array.isArray(items) ? items.length : 0
        }
        // Whether a free-text search is applied
        if (prop === 'searchApplied') return Boolean(effectiveSearch)
        // Convenience alias for clarity at call sites
        if (prop === 'originalCount') return target._root?.size ?? 0
        return target[prop]
      }
    })
    // 🚨 only recreate when the *actual data* or filters change:
  }, [listResult, objectData, originState, filterKey, filterValue, effectiveSearch, extCtor])

  // Preserve legacy behavior: return null when disabled, but only after hooks are called
  if (__disabled) return null
  return proxiedList
}

// Lightweight wrapper hooks for clearer call sites (no behavior change)
export const useNamespaceList = ({ namespace, name, ...rest }) =>
  useLists({ listType: 'NAMESPACE', namespace, name, ...rest })

export const useParentList = ({ parentId, name, ...rest }) => useLists({ listType: 'PARENT', parentId, name, ...rest })

export const useParentNamespaceList = ({ parentId, namespace, ...rest }) =>
  useLists({ listType: 'PARENT_NAMESPACE', parentId, namespace, ...rest })

export const useWorkflowNodeList = ({ nodeId, ...rest }) => useLists({ listType: 'WORKFLOW_NODE', nodeId, ...rest })

export const useSiloList = ({ layer = 'A', namespace, value, ...rest }) =>
  useLists({ listType: 'SILO', layer, namespace, value, ...rest })

// "Ref" convenience wrappers: always request reference-backed lists (asRef: true)
export const useNamespaceListRef = ({ namespace, name, ...rest }) =>
  useNamespaceList({ namespace, name, asRef: true, ...rest })

export const useParentListRef = ({ parentId, name, ...rest }) => useParentList({ parentId, name, asRef: true, ...rest })

export const useParentNamespaceListRef = ({ parentId, namespace, ...rest }) =>
  useParentNamespaceList({ parentId, namespace, asRef: true, ...rest })

export const useWorkflowNodeListRef = ({ nodeId, ...rest }) => useWorkflowNodeList({ nodeId, asRef: true, ...rest })

export const useSiloListRef = ({ layer = 'A', namespace, value, ...rest }) =>
  useSiloList({ layer, namespace, value, asRef: true, ...rest })
