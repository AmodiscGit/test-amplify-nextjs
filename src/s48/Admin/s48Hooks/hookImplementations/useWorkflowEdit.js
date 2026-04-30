import { useEffect, useMemo, useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'

// Selectors and actions from the workflow/objects slices
import {
  workFlows,
  workflowUiByRoot,
  workflowUiBySubject,
  setWorkflowHighlightedNodeKey,
  setSubjectHighlightedNodeKey,
  setSubjectLastHighlightedNodeKey,
  setSubjectPathHighlightKeys
} from 'src/s48/Store/slices/workflow'
import * as workflowStoreFuncs from 'src/s48/Store/slices/workflow'
import { moveObject } from 'src/s48/Store/slices/objects'
import { objectFunctions } from 'src/s48/Store/slices/objectFunctions'

// Flatten nested workflow tree to GoJS model arrays
function flattenTree(node, parentId = null, nodeArray = [], linkArray = []) {
  if (!node) return { nodeArray, linkArray }
  const key = node.obId
  nodeArray.push({ key, text: node.title || node.objName || 'Node', dropVisible: false, ...node })
  if (parentId) linkArray.push({ from: parentId, to: key })
  if (node.children && node.children.length > 0) {
    node.children.forEach(child => flattenTree(child, key, nodeArray, linkArray))
  }
  return { nodeArray, linkArray }
}

// Central hook: encapsulates all redux reads & dispatches for the workflow editor
export default function useWorkflowEdit(formObject) {
  const dispatch = useDispatch()
  const stateTree = useSelector(workFlows)
  const initialRootId = formObject?.obId
  const candidateNodeId = formObject?.nodeId
  const formIsRoot = formObject?.nameSpace === 'S48.SYS.WF.ROOT'
  const [resolvedRootId, setResolvedRootId] = useState(null)
  // Resolve a workflow root id: prefer explicit root obId; else climb from a nodeId by using childParent map or fetching parents

  const rootId = useMemo(() => {
    try {
      // If the provided formObject is an actual workflow root, use it directly
      if (initialRootId && formIsRoot) return initialRootId
      // Try resolve from existing structures using the form object's obId first
      if (initialRootId && !formIsRoot) {
        const wfTrees = stateTree || {}
        for (const [wfRoot, entry] of Object.entries(wfTrees)) {
          const cp = entry?.childParent || null
          if (!cp) continue
          if (cp[initialRootId] || Object.prototype.hasOwnProperty.call(cp, initialRootId)) {
            // climb to top of this tree
            let cur = initialRootId
            const guardLimit = 10000
            let guard = 0
            while (cp[cur] && guard++ < guardLimit) cur = cp[cur]
            return wfRoot
          }
        }
      }
      if (!candidateNodeId) return null
      // Look for any existing structure containing the nodeId and climb to a root
      const wfTrees = stateTree || {}
      for (const [wfRoot, entry] of Object.entries(wfTrees)) {
        const cp = entry?.childParent || null
        if (!cp) continue
        if (cp[candidateNodeId] || Object.prototype.hasOwnProperty.call(cp, candidateNodeId)) {
          // climb to top
          let cur = candidateNodeId
          const guardLimit = 10000
          let guard = 0
          while (cp[cur] && guard++ < guardLimit) cur = cp[cur]
          return wfRoot
        }
      }
    } catch {}
    return null
  }, [stateTree, initialRootId, candidateNodeId, formIsRoot])
  const effectiveRoot = rootId || resolvedRootId || initialRootId || null
  const uiState = useSelector(state => workflowUiByRoot(state, effectiveRoot))
  const subjectId = formObject?.obId || null
  const subjectUiState = useSelector(state => workflowUiBySubject(state, subjectId))
  // Keep latest effective root id in a ref so event handlers created during diagram init use current root
  const effectiveRootRef = useRef(effectiveRoot)
  useEffect(() => {
    effectiveRootRef.current = effectiveRoot
  }, [effectiveRoot])
  // Capture any UI state that may have been set before the root was resolved,
  // so we can migrate it once we know the final workflow root id
  const initialUiState = useSelector(state => workflowUiByRoot(state, initialRootId))
  const resolvedUiState = useSelector(state => workflowUiByRoot(state, resolvedRootId))
  const computedRootUiState = useSelector(state => workflowUiByRoot(state, rootId))
  const loadTriggeredRef = useRef({})
  const reloadTimerRef = useRef(null)
  const lastObjectCountRef = useRef(0)

  // Kick off loading for the provided workflow root
  useEffect(() => {
    if (!initialRootId && !candidateNodeId) return
    // If we already know a rootId (explicit), just load it once
    if (rootId) {
      if (loadTriggeredRef.current[rootId]) return
      loadTriggeredRef.current[rootId] = true
      dispatch(workflowStoreFuncs.loadWorkflowTree({ obId: rootId, createNested: true, forceLoad: true }))
      return
    }
    // Fallback: we couldn't resolve via existing structure; fetch upwards until a root is detected
    // Prefer starting from the workflow nodeId if available; otherwise, start from the object's obId
    const startId = candidateNodeId || initialRootId
    if (!startId) return

    const climbAndLoad = async () => {
      try {
        let currentId = startId
        const visited = new Set()
        let guard = 0
        const max = 100
        let resolvedRoot = null
        // Fetch node and then climb via parentId until null or a root classifier is met
        while (currentId && guard++ < max && !visited.has(currentId)) {
          visited.add(currentId)
          const nodeObj = await dispatch(objectFunctions.fetchObject(currentId))
          const ns = nodeObj?.nameSpace
          const pid = nodeObj?.parentId
          if (ns === 'S48.SYS.WF.ROOT') {
            resolvedRoot = nodeObj?.obId
            break
          }
          currentId = pid || null
        }
        if (resolvedRoot) {
          try {
            console.log('[WF] Resolved workflow root from climb', { startId, resolvedRoot })
          } catch {}
          setResolvedRootId(prev => (prev === resolvedRoot ? prev : resolvedRoot))
        }
        if (resolvedRoot && !loadTriggeredRef.current[resolvedRoot]) {
          loadTriggeredRef.current[resolvedRoot] = true
          dispatch(workflowStoreFuncs.loadWorkflowTree({ obId: resolvedRoot, createNested: true, forceLoad: true }))
        }
      } catch (e) {
        // swallow; UI can remain empty
      }
    }
    climbAndLoad()
  }, [dispatch, rootId, initialRootId, candidateNodeId, formIsRoot])

  // When we finally resolve a workflow root id that differs from the initially provided obId,
  // migrate any UI state (drawer open, selected node, keys, viewRoot) from the initial key to the resolved root key.
  useEffect(() => {
    const targetRoot = rootId || resolvedRootId
    if (!targetRoot || !initialRootId || targetRoot === initialRootId) return
    try {
      const src = initialUiState || {}

      const hasAnyState = !!(
        src.drawerOpen ||
        src.selectedNode ||
        src.selectedNodeKey ||
        src.dragStartNodeKey ||
        src.viewRootKey
      )
      if (!hasAnyState) return

      // Only apply if destination doesn't already have explicit state (avoid overwriting user changes)
      const dest = (targetRoot === resolvedRootId ? resolvedUiState : computedRootUiState) || {}
      const shouldApplyDrawer = src.drawerOpen && !dest.drawerOpen

      const shouldApplySelectedNode =
        (src.selectedNode || src.selectedNodeKey) && !(dest.selectedNode || dest.selectedNodeKey)
      const shouldApplyDragStart = src.dragStartNodeKey && !dest.dragStartNodeKey
      const shouldApplyViewRoot = src.viewRootKey && !dest.viewRootKey

      if (shouldApplyDrawer)
        dispatch(workflowStoreFuncs.setWorkflowDrawerOpen({ rootId: targetRoot, drawerOpen: true }))
      if (shouldApplySelectedNode) {
        if (src.selectedNode) {
          dispatch(workflowStoreFuncs.setWorkflowSelectedNode({ rootId: targetRoot, node: src.selectedNode }))
        } else if (src.selectedNodeKey) {
          dispatch(workflowStoreFuncs.setWorkflowSelectedNodeKey({ rootId: targetRoot, key: src.selectedNodeKey }))
        }
      }
      if (shouldApplyDragStart)
        dispatch(workflowStoreFuncs.setWorkflowDragStartNodeKey({ rootId: targetRoot, key: src.dragStartNodeKey }))
      if (shouldApplyViewRoot)
        dispatch(workflowStoreFuncs.setWorkflowViewRootKey({ rootId: targetRoot, key: src.viewRootKey }))
      try {
        console.log('[WF] Migrated UI state to resolved root', {
          from: initialRootId,
          to: targetRoot,
          selectedKey: src.selectedNodeKey,
          drawerOpen: src.drawerOpen
        })
      } catch (_) {}
    } catch (_) {
      // no-op
    }
  }, [dispatch, rootId, resolvedRootId, initialRootId, initialUiState, resolvedUiState, computedRootUiState])

  // Maintain highlighted node key in UI state: if a node obId was passed and it is not the root, highlight it
  useEffect(() => {
    const targetKey = initialRootId
    const nodeKey = candidateNodeId || targetKey
    const wfRoot = rootId || resolvedRootId || null
    if (!wfRoot) return
    try {
      if (nodeKey && wfRoot && nodeKey !== wfRoot) {
        // Store highlight both under root (for compatibility) and subject (for per-object persistence)
        dispatch(setWorkflowHighlightedNodeKey({ rootId: wfRoot, key: nodeKey }))
        if (subjectId) dispatch(setSubjectHighlightedNodeKey({ subjectId, key: nodeKey }))
      } else {
        dispatch(setWorkflowHighlightedNodeKey({ rootId: wfRoot, key: null }))
        if (subjectId) dispatch(setSubjectHighlightedNodeKey({ subjectId, key: null }))
      }
    } catch (_) {}
  }, [dispatch, rootId, resolvedRootId, initialRootId, candidateNodeId, subjectId])

  const treeData = effectiveRoot ? stateTree?.[effectiveRoot] : undefined
  const objectData = useSelector(state => state?.objects?.objectData || {})
  const structure = treeData?.structure || null
  const parentChildren = treeData?.parentChildren || null
  const implicitRoots = useMemo(() => (effectiveRoot ? [effectiveRoot] : []), [effectiveRoot])
  const roots = treeData?.roots || implicitRoots
  const childMap = treeData?.nestedTree ?? null // fallback

  // Derived lightweight counters to detect in-place mutations of maps without new references
  const structureCounters = useMemo(() => {
    const res = { nodes: 0, edges: 0 }
    try {
      if (structure && typeof structure === 'object') {
        const keys = Object.keys(structure)
        res.nodes = keys.length
        let e = 0
        keys.forEach(pid => {
          const ch = Array.isArray(structure[pid]?.children) ? structure[pid].children : []
          e += ch.length
        })
        res.edges = e
      }
    } catch (_) {}
    return res
  }, [structure])

  const parentChildrenCounters = useMemo(() => {
    const res = { parents: 0, edges: 0 }
    try {
      if (parentChildren && typeof parentChildren === 'object') {
        const keys = Object.keys(parentChildren)
        res.parents = keys.length
        let e = 0
        keys.forEach(pid => {
          const ch = Array.isArray(parentChildren[pid]) ? parentChildren[pid] : []
          e += ch.length
        })
        res.edges = e
      }
    } catch (_) {}
    return res
  }, [parentChildren])

  const objectDataCount = useMemo(() => {
    try {
      return objectData && typeof objectData === 'object' ? Object.keys(objectData).length : 0
    } catch (_) {
      return 0
    }
  }, [objectData])

  // Debounced reload when objects grow (likely a node add) to ensure structure reflects new child
  useEffect(() => {
    try {
      const cur = objectDataCount
      const prev = lastObjectCountRef.current
      lastObjectCountRef.current = cur
      if (cur > prev) {
        const r = effectiveRootRef.current
        if (r && !reloadTimerRef.current) {
          reloadTimerRef.current = setTimeout(() => {
            dispatch(workflowStoreFuncs.loadWorkflowTree({ obId: r, createNested: true, forceLoad: true }))
            reloadTimerRef.current = null
          }, 150)
        }
      }
    } catch (_) {}
  }, [dispatch, objectDataCount])

  // Build pointer metadata map from canonical structure for fallback when objectData is missing
  const pointerMeta = useMemo(() => {
    const map = new Map()
    if (structure && typeof structure === 'object') {
      try {
        Object.keys(structure).forEach(pid => {
          const entry = structure[pid]
          const kids = Array.isArray(entry?.children) ? entry.children : []
          kids.forEach(ch => {
            if (!ch?.obId) return
            if (!map.has(ch.obId)) map.set(ch.obId, { objName: ch.objName, nameSpace: ch.nameSpace, vid: ch.vid })
          })
        })
      } catch (_) {}
    }
    return map
  }, [structure])

  // Build parent entry meta (for roots or any parent ids) as another fallback
  const parentEntryMeta = useMemo(() => {
    const map = new Map()
    if (structure && typeof structure === 'object') {
      try {
        Object.keys(structure).forEach(pid => {
          const entry = structure[pid]
          if (!map.has(pid)) {
            const objName = entry?.objName
            const nameSpace = entry?.nameSpace
            const vid = entry?.vid
            if (objName || nameSpace || vid) map.set(pid, { objName, nameSpace, vid })
          }
        })
      } catch (_) {}
    }
    return map
  }, [structure])

  const EMPTY_NODE_ARRAY = useMemo(() => [], [])
  const EMPTY_LINK_ARRAY = useMemo(() => [], [])

  const { nodeArray, linkArray } = useMemo(() => {
    // Mutation guards: referencing these ensures this memo recomputes when maps are mutated in place
    // eslint-disable-next-line no-unused-vars
    const __mutationGuard =
      structureCounters.nodes +
      structureCounters.edges +
      parentChildrenCounters.parents +
      parentChildrenCounters.edges +
      objectDataCount
    // Preferred: build from canonical structure if present
    if (structure && Object.keys(structure).length > 0) {
      const pc = {}
      const cp = {}
      const seen = new Set()
      const keys = Object.keys(structure)
      keys.forEach(pid => {
        const entry = structure[pid]
        const kids = Array.isArray(entry?.children) ? entry.children.map(ch => ch.obId) : []
        pc[pid] = kids
        kids.forEach(cid => {
          cp[cid] = pid
          seen.add(cid)
        })
      })
      const rts = keys.filter(pid => !seen.has(pid))

      const nodes = []
      const links = []

      const makeNode = (id, source = {}, fallMeta = {}, parentId = null) => {
        const o = source || {}
        const m = fallMeta || {}
        const objName = o.objName ?? o.title ?? m.objName ?? String(id)
        const nameSpace = o.nameSpace ?? m.nameSpace ?? 'S48.SYS.WF.NODE'
        return { ...o, key: id, obId: id, objName, nameSpace, dropVisible: false, parentId }
      }

      const visit = parentId => {
        const children = pc[parentId] || []
        children.forEach(cid => {
          const meta = pointerMeta.get(cid) || parentEntryMeta.get(cid) || {}
          const ob = objectData[cid] || { obId: cid, ...meta }
          nodes.push(makeNode(cid, ob, meta, parentId))
          links.push({ from: parentId, to: cid })
          if (pc[cid]?.length) visit(cid)
        })
      }

      // ensure root nodes are included
      const rootsToUse = rts.length > 0 ? rts : implicitRoots
      rootsToUse.forEach(rid => {
        const rmeta = pointerMeta.get(rid) || parentEntryMeta.get(rid) || {}

        const rob = objectData[rid] || (formObject?.obId === rid ? formObject : null) || { obId: rid, ...rmeta }
        nodes.push(makeNode(rid, rob, rmeta, null))
        visit(rid)
      })

      return { nodeArray: nodes, linkArray: links }
    }
    // Preferred: build from normalized adjacency
    if (parentChildren && roots && roots.length > 0) {
      const nodes = []
      const links = []

      const visit = parentId => {
        const children = parentChildren[parentId] || []
        children.forEach(cid => {
          const ob = objectData[cid] || { obId: cid }
          nodes.push({ key: cid, text: ob.title || ob.objName || 'Node', dropVisible: false, ...ob })
          links.push({ from: parentId, to: cid })
          // Recurse
          if (parentChildren[cid]?.length) visit(cid)
        })
      }

      roots.forEach(rid => {
        // Ensure a node exists for the root as well if object present
        const rob = objectData[rid] || { obId: rid }
        nodes.push({ key: rid, text: rob.title || rob.objName || 'Node', dropVisible: false, ...rob })
        visit(rid)
      })
      return { nodeArray: nodes, linkArray: links }
    }
    // Fallback: legacy nested tree
    if (childMap) {
      let nodes = []
      let links = []
      const rootNodes = Array.isArray(childMap) ? childMap : [childMap]
      rootNodes.forEach(root => {
        const { nodeArray: ns, linkArray: ls } = flattenTree(root)
        nodes = nodes.concat(ns)
        links = links.concat(ls)
      })
      return { nodeArray: nodes, linkArray: links }
    }
    return { nodeArray: EMPTY_NODE_ARRAY, linkArray: EMPTY_LINK_ARRAY }
  }, [
    // Primary sources
    structure,
    parentChildren,
    roots,
    objectData,
    childMap,
    implicitRoots,
    pointerMeta,
    parentEntryMeta,
    formObject,
    // Robustness against in-place mutations
    structureCounters.nodes,
    structureCounters.edges,
    parentChildrenCounters.parents,
    parentChildrenCounters.edges,
    objectDataCount,
    EMPTY_NODE_ARRAY,
    EMPTY_LINK_ARRAY
  ])

  const hasChilden = obId => {
    if (!formObject?.obId) return true
    if (structure && Object.keys(structure).length > 0) {
      const entry = structure[obId]
      if (entry && Array.isArray(entry.children)) return entry.children.length > 0
    }
    if (parentChildren) return (parentChildren[obId] || []).length > 0
    const flatTree = stateTree?.[formObject.obId]?.flatTree
    if (!flatTree) return true
    const exists = flatTree.find(node => node.parentId === obId)
    return Boolean(exists)
  }

  const moveChild = async ({ parentId, obId }) => {
    if (!parentId || !obId) return
    try {
      await dispatch(moveObject({ parentId, obId })).unwrap()
    } catch (_) {
      // Even if the move action rejects (optimistic case), attempt a reload
    }
    // Proactively refresh the workflow tree so the diagram updates without a full reload
    const r = effectiveRootRef.current
    if (r) {
      dispatch(workflowStoreFuncs.loadWorkflowTree({ obId: r, createNested: true, forceLoad: true }))
    }
  }

  // Stable UI state dispatchers that always use the latest effective root id
  const setDrawerOpenStable = open => {
    const r = effectiveRootRef.current
    if (!r) return
    dispatch(workflowStoreFuncs.setWorkflowDrawerOpen({ rootId: r, drawerOpen: open }))
  }

  const setSelectedNodeStable = node => {
    const r = effectiveRootRef.current
    if (!r) return
    dispatch(workflowStoreFuncs.setWorkflowSelectedNode({ rootId: r, node }))
  }

  const setSelectedNodeKeyStable = key => {
    const r = effectiveRootRef.current
    if (!r) return
    dispatch(workflowStoreFuncs.setWorkflowSelectedNodeKey({ rootId: r, key }))
  }

  const setDragStartNodeKeyStable = key => {
    const r = effectiveRootRef.current
    if (!r) return
    dispatch(workflowStoreFuncs.setWorkflowDragStartNodeKey({ rootId: r, key }))
  }

  const setViewRootKeyStable = key => {
    const r = effectiveRootRef.current
    if (!r) return
    dispatch(workflowStoreFuncs.setWorkflowViewRootKey({ rootId: r, key }))
  }

  const setLastHighlightedNodeKeyStable = key => {
    const subj = subjectId
    if (!subj) return
    dispatch(setSubjectLastHighlightedNodeKey({ subjectId: subj, key }))
  }

  const setPathHighlightKeysStable = keys => {
    const subj = subjectId
    if (!subj) return
    dispatch(setSubjectPathHighlightKeys({ subjectId: subj, keys }))
  }

  return {
    nodeArray,
    linkArray,
    hasChilden,
    moveChild,
    // UI state exposure
    drawerOpen: uiState?.drawerOpen ?? false,
    selectedNode: uiState?.selectedNode ?? null,
    selectedNodeKey: uiState?.selectedNodeKey ?? null,
    dragStartNodeKey: uiState?.dragStartNodeKey ?? null,
    setDrawerOpen: setDrawerOpenStable,
    setSelectedNode: setSelectedNodeStable,
    setSelectedNodeKey: setSelectedNodeKeyStable,
    setDragStartNodeKey: setDragStartNodeKeyStable,
    setViewRootKey: setViewRootKeyStable,
    viewRootKey: uiState?.viewRootKey ?? null,
    highlightedNodeKey: subjectUiState?.highlightedNodeKey ?? null,
    lastHighlightedNodeKey: subjectUiState?.lastHighlightedNodeKey ?? null,
    pathHighlightKeys: subjectUiState?.pathHighlightKeys ?? [],
    setLastHighlightedNodeKey: setLastHighlightedNodeKeyStable,
    setPathHighlightKeys: setPathHighlightKeysStable,
    rootId: effectiveRoot,
    debug: { treeData }
  }
}

export function upsertNodeAndRelink() {}
