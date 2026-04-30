import * as gqlAPI from 'src/s48/Core/s48GQL/gqlAPI'
import * as logFuncs from './helperFuncs/logFuncs'
import * as objectStoreFuncs from 'src/s48/Store/slices/objects'
import { openWindow, closeWindow } from 'src/s48/Store/slices/windowmanager'
import * as workflowStoreFuncs from 'src/s48/Store/slices/workflow'
//import * as globalStoreFuncs from 'src/s48/Admin/s48Store/global'
import { cloneDeep } from 'lodash'

import { createWfInitObject } from './workflow/wfInitObject'

// Simple TTL dedupe to avoid double-processing same emit (local then remote echo)
const _wfDedupe = {
  byEid: new Map(), // eid -> expiresAt
  byObj: new Map(), // key (obId|vid|pid) -> expiresAt
  TTL_MS: 750
}

function _now() {
  return Date.now()
}

function _mkObjKey(obj) {
  const obId = obj?.obId || 'NULL'
  const vid = obj?.vid || 'NULL'
  const pid = obj?.parentId || 'NULL'
  return `${obId}|${vid}|${pid}`
}

function _seenAndMarkByEid(eid) {
  if (!eid) return false
  const t = _now()
  const exp = _wfDedupe.byEid.get(eid)
  if (exp && exp > t) return true
  _wfDedupe.byEid.set(eid, t + _wfDedupe.TTL_MS)
  return false
}

function _seenAndMarkByObj(obj) {
  const key = _mkObjKey(obj)
  const t = _now()
  const exp = _wfDedupe.byObj.get(key)
  if (exp && exp > t) return true
  _wfDedupe.byObj.set(key, t + _wfDedupe.TTL_MS)
  return false
}

// Determine candidate workflow root keys for an object using current trees
function _findWorkflowRootKeysForObject(state, obj) {
  try {
    const wfTrees = state?.workflow?.workflowTrees || {}
    const keys = []
    const pid = obj?.parentId
    const oid = obj?.obId
    for (const [rootKey, entry] of Object.entries(wfTrees)) {
      const pc = entry?.parentChildren || null
      const cp = entry?.childParent || null
      if (pc && pid && pc[pid]) {
        keys.push(rootKey)
        continue
      }
      if (cp && oid && cp[oid]) {
        keys.push(rootKey)
        continue
      }
      const flat = entry?.flatTree
      if (Array.isArray(flat)) {
        if (pid != null && flat.some(e => e?.parentId === pid)) {
          keys.push(rootKey)
          continue
        }
        if (oid != null && flat.some(e => (e?.children || []).some(ch => ch?.obId === oid))) {
          keys.push(rootKey)
          continue
        }
      }
    }
    if (keys.length) return keys
    if (obj?.wfId) return [obj.wfId]
    if (pid) return [pid]
    if (oid) return [oid]
    return []
  } catch {
    return []
  }
}

