import { createSlice, createAsyncThunk, createSelector } from '@reduxjs/toolkit'
import { logd, loge } from 'src/s48/Store/utils'

const reducerName = 'workflow'

export const initializeWorkflow = createAsyncThunk(`${reducerName}/initializeWorkflow`, async params => {})

export const loadWorkflowRoots = createAsyncThunk(`${reducerName}/loadWorkflowRoots`, async params => {})

export const loadWorkflowTree = createAsyncThunk(`${reducerName}/loadWorkflowTree`, async params => {})

export const updateNodeToTree = createAsyncThunk(`${reducerName}/updateNodeToTree`, async params => {})

export const removeNodeFromTree = createAsyncThunk(`${reducerName}/removeNodeFromTree`, async params => {})

export const executeWorkflowAction = createAsyncThunk(`${reducerName}/executeWorkflowAction`, async params => {})

export const loadNode = createAsyncThunk(`${reducerName}/loadNode`, async params => {})

export const updateWorkflowObject = createAsyncThunk(`${reducerName}/updateWorkflowObject`, async params => {})

export const moveNode = createAsyncThunk(`${reducerName}/moveNode`, async params => {})

export const refreshNode = createAsyncThunk(`${reducerName}/refreshNode`, async params => {})

export const setObjectWFActions = createAsyncThunk(`${reducerName}/setObjectWFActions`, async params => {})