export const workflowMid = store => next => async action => {
  switch (action?.type) {
    case 'workflow/initializeWorkflow/pending': {
      //this is called when objects/loadObject iss called
      await handleInitializeWorkflow(store, action)
      break
    }
    case 'workflow/setObjectWFActions/pending': {
      await handleSetObjectWFActions(store, action)
      break
    }
    case 'workflow/executeWorkflowAction/pending': {
      await handleExecuteWorkflowAction(store, action)
      break
    }
    case 'workflow/loadWorkflowRoots/pending': {
      //this is called when objects/loadObject iss called
      await handleLoadWorkflowRoots(store, action)
      break
    }
    //ADMIN USE CASES

    case 'workflow/loadWorkflowTree/pending': {
      //this is called when objects/loadObject iss called
      await handleLoadWorkflowTree(store, action)
      break
    }
    case 'workflow/loadNode/pending': {
      //this is called when objects/loadObject is called
      await handleLoadNode(store, action)
      break
    }
    case 'workflow/updateNodeToTree/pending': {
      //this is called when objects/loadObject is called
      await handleUpdateNodeToTree(store, action)
      break
    }
    // Event-driven: react to local and remote emits that include object changes
    case 'rtu/processLocalEmit/pending': {
      try {
        const emitData = action?.meta?.arg?.emitData
        const object = emitData?.object
        // Debug: incoming local emit summary
        try {
          logFuncs.logd(action.type, '[WF] Local emit received', {
            eid: emitData?.eid,
            obId: object?.obId || emitData?.obId,
            vid: object?.vid || emitData?.vid,
            parentId: object?.parentId || emitData?.parentId,
            nameSpace: object?.nameSpace || emitData?.nameSpace
          })
          // Push to overlay panel for all likely roots
          const state = store?.getState?.()
          const rootKeys = _findWorkflowRootKeysForObject(state, object || emitData)
          rootKeys.forEach(rootId =>
            store.dispatch(
              workflowStoreFuncs.pushWorkflowDebugEvent({
                rootId,
                event: {
                  at: new Date().toISOString(),
                  type: 'local-emit',
                  msg: 'Local emit received',
                  data: {
                    eid: emitData?.eid,
                    obId: object?.obId || emitData?.obId,
                    parentId: object?.parentId || emitData?.parentId,
                    nameSpace: object?.nameSpace || emitData?.nameSpace
                  }
                }
              })
            )
          )
        } catch {}
        // Dedupe on eid and object identity
        if (_seenAndMarkByEid(emitData?.eid)) {
          try {
            logFuncs.logd(action.type, '[WF] Dedupe skip (eid)', { eid: emitData?.eid })
            const state = store?.getState?.()
            const rootKeys = _findWorkflowRootKeysForObject(state, object || emitData)
            rootKeys.forEach(rootId =>
              store.dispatch(
                workflowStoreFuncs.pushWorkflowDebugEvent({
                  rootId,
                  event: {
                    at: new Date().toISOString(),
                    type: 'dedupe',
                    msg: 'Skip local emit (eid)',
                    data: { eid: emitData?.eid }
                  }
                })
              )
            )
          } catch {}
          break
        }
        if (object && _seenAndMarkByObj(object)) {
          try {
            logFuncs.logd(action.type, '[WF] Dedupe skip (obId|vid|parentId)', {
              key: `${object?.obId || 'NULL'}|${object?.vid || 'NULL'}|${object?.parentId || 'NULL'}`
            })
            const state = store?.getState?.()
            const rootKeys = _findWorkflowRootKeysForObject(state, object)
            rootKeys.forEach(rootId =>
              store.dispatch(
                workflowStoreFuncs.pushWorkflowDebugEvent({
                  rootId,
                  event: {
                    at: new Date().toISOString(),
                    type: 'dedupe',
                    msg: 'Skip local emit (obj key)',
                    data: { obId: object?.obId, vid: object?.vid, parentId: object?.parentId }
                  }
                })
              )
            )
          } catch {}
          break
        }
        if (object && (object?.parentId || object?.obId)) {
          try {
            logFuncs.logd(action.type, '[WF] Updating workflow from local emit', {
              obId: object?.obId,
              parentId: object?.parentId,
              nameSpace: object?.nameSpace
            })
            const state = store?.getState?.()
            const rootKeys = _findWorkflowRootKeysForObject(state, object)
            rootKeys.forEach(rootId =>
              store.dispatch(
                workflowStoreFuncs.pushWorkflowDebugEvent({
                  rootId,
                  event: {
                    at: new Date().toISOString(),
                    type: 'update',
                    msg: 'Updating workflow from local emit',
                    data: { obId: object?.obId, parentId: object?.parentId }
                  }
                })
              )
            )
          } catch {}
          await handleUpdateWorkflowObject(store, {
            type: 'workflow/updateWorkflowObject/pending',
            meta: { arg: { object } }
          })
        } else {
          try {
            logFuncs.logd(action.type, '[WF] Local emit ignored (no relevant object keys)')
            const state = store?.getState?.()
            const rootKeys = _findWorkflowRootKeysForObject(state, object || emitData)
            rootKeys.forEach(rootId =>
              store.dispatch(
                workflowStoreFuncs.pushWorkflowDebugEvent({
                  rootId,
                  event: {
                    at: new Date().toISOString(),
                    type: 'ignore',
                    msg: 'Local emit ignored (no relevant object keys)'
                  }
                })
              )
            )
          } catch {}
        }
      } catch {}
      break
    }
    case 'rtu/processRemoteEmit/pending': {
      try {
        const emitData = action?.meta?.arg?.emitData
        let object = emitData?.object

        // Construct minimal objectInfo and then resolve to full object if needed
        let objOrInfo =
          object ||
          (emitData?.obId
            ? { obId: emitData.obId, vid: emitData?.vid, parentId: emitData?.parentId, nameSpace: emitData?.nameSpace }
            : null)
        // Debug: incoming remote emit summary
        try {
          const src = objOrInfo || {}
          logFuncs.logd(action.type, '[WF] Remote emit received', {
            eid: emitData?.eid,
            obId: src?.obId,
            vid: src?.vid,
            parentId: src?.parentId,
            nameSpace: src?.nameSpace,
            hasInlineObject: !!object
          })
          // Panel log under candidate roots
          const state0 = store?.getState?.()
          const remoteRoots = _findWorkflowRootKeysForObject(state0, src)
          remoteRoots.forEach(rootId =>
            store.dispatch(
              workflowStoreFuncs.pushWorkflowDebugEvent({
                rootId,
                event: {
                  at: new Date().toISOString(),
                  type: 'remote-emit',
                  msg: 'Remote emit received',
                  data: {
                    eid: emitData?.eid,
                    obId: src?.obId,
                    parentId: src?.parentId,
                    nameSpace: src?.nameSpace,
                    hasInlineObject: !!object
                  }
                }
              })
            )
          )
        } catch {}
        // Dedupe on eid and object identity
        if (_seenAndMarkByEid(emitData?.eid)) {
          try {
            logFuncs.logd(action.type, '[WF] Dedupe skip (eid)', { eid: emitData?.eid })
            const state1 = store?.getState?.()
            const rootKeys1 = _findWorkflowRootKeysForObject(state1, objOrInfo || emitData)
            rootKeys1.forEach(rootId =>
              store.dispatch(
                workflowStoreFuncs.pushWorkflowDebugEvent({
                  rootId,
                  event: {
                    at: new Date().toISOString(),
                    type: 'dedupe',
                    msg: 'Skip remote emit (eid)',
                    data: { eid: emitData?.eid }
                  }
                })
              )
            )
          } catch {}
          break
        }
        if (objOrInfo && _seenAndMarkByObj(objOrInfo)) {
          try {
            logFuncs.logd(action.type, '[WF] Dedupe skip (obId|vid|parentId)', {
              key: `${objOrInfo?.obId || 'NULL'}|${objOrInfo?.vid || 'NULL'}|${objOrInfo?.parentId || 'NULL'}`
            })
            const state2 = store?.getState?.()
            const rootKeys2 = _findWorkflowRootKeysForObject(state2, objOrInfo)
            rootKeys2.forEach(rootId =>
              store.dispatch(
                workflowStoreFuncs.pushWorkflowDebugEvent({
                  rootId,
                  event: {
                    at: new Date().toISOString(),
                    type: 'dedupe',
                    msg: 'Skip remote emit (obj key)',
                    data: { obId: objOrInfo?.obId, vid: objOrInfo?.vid, parentId: objOrInfo?.parentId }
                  }
                })
              )
            )
          } catch {}
          break
        }
        // Resolve to full object if parentId is missing
        if (objOrInfo && (!objOrInfo.parentId || !objOrInfo.nameSpace)) {
          try {
            const state = store?.getState?.()
            const cached = state?.objects?.objectData?.[objOrInfo.obId]
            if (cached) {
              objOrInfo = { ...cached }
            } else {
              const res = await gqlAPI.gqlAPIGetById(objOrInfo.obId, false)
              if (res?.object) {
                objOrInfo = { ...res.object }
                // cache for downstream consumers
                store.dispatch(objectStoreFuncs.updateObject({ object: res.object }))
              }
            }
          } catch (e) {
            // no-op; best-effort fetch
          }
        }
        if (objOrInfo && (objOrInfo?.parentId || objOrInfo?.obId)) {
          try {
            logFuncs.logd(action.type, '[WF] Updating workflow from remote emit', {
              obId: objOrInfo?.obId,
              parentId: objOrInfo?.parentId,
              nameSpace: objOrInfo?.nameSpace
            })
            const state3 = store?.getState?.()
            const rootKeys3 = _findWorkflowRootKeysForObject(state3, objOrInfo)
            rootKeys3.forEach(rootId =>
              store.dispatch(
                workflowStoreFuncs.pushWorkflowDebugEvent({
                  rootId,
                  event: {
                    at: new Date().toISOString(),
                    type: 'update',
                    msg: 'Updating workflow from remote emit',
                    data: { obId: objOrInfo?.obId, parentId: objOrInfo?.parentId }
                  }
                })
              )
            )
          } catch {}
          await handleUpdateWorkflowObject(store, {
            type: 'workflow/updateWorkflowObject/pending',
            meta: { arg: { object: objOrInfo } }
          })
        } else {
          try {
            logFuncs.logd(action.type, '[WF] Remote emit ignored (no relevant object keys)')
            const state4 = store?.getState?.()
            const rootKeys4 = _findWorkflowRootKeysForObject(state4, objOrInfo || emitData)
            rootKeys4.forEach(rootId =>
              store.dispatch(
                workflowStoreFuncs.pushWorkflowDebugEvent({
                  rootId,
                  event: {
                    at: new Date().toISOString(),
                    type: 'ignore',
                    msg: 'Remote emit ignored (no relevant object keys)'
                  }
                })
              )
            )
          } catch {}
        }
      } catch {}
      break
    }
    // other cases handled below
  }

  const result = next(action)
  return result
}

const handleInitializeWorkflow = async (store, action) => {
  try {
    const { dispatch } = store
    const params = action.meta.arg
    logFuncs.logd(action.type, `handleInitializeWorkflow PARAMS:`, params)

    const dynamicAction = params?.dynamicAction ?? params?.data
    if (!dynamicAction) {
      throw new Error(`handleInitializeWorkflow needs a dynamicAction passed into it using 'data' or 'dynamicAction`)
    }

    const wfId = dynamicAction?.wfId ?? params?.wfId
    if (!wfId) {
      throw new Error(`A wfId needs to be provided in the dyanmic action`)
    }

    const openObjWindow = params?.openWindow ?? dynamicAction?.openWindow ?? true
    const objectIn = dynamicAction?.object ?? params?.object

    const wfInit = createWfInitObject(wfId)
    if (objectIn) {
      for (const [key, value] of Object.entries(objectIn)) {
        wfInit.setProperty(key, value)
      }
    }

    logFuncs.logd(action.type, `Workflow init object`, wfInit)

    const wfRootId = wfInit.obId
    const wfActionQueryResult = await gqlAPI.gqlAPIGetById(wfRootId)
    if (!wfActionQueryResult.object) {
      //check if user can access the workflow first
      throw new Error(`${reducerName}/initializeWorkflow : You do not have permission to access this workflow`)
    } else {
      logFuncs.logd(action.type, `Found workflow root`, wfActionQueryResult.object)
    }

    //logd("Found workflow instance")
    //logd("Calling gqlAPI.gqlAPIWorkflowInit")
    const result = await gqlAPI.gqlAPIWorkflowInit(wfRootId, wfInit.propsAsString(), wfInit?.emittype)

    logFuncs.logd(action.type, 'result', result)

    if (result.object) {
      await dispatch(objectStoreFuncs.updateObject({ object: result.object }))
      dispatch(workflowStoreFuncs.loadNode({ object: result.object }))
      if (openObjWindow === true) {
        dispatch(openWindow({ obId: result.object.obId }))
      }
    }
  } catch (error) {
    logFuncs.loge(action.type, `Error in handleInitializeWorkflow`, error.message)
  }
}

const handleLoadWorkflowRoots = async (store, action) => {
  try {
    const { dispatch } = store
    const { workflow } = store.getState()
    const params = action.meta.arg
    if (!workflow.workflowRoots && params?.forceLoad !== true) {
      const roots = await gqlAPI.gqlAPIListByNameSpaceAndName('S48.SYS.WF.ROOT')
      if (roots.objects) {
        dispatch(workflowStoreFuncs.setWorkflowRootsListState({ data: roots.objects }))
      } else {
        dispatch(workflowStoreFuncs.setWorkflowRootsListState({ data: [] }))
      }
    }
  } catch (error) {
    logFuncs.loge(action.type, '', error.message)
  }
}

const handleLoadWorkflowTree = async (store, action) => {
  const { dispatch } = store
  const { workflow } = store.getState()
  const params = action.meta.arg

  const { obId } = params

  try {
    if (!workflow?.workflowTrees[obId] || params?.forceLoad === true) {
      const result = await gqlAPI.gqlAPIListTree(obId) //this is the raw format that comes back from the query.
      //logFuncs.logd(action.type, `gqlAPI.gqlAPIListTree(obId) result`, result)
      const apiTree = result.tree

      console.log('[WF] result.tree:apiTreeLoaded', result.tree)

      // Pre-hydrate the objects store with all unique child objects from the API tree
      try {
        const state = store?.getState?.()
        const existing = state?.objects?.objectData || {}
        const seen = new Set()
        const childObjects = []
        const flatEntries = Array.isArray(apiTree) ? apiTree : []
        flatEntries.forEach(entry => {
          const kids = Array.isArray(entry.children) ? entry.children : []
          kids.forEach(obj => {
            const id = obj?.obId
            if (!id || seen.has(id)) return //will not push duplicates
            seen.add(id)
            // Push if missing or version differs
            if (!existing[id] || existing[id]?.vid !== obj?.vid) childObjects.push(obj)
          })
        })
        console.log('[WF] loadWorkflowTree:preReturn:hydratePlan childObjects', childObjects)
        if (childObjects.length > 0) {
          dispatch(objectStoreFuncs.addObjectsToStore({ objects: childObjects, deferOrigin: true }))
          try {
            console.log('[WF] loadWorkflowTree:preReturn:addObjectsToStore', { count: childObjects.length })
          } catch {}
        }
      } catch (e) {
        console.log(`❌ [WF] loadWorkflowTree:preReturn:hydratePlan error`, e?.message)
      }

      const structureMap = buildStructures(result.tree)
      const structure = structureMapToObject(structureMap)
      // Persist only canonical structure; the hook derives adjacency and diagram
      dispatch(
        workflowStoreFuncs.setNestedTreeState({
          wfId: obId,
          flatTree: null,
          nestedTree: null,
          structure,
          currentRoot: obId
        })
      )
    }
  } catch (error) {
    console.log(`❌ [WF] loadWorkflowTree:preReturn:hydratePlan error`, error?.message)
  }
}