export const workflow = createSlice({
  name: reducerName,
  initialState: {
    workflowRoots: null,
    workflowTrees: {}, //trees stored under the root workflow id
    nodes: {}, //stores node info (incuding actions...) Update if nameSpace or parentId is the nodeId  nodeid: {node: {}, actions: []}
    objectActions: {},
    // UI state for workflow editor keyed by workflow root id
    workflowUi: {},
    // UI state for path/highlight keyed by the subject object obId (the object being workflowed)
    workflowUiBySubject: {}
  },
  reducers: {
    setWorkflowRootsListState: (state, action) => {
      state.workflowRoots = action?.payload?.data ?? []
    },
    setDiagramState: (state, action) => {
      const { rootId, nodeArray, linkArray } = action.payload || {}
      if (!rootId) return
      const current = state.workflowTrees[rootId] || {}
      state.workflowTrees[rootId] = {
        ...current,
        diagramModel: { nodeArray: nodeArray || [], linkArray: linkArray || [] }
      }
    },
    addNodeToState: (state, action) => {
      //use to add or overwrite
      state.nodes[action.payload.node.obId] = {
        node: action.payload.node,
        actions: action.payload.actions
      }
    },
    setNestedTreeState: (state, action) => {
      //use to add or overwrite
      //state.workflowTrees[...] =
      try {
        logd(action.type, 'payload', action.payload)
        const wfid = action.payload?.wfId ?? action.payload?.obId
        const flatTree = action.payload?.flatTree
        const nestedTree = action.payload?.nestedTree
        const currentRoot = action.payload?.currentRoot
        // Canonical pointer-only structure keyed by parentId (serializable object)
        const structure = action.payload?.structure
        // New normalized adjacency fields (optional for migration)
        const parentChildren = action.payload?.parentChildren
        const childParent = action.payload?.childParent
        const roots = action.payload?.roots

        const treeObj = {
          flatTree: flatTree,
          nestedTree: nestedTree,
          currentRoot,
          ...(structure ? { structure } : {}),
          // Store normalized adjacency if provided
          ...(parentChildren ? { parentChildren } : {}),
          ...(childParent ? { childParent } : {}),
          ...(roots ? { roots } : {})
        }
        state.workflowTrees[wfid] = treeObj
      } catch (error) {
        loge(action.type, 'Error trying to set tree state', error)
      }
    },
    // replaceNodeInTree: (state, action) => {
    //   const wfid = action.payload?.wfId
    //   const object = action.payload?.object ?? action.payload?.data
    //   const wfTree = state.workflowTrees[wfid].flatTree
    //   if (wfTree) {
    //     const updatedTree = updateFlatTree(wfTree, object)

    //     state.workflowTrees[wfid].flatTree = updatedTree
    //   }
    // },
    removeNodeFromState: (state, action) => {
      delete state.nodes[action.payload.nodeid]
    },
    addObjectActionsToState: (state, action) => {
      //console.log('addObjectActionsToState', action.payload)
      //use to add or overwrite
      state.objectActions[action.payload.object.obId] = {
        actions: action.payload.actions
      }
    },
    // ------- UI state reducers -------
    setWorkflowDrawerOpen: (state, action) => {
      const { rootId, drawerOpen } = action.payload || {}
      if (!rootId) return
      const current = state.workflowUi[rootId] || {}
      state.workflowUi[rootId] = { ...current, drawerOpen: !!drawerOpen }
    },
    setWorkflowSelectedNode: (state, action) => {
      const { rootId, node } = action.payload || {}
      if (!rootId) return
      const current = state.workflowUi[rootId] || {}
      const key = node?.key ?? node?.obId ?? null
      state.workflowUi[rootId] = { ...current, selectedNode: node ?? null, selectedNodeKey: key }
    },
    setWorkflowSelectedNodeKey: (state, action) => {
      const { rootId, key } = action.payload || {}
      if (!rootId) return
      const current = state.workflowUi[rootId] || {}
      state.workflowUi[rootId] = { ...current, selectedNodeKey: key ?? null }
    },
    setWorkflowDragStartNodeKey: (state, action) => {
      const { rootId, key } = action.payload || {}
      if (!rootId) return
      const current = state.workflowUi[rootId] || {}
      state.workflowUi[rootId] = { ...current, dragStartNodeKey: key ?? null }
    },
    setWorkflowViewRootKey: (state, action) => {
      const { rootId, key } = action.payload || {}
      if (!rootId) return
      const current = state.workflowUi[rootId] || {}
      state.workflowUi[rootId] = { ...current, viewRootKey: key ?? null }
    },
    setWorkflowHighlightedNodeKey: (state, action) => {
      const { rootId, key } = action.payload || {}
      if (!rootId) return
      const current = state.workflowUi[rootId] || {}
      const nextVal = key ?? null
      if ((current.highlightedNodeKey ?? null) === nextVal) return
      state.workflowUi[rootId] = { ...current, highlightedNodeKey: nextVal }
    },
    setWorkflowLastHighlightedNodeKey: (state, action) => {
      const { rootId, key } = action.payload || {}
      if (!rootId) return
      const current = state.workflowUi[rootId] || {}
      const nextVal = key ?? null
      if ((current.lastHighlightedNodeKey ?? null) === nextVal) return
      state.workflowUi[rootId] = { ...current, lastHighlightedNodeKey: nextVal }
    },
    setWorkflowPathHighlightKeys: (state, action) => {
      const { rootId, keys } = action.payload || {}
      if (!rootId) return
      const current = state.workflowUi[rootId] || {}
      const arr = Array.isArray(keys) ? keys.filter(Boolean) : []
      const prev = current.pathHighlightKeys || []
      if (prev.length === arr.length && prev.every((v, i) => v === arr[i])) return
      state.workflowUi[rootId] = { ...current, pathHighlightKeys: arr }
    },
    // Subject-scoped UI state
    setSubjectHighlightedNodeKey: (state, action) => {
      const { subjectId, key } = action.payload || {}
      if (!subjectId) return
      const current = state.workflowUiBySubject[subjectId] || {}
      const nextVal = key ?? null
      if ((current.highlightedNodeKey ?? null) === nextVal) return
      state.workflowUiBySubject[subjectId] = { ...current, highlightedNodeKey: nextVal }
    },
    setSubjectLastHighlightedNodeKey: (state, action) => {
      const { subjectId, key } = action.payload || {}
      if (!subjectId) return
      const current = state.workflowUiBySubject[subjectId] || {}
      const nextVal = key ?? null
      if ((current.lastHighlightedNodeKey ?? null) === nextVal) return
      state.workflowUiBySubject[subjectId] = { ...current, lastHighlightedNodeKey: nextVal }
    },
    setSubjectPathHighlightKeys: (state, action) => {
      const { subjectId, keys } = action.payload || {}
      if (!subjectId) return
      const current = state.workflowUiBySubject[subjectId] || {}
      const arr = Array.isArray(keys) ? keys.filter(Boolean) : []
      const prev = current.pathHighlightKeys || []
      if (prev.length === arr.length && prev.every((v, i) => v === arr[i])) return
      state.workflowUiBySubject[subjectId] = { ...current, pathHighlightKeys: arr }
    },
    // Debug events buffer shown in the overlay panel (per workflow root)
    pushWorkflowDebugEvent: (state, action) => {
      const { rootId, event } = action.payload || {}
      if (!rootId || !event) return
      const current = state.workflowUi[rootId] || {}
      const prev = current.debugEvents || []
      // Cap at 100 items to avoid unbounded growth
      const next = [...prev, event].slice(-100)
      state.workflowUi[rootId] = { ...current, debugEvents: next }
    },
    clearWorkflowDebugEvents: (state, action) => {
      const { rootId } = action.payload || {}
      if (!rootId) return
      const current = state.workflowUi[rootId] || {}
      state.workflowUi[rootId] = { ...current, debugEvents: [] }
    }
  }
})