const buildStructures = queryTree => {
  // Build a structure map that mirrors incoming entries but replaces child objects with pointers to objStore
  // Input: flat array like [{ parentId, children: [ { obId, ... } ] }, ...]
  // Output: Map<parentId, { ...entry, children: [ { obId } ] }>
  try {
    const structureMap = new Map()
    const flat = Array.isArray(queryTree) ? queryTree : queryTree ? [queryTree] : []

    flat.forEach(entry => {
      const parentId = entry?.parentId ?? entry?.id ?? entry?.obId ?? null
      const children = Array.isArray(entry?.children) ? entry.children : []

      // Replace heavy child payloads with lightweight pointers
      const pointerChildren = children
        .map(child => {
          const id = child?.obId ?? child?.id
          if (!id) return null
          // Keep essential reference fields for consumer convenience
          const vid = child?.vid
          const objName = child?.objName
          const nameSpace = child?.nameSpace
          return { obId: id, vid, objName, nameSpace }
        })
        .filter(Boolean)

      // Create a shallow clone of entry and override children with pointers only
      const cloned = { ...entry, children: pointerChildren }

      structureMap.set(parentId, cloned)
    })

    console.log('[WF] buildStructures:structureMap', { size: structureMap.size })
    // Detailed entries output: array of [parentId, entryClone]
    try {
      const entriesArray = Array.from(structureMap.entries())
      console.log('[WF] buildStructures:entries', entriesArray)
      // Compact preview table: parentId -> childIds

      const preview = entriesArray.map(([pid, entry]) => ({
        parentId: pid,
        childCount: Array.isArray(entry?.children) ? entry.children.length : 0,
        childIds: Array.isArray(entry?.children) ? entry.children.map(c => c?.obId) : []
      }))
      // console.table is handy in devtools
      console.table(preview)
    } catch (logErr) {
      console.log('[WF] buildStructures:logError', logErr?.message)
    }
    return structureMap
  } catch (e) {
    console.log('❌ [WF] buildStructures:error', e?.message)
    return new Map()
  }
}

// Convert structureMap (parentId -> entry with children pointers) to GoJS node/link arrays
// Nodes are pointer-only: { key, obId, text, vid, nameSpace, objName }
// Links: { from, to }
function buildDiagramModel(structureMap, objectData) {
  const nodeSet = new Set()
  const nodes = []
  const links = []

  // Pre-index child pointer meta from the structure for fallback when objectData is missing
  const pointerMeta = new Map() // obId -> { vid, objName, nameSpace }
  try {
    for (const [, entry] of structureMap.entries()) {
      const children = Array.isArray(entry?.children) ? entry.children : []
      children.forEach(ch => {
        if (!ch?.obId) return
        const { obId, vid, objName, nameSpace } = ch
        if (!pointerMeta.has(obId)) pointerMeta.set(obId, { vid, objName, nameSpace })
      })
    }
  } catch {}

  // Collect all ids that should become nodes
  const parentIds = []
  try {
    for (const [parentId, entry] of structureMap.entries()) {
      parentIds.push(parentId)
      const children = Array.isArray(entry?.children) ? entry.children : []
      children.forEach(ch => {
        if (!ch?.obId) return
        // Links from parent -> child (skip if parentId is null/undefined)
        if (parentId != null) links.push({ from: parentId, to: ch.obId })
      })
    }
  } catch {}

  // Build a set of all obIds encountered (parents + children)
  const allIds = new Set()
  parentIds.forEach(id => {
    if (id != null) allIds.add(id)
  })
  try {
    for (const [, entry] of structureMap.entries()) {
      const children = Array.isArray(entry?.children) ? entry.children : []
      children.forEach(ch => {
        if (ch?.obId) allIds.add(ch.obId)
      })
    }
  } catch {}

  // Emit nodes with pointer-only properties; prefer objectData, fallback to pointerMeta
  for (const obId of allIds) {
    if (nodeSet.has(obId)) continue
    nodeSet.add(obId)
    const obj = objectData?.[obId] || {}
    const meta = pointerMeta.get(obId) || {}
    const vid = obj?.vid ?? meta?.vid ?? null
    const nameSpace = obj?.nameSpace ?? meta?.nameSpace ?? null
    const objName = obj?.objName ?? meta?.objName ?? obId
    nodes.push({ key: obId, obId, text: objName, objName, vid, nameSpace })
  }

  return { nodeArray: nodes, linkArray: links }
}

// Convert a Map(parentId -> entry) to a plain serializable object
function structureMapToObject(structureMap) {
  try {
    const obj = {}
    for (const [pid, entry] of structureMap.entries()) {
      // Skip if parentId is null/undefined; these are typically roots and derivable via adjacency
      if (pid == null) continue
      obj[pid] = entry
    }
    return obj
  } catch (e) {
    return {}
  }
}

// Rebuild a structure object from flat entries
function structureFromFlat(flat) {
  try {
    const structure = {}
    ;(flat || []).forEach(entry => {
      const pid = entry?.parentId
      if (pid == null) return
      // Ensure children remain pointer-only minimal shape

      const children = Array.isArray(entry?.children)
        ? entry.children
            .map(ch =>
              ch?.obId ? { obId: ch.obId, vid: ch?.vid, objName: ch?.objName, nameSpace: ch?.nameSpace } : null
            )
            .filter(Boolean)
        : []
      structure[pid] = { ...entry, children }
    })
    return structure
  } catch (e) {
    return {}
  }
}

const handleLoadNode = async (store, action) => {
  try {
    const { dispatch } = store
    const { workflow } = store.getState()
    const params = action.meta.arg
    //logFuncs.logd(action.type, `params in`, params)
    const object = params?.object ?? params?.data

    if (object?.nodeId && object.nodeId !== '') {
      let wfNode = workflow?.nodes?.object?.nodeId

      if (!wfNode) {
        //logFuncs.logd(action.type, `Getting node`, params)
        const nodeResult = await gqlAPI.gqlAPIGetById(object.nodeId, false)
        wfNode = nodeResult.object
        if (wfNode) {
          //logFuncs.logd(action.type, `Node found`, params)
          if (wfNode.nameSpace === 'S48.SYS.WF.NODE' || wfNode.nameSpace === 'S48.SYS.WF.ROOT') {
            let actions = await getNodeActions(wfNode, action)
            //logFuncs.logd(action.type, `Sctions loaded`, actions)
            dispatch(workflowStoreFuncs.addNodeToState({ node: wfNode, actions }))
            dispatch(workflowStoreFuncs.setObjectWFActions({ object: object, actions }))
          } else {
            logFuncs.logw(action.type, 'STORE WARN. Node is not a user node!')
          }
        } else {
          logFuncs.logw(action.type, 'No workflow node can be found for the ID', object.nodeId)
        }
      } else {
        //logFuncs.logd(action.type, `!!!!!!!!!!!!!! Node already in store - set the objects actions`, params)
        dispatch(workflowStoreFuncs.setObjectWFActions({ object: object, actions: wfNode.actions }))
      }
    } else {
      logFuncs.logv(action.type, `getWorkflowForObject passed in object was null or not in a workflow`)
    }
  } catch (error) {
    logFuncs.loge(action.type, `processWorkflowNodeMid`, error.message)
  }
}

const handleUpdateNodeToTree = async (store, action) => {
  try {
    const { dispatch } = store
    const params = action.meta.arg
    const key = params?.key ?? params?.obId
    const object = params?.object ?? params?.data

    const { workflow } = store.getState()
    const workflowEntry = workflow.workflowTrees[key]
    const existingTree = workflowEntry.tree

    //logFuncs.logd(action.type, 'existingTree', existingTree)
    //const updatedTree = updateNodeInTree(key, existingTree, object)
    //logFuncs.logd(action.type, 'updated tree', updatedTree)
    //dispatch(workflowStoreFuncs.setNestedTreeState({ wfId: key, data: updatedTree, obIdArray: workflowEntry.obIdList }))
  } catch (error) {
    logFuncs.loge(action.type, 'handleUpdateNodeToTree', error.message)
  }
}

const treeStateUpdate = async (store, action, object, createNested = true) => {
  const { dispatch } = store
  const { workflow } = store.getState()
  const params = action.meta.arg
  const rootId = params?.rootId
  if (!rootId)
    throw new Error(
      `${action.type} rootId must be passed in as 'rootId'. Root Id is the root of the tree in the state. IT  MUST BE THE ROOT`
    )

  const entry = workflow.workflowTrees[rootId]
  if (!entry) return

  const flatBefore = entry.flatTree || []
  const flatAfter = updateFlatTree(flatBefore, object)
  const structure = structureFromFlat(flatAfter)
  const { parentChildren, childParent, roots } = buildAdjacencyFromStructure(structure)

  logFuncs.logd(action.type, 'treeStateUpdate new tree (sizes)', {
    flatParents: flatAfter?.length || 0,
    roots: roots?.length || 0
  })

  dispatch(
    workflowStoreFuncs.setNestedTreeState({
      wfId: rootId,
      flatTree: null,
      nestedTree: null,
      structure,
      parentChildren,
      childParent,
      roots,
      currentRoot: entry?.currentRoot ?? rootId
    })
  )
  try {
    const state = store?.getState?.()
    const objectData = state?.objects?.objectData || {}
    const structureMap = new Map(Object.entries(structure))
    const { nodeArray, linkArray } = buildDiagramModel(structureMap, objectData)
    dispatch(workflowStoreFuncs.setDiagramState({ rootId, nodeArray, linkArray }))
  } catch {}
  try {
    const state = store?.getState?.()
    const objectData = state?.objects?.objectData || {}
    const structureMap = new Map(Object.entries(structure))
    const { nodeArray, linkArray } = buildDiagramModel(structureMap, objectData)
    dispatch(workflowStoreFuncs.setDiagramState({ rootId, nodeArray, linkArray }))
  } catch {}
}