export const {
  setWorkflowRootsListState,
  addNodeToState,
  addObjectActionsToState,
  removeNodeFromState,
  setNestedTreeState,
  setWorkflowDrawerOpen,
  setWorkflowSelectedNode,
  setWorkflowSelectedNodeKey,
  setWorkflowDragStartNodeKey,
  setWorkflowViewRootKey,
  setWorkflowHighlightedNodeKey,
  setWorkflowLastHighlightedNodeKey,
  setWorkflowPathHighlightKeys,
  setSubjectHighlightedNodeKey,
  setSubjectLastHighlightedNodeKey,
  setSubjectPathHighlightKeys,
  setDiagramState,
  pushWorkflowDebugEvent,
  clearWorkflowDebugEvents
  //replaceNodeInTree
} = workflow.actions

const workflowState = state => state.workflow
// Selector to get the name of the selected module

export const workFlows = createSelector([workflowState], wf => wf?.workflowTrees ?? {})

// UI selectors
export const workflowUiByRoot = (state, rootId) => {
  const ui = state?.workflow?.workflowUi || {}
  return (
    ui[rootId] || {
      drawerOpen: false,
      selectedNode: null,
      selectedNodeKey: null,
      dragStartNodeKey: null,
      viewRootKey: null,
      highlightedNodeKey: null,
      lastHighlightedNodeKey: null,
      pathHighlightKeys: [],
      debugEvents: []
    }
  )
}

// Subject-scoped UI selector
export const workflowUiBySubject = (state, subjectId) => {
  const ui = state?.workflow?.workflowUiBySubject || {}
  return (
    ui[subjectId] || {
      highlightedNodeKey: null,
      lastHighlightedNodeKey: null,
      pathHighlightKeys: []
    }
  )
}

export default workflow.reducer

function updateFlatTree(flatTree, newObject) {
  try {
    const { obIdToParentMap, parentIdMap } = buildHelperMaps(flatTree)

    const existingEntry = obIdToParentMap.get(newObject.obId)

    if (existingEntry) {
      // The object exists in the tree
      const { parentEntry, index } = existingEntry

      if (parentEntry.parentId === newObject.parentId) {
        // The parent hasn't changed, update the object in place
        parentEntry.children[index] = newObject
      } else {
        // The parent has changed
        // Remove from old parent's children
        parentEntry.children.splice(index, 1)

        // Add to new parent's children
        const newParentEntry = parentIdMap.get(newObject.parentId)
        if (newParentEntry) {
          newParentEntry.children.push(newObject)
        } else {
          throw new Error(`Parent with parentId ${newObject.parentId} does not exist.`)
        }
      }
    } else {
      // The object doesn't exist in the tree
      // Check if the parent exists
      const parentEntry = parentIdMap.get(newObject.parentId)
      if (parentEntry) {
        parentEntry.children.push(newObject)
      } else {
        throw new Error(`Parent with parentId ${newObject.parentId} does not exist.`)
      }
    }

    return flatTree // Return the updated flatTree
  } catch (error) {
    console.error(`updateFlatTree`, error.message)
  }
}

function buildHelperMaps(flatTree) {
  const obIdToParentMap = new Map()
  const parentIdMap = new Map()

  for (const parentEntry of flatTree) {
    parentIdMap.set(parentEntry.parentId, parentEntry)

    parentEntry.children.forEach((child, index) => {
      obIdToParentMap.set(child.obId, { parentEntry, index })
    })
  }

  return { obIdToParentMap, parentIdMap }
}