const handleUpdateWorkflowObject = async (store, action) => {
  //handles updates of an object locally or remotely to reflect changes
  try {
    const { dispatch } = store
    const params = action.meta.arg
    const object = params?.object ?? params?.data
    const { workflow } = store.getState()
    //iterate each key in workflow.workflowTrees and the obIdArray by obId OR parentId
    //to look for the tree that has the object...

    // logFuncs.logd(action.type, 'handleUpdateWorkflowObject for object', object)

    for (const [key, obj] of Object.entries(workflow.workflowTrees)) {
      const flat = obj?.flatTree
      const structureExisting = obj?.structure
      if (!Array.isArray(flat) && !structureExisting) continue

      // Build a quick lookup of all obIds present in this tree
      const obIdSet = new Set()
      if (Array.isArray(flat)) {
        flat.forEach(entry => {
          ;(entry.children || []).forEach(child => obIdSet.add(child.obId))
        })
      }
      if (structureExisting) {
        Object.values(structureExisting).forEach(entry => {
          ;(entry.children || []).forEach(child => obIdSet.add(child.obId))
        })
      }

      const parentInTree = Array.isArray(flat)
        ? flat.some(entry => entry.parentId === object.parentId)
        : !!structureExisting?.[object.parentId]
      const byRootMatch = key === object.parentId // adding directly under root
      const byObIdPresence = obIdSet.has(object.parentId) || obIdSet.has(object.obId) // update or sibling of known parent

      if (parentInTree || byRootMatch || byObIdPresence) {
        let structure
        if (Array.isArray(flat)) {
          const updatedTree = updateFlatTree(flat, object)
          structure = structureFromFlat(updatedTree)
        } else {
          structure = updateStructureWithObject(structureExisting, object)
        }
        // Recompute adjacency maps for this root
        const { parentChildren, childParent, roots } = buildAdjacencyFromStructure(structure)
        dispatch(
          workflowStoreFuncs.setNestedTreeState({
            wfId: key,
            flatTree: null,
            nestedTree: null,
            structure,
            parentChildren,
            childParent,
            roots,
            currentRoot: obj?.currentRoot ?? key
          })
        )
        try {
          const state2 = store?.getState?.()
          const objectData2 = state2?.objects?.objectData || {}
          const structureMap2 = new Map(Object.entries(structure))
          const { nodeArray, linkArray } = buildDiagramModel(structureMap2, objectData2)
          dispatch(workflowStoreFuncs.setDiagramState({ rootId: key, nodeArray, linkArray }))
        } catch {}
      }
    }
  } catch (error) {
    logFuncs.loge(action.type, '>> handleUpdateWorkflowObject', error.message)
  }
}

const handleInsertNode = async (store, action) => {
  try {
  } catch (error) {
    logFuncs.loge(action.type, '', error.message)
  }
}

const handleMoveNode = async (store, action) => {
  try {
    //TODO: Implement move node and UPDATE the state
    const { dispatch } = store
    const { objects } = store.getState()
    const params = action.meta.arg
    const { rootId, parentId, obId } = params
    logFuncs.logd(action.type, 'handleMoveObject', params)
    if (!obId) throw new Error(`${action.type} obId must be passed in as 'obId'`)
    if (!parentId) throw new Error(`${action.type} parentId must be passed in as 'parentId'`)

    let objToMove = objects.objectData[obId] //first see if we can get from cache

    if (!objToMove) {
      //if not call API
      const objectQuery = await gqlAPI.gqlAPIGetById(obId, false)
      if (objectQuery.statusCode === 200 && objectQuery.object) {
        logFuncs.logd(action.type, 'Object retrieved from API', objectQuery.object)
        objToMove = objectQuery.object
      } else {
        logFuncs.loge(action.type, 'Failed to load object from API', objectQuery)
      }
    }
    if (objToMove) {
      logFuncs.logd(action.type, 'Calling gqlAPIMoveObject', objToMove)
      const moveResult = await gqlAPI.gqlAPIMoveObject(parentId, objToMove.obId)
      logFuncs.logd(action.type, 'Move result', moveResult)
      const object = moveResult.object
      //OK: Up to here the object has been moved in the back end successfully
      //The back end will emit that there was an edit to the object in the save funciton
      await treeStateUpdate(store, action, object)
    } else {
      logFuncs.loge(action.type, 'Failed to load object to move from API', objectQuery)
    }
  } catch (error) {
    logFuncs.loge(action.type, '', error.message)
  }
}

const handleRemoveNode = async (store, action) => {
  try {
    const { dispatch } = store
    const { workflow } = store.getState()
    const params = action.meta.arg
    const { rootId, obId } = params || {}
    if (!rootId) throw new Error(`${action.type} rootId is required`)
    if (!obId) throw new Error(`${action.type} obId is required`)

    const entry = workflow.workflowTrees[rootId]
    if (!entry) return

    const flatBefore = entry.flatTree || []
    const flatAfter = removeFromFlatTree(flatBefore, obId)
    const structure = structureFromFlat(flatAfter)
    const { parentChildren, childParent, roots } = buildAdjacencyFromStructure(structure)

    dispatch(
      workflowStoreFuncs.setNestedTreeState({
        wfId: rootId,
        flatTree: null,
        nestedTree: null,
        structure,
        parentChildren,
        childParent,
        roots,
        currentRoot: entry?.currentRoot ?? rootId
      })
    )
  } catch (error) {
    logFuncs.loge(action.type, '', error.message)
  }
}

const handleClipboardNode = async (store, action) => {
  try {
  } catch (error) {
    logFuncs.loge(action.type, '', error.message)
  }
}

const handleSetObjectWFActions = async (store, action) => {
  //payalod; object: object, node: wfNode, actions
  //this is here to perhaps do some logic on what shoudl show and not show....
  try {
    const { dispatch } = store
    const params = action.meta.arg
    const object = params.object
    const actions = params.actions
    dispatch(workflowStoreFuncs.addObjectActionsToState({ object, actions }))
  } catch (error) {
    logFuncs.loge(action.type, `Error`, error.message)
  }
}

const handleExecuteWorkflowAction = async (store, action) => {
  const { dispatch } = store
  const params = action.meta.arg
  logFuncs.logd(action.type, 'handleExecuteWorkflowAction action:', params)
  try {
    const action = params.action
    let object = params?.object ?? params?.data ?? params?.formObject
    if (!action) {
      throw new Error(`${action.type} ...action must be passed into the params`)
    }
    if (!object) {
      throw new Error(`${action.type} ... object must be passed into the params`)
    }

    dispatch(
      objectStoreFuncs.setProcesingMessageState({
        obId: object.obId,
        message: action?.processingtext ?? 'Executing workflow. Please wait...'
      })
    )

    let objectToWF = null
    if (action?.savewfobject !== 'false') {
      //save any changes...
      //logd("Saving object before proceding!")
      objectToWF = await gqlAPI.gqlAPISaveObjectAndEmit(object, {})
    } else {
      objectToWF = object
    }
    //DO NOT USE object now
    //set the window processing text

    //emit that a workflow has been triggered (IF THERE IS ANOTHER WATCHER)

    //if action wants to save the object before moving fwd...
    //we save and get new object back (only do this if the hashes dont match)

    //execute the API call - this is the core purpose. Lets do this first...
    const wfObjectResult = await gqlAPI.gqlAPIWorkflowInteraction(action.obId, objectToWF.obId, objectToWF.vid)

    //logFuncs.logd(action.type, 'WORKFLOW result!', wfObjectResult)
    //logFuncs.logd('WORKFLOW result!', wfObjectResult)
    if (wfObjectResult.object) {
      dispatch(objectStoreFuncs.updateObject({ data: wfObjectResult.object }))
      dispatch(workflowStoreFuncs.loadNode({ object: wfObjectResult.object }))
    }

    dispatch(objectStoreFuncs.setProcesingMessageState({ obId: object.obId, message: null }))
    //TODO: close window if action.closewindow

    //close window if required
    if (action.closewindow === 'true') {
      dispatch(closeWindow({ obId: wfObjectResult?.object?.obId }))
    }
    // we need to update the object in objects
  } catch (error) {
    logFuncs.loge(action.type, 'Error executing a workflow action', error.message)
  }
}

const getNodeActions = async (node, action) => {
  try {
    if (node.nameSpace === 'S48.SYS.WF.NODE' || node.nameSpace === 'S48.SYS.WF.ROOT') {
      //we are ensuring that the node is a node
      const childrenResult = await gqlAPI.gqlAPIListByParentAndName(node.obId) //TODO: USE PARENT NAMESPACE INDEX then we dont have to iterate
      const actionList = []
      childrenResult.objects.forEach(obj => {
        if (
          (obj.nameSpace === 'S48.SYS.WF.ACTION' || obj.nameSpace === 'S48.SYS.WF.ROOTACTION') &&
          obj?.hide !== 'true'
        ) {
          actionList.push(obj)
        }
      })
      return actionList
    }
  } catch (error) {
    logFuncs.loge(action.type, `Error listing actions for node`, node)
  }
}

const nestTreeData = (wfId, data) => {
  logFuncs.logd('nestTreeData', 'wfId', wfId)
  try {
    const dataMap = new Map()
    const obIds = []

    data.forEach(item => {
      item.children.forEach(child => {
        const newItem = { ...child, children: [], title: '', expanded: true, open: true, wfId: wfId }
        dataMap.set(child.obId, newItem)
        obIds.push(child.obId)
      })
    })

    const root = dataMap.get(data[0].children[0].obId)

    data.forEach(item => {
      item.children.forEach(child => {
        if (child.obId !== root.obId) {
          const parent = dataMap.get(child.parentId)
          if (parent) {
            parent.children.push(dataMap.get(child.obId))
          }
        }
      })
    })

    return { nested: [root], obIds }
  } catch (error) {
    console.warn('Error nesting tree data', error.message)
  }
}

const updateFlatTree = (flatTree, newObject) => {
  try {
    // work on a cloned array to preserve immutability
    const updated = cloneDeep(flatTree || [])

    // 1) Remove the node from any old parent it may be under
    let foundOld = false
    updated.forEach(entry => {
      if (!Array.isArray(entry.children)) entry.children = []
      const idx = entry.children.findIndex(ch => ch.obId === newObject.obId)
      if (idx >= 0) {
        entry.children.splice(idx, 1)
        foundOld = true
      }
    })

    // 2) Ensure there's an entry for the new parentId
    let parentEntry = updated.find(e => e.parentId === newObject.parentId)
    if (!parentEntry) {
      parentEntry = { parentId: newObject.parentId, children: [] }
      updated.push(parentEntry)
    }

    // 3) Upsert the node under the new parent with pointer-only child shape

    const pointerChild = {
      obId: newObject.obId,
      vid: newObject?.vid,
      objName: newObject?.objName,
      nameSpace: newObject?.nameSpace
    }
    const existingIdx = parentEntry.children.findIndex(ch => ch.obId === newObject.obId)
    if (existingIdx >= 0) parentEntry.children[existingIdx] = pointerChild
    else parentEntry.children.push(pointerChild)

    return updated
  } catch (error) {
    console.error(`updateFlatTree`, error.message)
    return flatTree
  }
}

// Remove a node (and any descendants) from flat tree representation
function removeFromFlatTree(flatTree, removeObId) {
  try {
    const updated = cloneDeep(flatTree || [])
    // Build quick child map to identify descendants
    const childMap = new Map()
    updated.forEach(entry => {
      const kids = Array.isArray(entry.children) ? entry.children : []
      childMap.set(
        entry.parentId,
        kids.map(k => k.obId)
      )
    })
    // Collect all nodes to remove: target + descendants
    const toRemove = new Set()
    const stack = [removeObId]
    while (stack.length) {
      const id = stack.pop()
      if (toRemove.has(id)) continue
      toRemove.add(id)
      const kids = childMap.get(id) || []
      kids.forEach(k => stack.push(k))
    }
    // Remove children from all parent entries and keep pointer-only shape
    updated.forEach(entry => {
      entry.children = (entry.children || [])
        .filter(ch => !toRemove.has(ch.obId))
        .map(ch => (ch?.obId ? { obId: ch.obId, vid: ch?.vid, objName: ch?.objName, nameSpace: ch?.nameSpace } : ch))
    })
    return updated
  } catch (e) {
    return flatTree
  }
}

const insertIntoTree = (tree, newNode) => {
  const searchAndInsert = node => {
    if (node.obId === newNode.parentId) {
      node.children.push({ ...newNode, children: [], title: '', expanded: true, open: true })
      return true
    }
    for (let child of node.children) {
      if (searchAndInsert(child)) return true
    }
    return false
  }

  tree.forEach(rootNode => searchAndInsert(rootNode))
  return tree
}

const updateNodeInTree = (tree, updatedNodeIn) => {
  // try {
  //   let updatedNode = updatedNodeIn.clone()
  //   console.log('updateNodeInTree updatedNode', updatedNode)
  //   const searchAndUpdate = (node, parentNode = null) => {
  //     if (!node) return false
  //     // Check if the node itself is the one to be updated
  //     if (node.obId === updatedNode.obId) {
  //       console.log('REMOVING AND REINSERTING TREE NODE')
  //       removeAndReinsert(node, parentNode, updatedNode)
  //       return true
  //     }
  //     // Recursively search in children
  //     if (node.children && node.children.length > 0) {
  //       for (const child of node.children) {
  //         if (searchAndUpdate(child, node)) return true
  //       }
  //     }
  //     return false
  //   }
  //   const removeAndReinsert = (currentNode, parentNode, newNode) => {
  //     // Preserve existing children and assign updated properties
  //     console.log('>>>>> DO INSERT AND REPLACE.... newNode', newNode)
  //     newNode.setChildren(currentNode?.children ?? [])
  //     console.log('>>>>> After add children prop.... newNode', newNode)
  //     //const nodeWithChildren = { ...newNode, children: currentNode.children || [] }
  //     // Remove the node from its current parent
  //     removeNodeFromTree(parentNode, currentNode.obId)
  //     // Reinsert the node under the new parent
  //     insertIntoTree(tree, newNode)
  //   }
  //   const removeNodeFromTree = (parentNode, obId) => {
  //     if (!parentNode) {
  //       // Removing root node
  //       if (tree.obId === obId) {
  //         // Replace root node with an empty object or handle accordingly
  //         Object.assign(tree, {})
  //       }
  //     } else {
  //       parentNode.children = parentNode.children.filter(child => child.obId !== obId)
  //     }
  //   }
  //   const insertIntoTree = (node, nodeToInsert) => {
  //     if (nodeToInsert.parentId === null || nodeToInsert.parentId === undefined) {
  //       // Insert at the root level
  //       if (Array.isArray(node)) {
  //         node.push(nodeToInsert)
  //       } else {
  //         // If tree is an object, and we're inserting at root, replace tree's properties
  //         Object.assign(node, nodeToInsert)
  //       }
  //       return true
  //     }
  //     if (node.obId === nodeToInsert.parentId) {
  //       node.children = node.children || []
  //       node.children.push(nodeToInsert)
  //       return true
  //     }
  //     if (node.children && node.children.length > 0) {
  //       for (let child of node.children) {
  //         if (insertIntoTree(child, nodeToInsert)) {
  //           return true
  //         }
  //       }
  //     }
  //     return false
  //   }
  //   // Start the update process
  //   if (Array.isArray(tree)) {
  //     for (let rootNode of tree) {
  //       if (searchAndUpdate(rootNode)) {
  //         return tree
  //       }
  //     }
  //     // If the node to update is not found, and the updatedNode has no parentId, insert at root
  //     if (updatedNode.parentId === null || updatedNode.parentId === undefined) {
  //       tree.push({ ...updatedNode, children: [] })
  //     }
  //   } else if (typeof tree === 'object' && tree !== null) {
  //     if (!searchAndUpdate(tree)) {
  //       // If not found in tree, and parentId is null, insert at root
  //       if (updatedNode.parentId === null || updatedNode.parentId === undefined) {
  //         Object.assign(tree, { ...updatedNode, children: [] })
  //       }
  //     }
  //   } else {
  //     // Tree is empty or invalid, create new tree
  //     if (updatedNode.parentId === null || updatedNode.parentId === undefined) {
  //       tree = { ...updatedNode, children: [] }
  //     } else {
  //       tree = {}
  //       insertIntoTree(tree, { ...updatedNode, children: [] })
  //     }
  //   }
  //   return tree
  // } catch (error) {
  //   console.error('updateNodeInTree Error updating tree', error.message)
  // }
}

// Build normalized adjacency maps from flat tree entries [{ parentId, children: [{obId,parentId,...}, ...] }]
function buildAdjacencyFromFlat(flat) {
  const parentChildren = {}
  const childParent = {}
  const seenChildren = new Set()
  try {
    ;(flat || []).forEach(entry => {
      const pid = entry?.parentId
      if (pid == null) return
      const kids = Array.isArray(entry.children) ? entry.children.map(ch => ch.obId) : []
      parentChildren[pid] = kids
      kids.forEach(cid => {
        childParent[cid] = pid
        seenChildren.add(cid)
      })
    })
    // Roots are parentIds that are never listed as any child's obId
    const parentIds = Object.keys(parentChildren)
    const roots = parentIds.filter(pid => !seenChildren.has(pid))
    return { parentChildren, childParent, roots }
  } catch (e) {
    return { parentChildren: {}, childParent: {}, roots: [] }
  }
}

// Build normalized adjacency maps directly from canonical structure object
// structure: { [parentId]: { parentId, children: [{obId,...}, ...], ... }, ... }
function buildAdjacencyFromStructure(structure) {
  const parentChildren = {}
  const childParent = {}
  const seenChildren = new Set()
  try {
    const keys = Object.keys(structure || {})
    keys.forEach(pid => {
      const entry = structure[pid]
      const kids = Array.isArray(entry?.children) ? entry.children.map(ch => ch.obId) : []
      parentChildren[pid] = kids
      kids.forEach(cid => {
        childParent[cid] = pid
        seenChildren.add(cid)
      })
    })
    const roots = keys.filter(pid => !seenChildren.has(pid))
    return { parentChildren, childParent, roots }
  } catch (e) {
    return { parentChildren: {}, childParent: {}, roots: [] }
  }
}

// Update canonical pointer-only structure directly with an object change
function updateStructureWithObject(structureIn, newObject) {
  try {
    const structure = cloneDeep(structureIn || {})
    // Remove from any old parent lists
    Object.values(structure).forEach(entry => {
      entry.children = (entry.children || []).filter(ch => ch.obId !== newObject.obId)
    })
    // Ensure new parent entry exists
    const pid = newObject.parentId
    if (pid == null) return structure
    if (!structure[pid]) {
      structure[pid] = { parentId: pid, children: [] }
    }

    const pointerChild = {
      obId: newObject.obId,
      vid: newObject?.vid,
      objName: newObject?.objName,
      nameSpace: newObject?.nameSpace
    }
    const kids = structure[pid].children
    const idx = kids.findIndex(ch => ch.obId === newObject.obId)
    if (idx >= 0) kids[idx] = pointerChild
    else kids.push(pointerChild)
    return structure
  } catch (e) {
    return structureIn
  }
}
