import React, { useEffect, useRef, useState, useMemo, useCallback } from 'react'
import * as go from 'gojs'
import { Box, Paper, Stack, Typography, IconButton } from '@mui/material'
import * as Utils from './WorkflowGoUtils'
import { useWindowManager } from '../../s48Hooks/appHooks'
import WorkflowSidePanel from './WorkflowSidePanel'
import useRTUSubscription from '../../s48Hooks/hookImplementations/useRTUSubscription'
import createNodeTemplate from './WorkflowGoTemplate'
import useWorkflowEdit from '../../s48Hooks/hookImplementations/useWorkflowEdit'
import { useDispatch, useSelector } from 'react-redux'
import { workflowUiByRoot } from 'src/s48/Store/slices/workflow'
import { clearWorkflowDebugEvents, pushWorkflowDebugEvent } from 'src/s48/Store/slices/workflow'
import { setProperty as setObjectProperty } from 'src/s48/Store/slices/objects'
import { useObject } from 'src/s48/Hooks/useObject'

const WorkflowGoDiagram = props => {
  const { containerStyle = {} } = props || {}
  // Prefer explicit obId, else fall back to id (legacy callers). Do not accept nodeId anymore.
  const effectiveObId = props?.obId ?? props?.id ?? null
  // Only pass obId. The hook will fetch the object and walk up to S48.SYS.WF.ROOT if needed
  console.log('WorkflowGoDiagram render for obId', effectiveObId)
  const formObject = useObject(effectiveObId)
  // Kickstart workflow resolution even before the object is fetched

  const workflowInput = useMemo(() => {
    return formObject || (effectiveObId ? { obId: effectiveObId } : null)
  }, [formObject, effectiveObId])

  const {
    nodeArray,
    linkArray,
    hasChilden,
    moveChild,
    rootId,
    drawerOpen,
    selectedNode,
    selectedNodeKey,
    setDrawerOpen,
    setSelectedNode,
    setSelectedNodeKey,
    setViewRootKey,
    viewRootKey,
    highlightedNodeKey
  } = useWorkflowEdit(workflowInput)
  //console.log('>>>> WorkflowGoDiagram rerender', containerStyle)
  const dispatch = useDispatch()
  // Fetch the workflow root object to read display orientation
  const rootObject = useObject(rootId)

  // Helper to interpret truthy values for orientation flags
  const isTruthy = useCallback(v => {
    if (v === true || v === 1) return true
    if (typeof v === 'string') {
      const s = v.trim().toLowerCase()
      return s === 'true' || s === '1' || s === 'yes' || s === 'on'
    }
    return false
  }, [])

  const windowManager = useWindowManager()

  // Helper to push a debug event into the overlay (per workflow root)
  const pushDbg = useCallback(
    (type, msg) => {
      try {
        if (!rootId) return
        dispatch(
          pushWorkflowDebugEvent({
            rootId,
            event: { at: new Date().toISOString(), type, msg }
          })
        )
      } catch (_) {}
    },
    [dispatch, rootId]
  )

  const onObjectEditEvent = useCallback(emitData => {
    if (emitData?.object?.nameSpace?.includes('S48.SYS.WF')) {
      console.log('WorkflowGoDiagram RTU edit', emitData)
      // Rely on store updates to refresh model; avoid local mutations here
    }
  }, [])

  const onObjectRemoteEditEvent = useCallback(emitData => {
    if (emitData?.nameSpace?.includes('S48.SYS.WF')) {
      console.log('WorkflowGoDiagram RTU remote edit', emitData)
    }
  }, [])

  useRTUSubscription({
    onObjectEditEvent,
    onObjectRemoteEditEvent
  })

  const diagramRef = useRef(null)
  const diagramDivRef = useRef(null)
  const initializedRef = useRef(false) // Guard to prevent re-initialization
  const selectedNodeKeyRef = useRef(null)
  const dragStartNodeRef = useRef(null)
  const viewRootKeyRef = useRef(null)
  const ancestorStubRef = useRef({ node: null, link: null })
  const descPlaceholdersRef = useRef(new Map()) // childKey -> {stub, link, hiddenKeys:Set, parentKey}
  const ancPlaceholdersRef = useRef(new Map()) // childKey -> {stub, link, hiddenKeys:Set, parentKey}
  const initialCollapseAppliedRef = useRef(false)
  // Freeze viewport helper
  const freezeViewportRef = useRef(false)
  // Background highlight box that follows a specific node (non-model part)
  const highlightBoxRef = useRef({ part: null, targetKey: null })
  // Track whether we've already auto-centered for a given highlighted key + obId to avoid repeat moves
  const centeredKeySigRef = useRef(null)
  // Track last highlighted node key to compute a path between highlights
  const lastHighlightedKeyRef = useRef(null)
  // Track non-model blue path highlight boxes: key -> Part
  const pathHighlightsRef = useRef(new Map())
  // Mirror store path keys for layout sync
  // const pathHighlightKeysRef = useRef([])
  // // Feature flag to temporarily disable path highlights
  // const PATH_FEATURE_ENABLED = false
  // // Keep a live ref so long-lived listeners see the latest flag
  // const pathFeatureEnabledRef = useRef(!!PATH_FEATURE_ENABLED)
  // useEffect(() => {
  //   pathFeatureEnabledRef.current = !!PATH_FEATURE_ENABLED
  // }, [PATH_FEATURE_ENABLED])
  // Current path color: 'blue' for ancestor/up path, 'grey' for descendant/sideways
  //const pathHighlightColorRef = useRef('blue')
  // Debug panel now follows global dev mode from WindowManager
  const debugOpen = !!windowManager?.isDebugmode
  const [redrawCount, setRedrawCount] = useState(0)

  const [debugInfo, setDebugInfo] = useState({
    time: null,
    nodes: 0,
    links: 0,
    rootId: rootId ?? formObject?.obId ?? null,
    signatureHash: '',
    viewRootKey: null,
    selectedNodeKey: null,
    descPlaceholders: 0,
    ancPlaceholders: 0,
    initialized: false
  })

  const [redrawHistory, setRedrawHistory] = useState([])
  // Pull per-root debug events from workflow slice
  const wfUi = useSelector(state => workflowUiByRoot(state, rootId))
  const debugEvents = useMemo(() => wfUi?.debugEvents || [], [wfUi])
  // Derived stable dependencies for orientation effect
  const rootOrientation = rootObject ? rootObject.displayhorizontally : undefined
  const formOrientation = formObject ? formObject.displayhorizontally : undefined
  const formObId = formObject ? formObject.obId : undefined

  // keep a ref mirror for transient scroll preservation
  useEffect(() => {
    selectedNodeKeyRef.current = selectedNodeKey ?? selectedNode?.key ?? null
  }, [selectedNodeKey, selectedNode])

  // (removed redundant unmount-only cleanup; handled by init effect's cleanup)

  const handleRedraw = () => {
    initializedRef.current = false
  }

  const focusNode = useCallback(key => {
    if (diagramRef.current) {
      const diagram = diagramRef.current
      const part = diagram.findPartForKey(key)
      if (part) {
        diagram.select(part)
        diagram.centerRect(part.actualBounds)
      }
    }
  }, [])

  // keep latest viewRootKey in a ref for listeners
  useEffect(() => {
    viewRootKeyRef.current = viewRootKey ?? null
  }, [viewRootKey])

  // nodeArray/linkArray now come from useWorkflowEdit

  // React to changes in rootObject.displayhorizontally by updating the TreeLayout angle
  useEffect(() => {
    const diagram = diagramRef.current
    if (!diagram) return

    const flag =
      (rootObject ? rootObject.displayhorizontally : undefined) ??
      (formObject ? formObject.displayhorizontally : undefined)
    const desiredAngle = isTruthy(flag) ? 0 : 90
    const layout = diagram.layout
    if (layout && layout.angle !== desiredAngle) {
      const restore = (() => {
        try {
          const rootKey = rootId || (formObject ? formObject.obId : undefined)
          const root = rootKey ? diagram.findPartForKey(rootKey) : null
          const oldCenterDoc = root ? root.actualBounds.center.copy() : null
          const oldPos = diagram.position.copy()
          return function () {
            try {
              if (oldCenterDoc) {
                const currRoot = rootKey ? diagram.findPartForKey(rootKey) : null
                if (currRoot) {
                  const newCenterDoc = currRoot.actualBounds.center.copy()
                  const deltaDoc = newCenterDoc.copy().subtract(oldCenterDoc)
                  const candidate = oldPos.copy().add(deltaDoc)
                  diagram.position = candidate
                } else {
                  diagram.position = oldPos
                }
              } else {
                diagram.position = oldPos
              }
            } catch (_) {}
          }
        } catch (_) {
          return function () {}
        }
      })()
      diagram.startTransaction('update layout angle')
      layout.angle = desiredAngle
      diagram.commitTransaction('update layout angle')
      // Trigger layout and restore viewport
      diagram.layoutDiagram(true)
      restore()
    }
  }, [rootOrientation, formOrientation, isTruthy, rootId, formObId, rootObject, formObject])

  // Initialize the GoJS diagram and define node & link templates.
  // Intentionally run once: diagram init + listeners; dependencies would cause unwanted re-initialization
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (initializedRef.current) {
      console.log('Diagram already initialized')
      return // Prevent re-initialization
    }
    initializedRef.current = true
    console.log('>>>> useEffect Initializing diagram')
    const $ = go.GraphObject.make
    // Initial angle prefers root object's setting; fall back to current form object; default vertical (90)

    const initialAngle = (() => {
      const flag = (rootObject && rootObject.displayhorizontally) ?? formObject?.displayhorizontally
      return isTruthy(flag) ? 0 : 90
    })()

    // Keep legacy name for angle usage below
    const displayAngle = initialAngle

    const diagram = $(go.Diagram, diagramDivRef.current, {
      'undoManager.isEnabled': true,
      // Prevent automatic centering/scaling that can cause jumps; let us manage viewport explicitly
      initialAutoScale: go.Diagram.None,
      contentAlignment: go.Spot.None,
      autoScale: go.Diagram.None,
      scrollMode: go.Diagram.InfiniteScroll,
      layout: $(go.TreeLayout, { angle: initialAngle, layerSpacing: 80, nodeSpacing: 40 })
    })
    // Disable in-diagram text editing; renames must flow from underlying object updates
    if (diagram?.toolManager?.textEditingTool) {
      diagram.toolManager.textEditingTool.isEnabled = false
    }
    // Prevent any internal attempts to move the viewport when frozen
    diagram.positionComputation = (d, pt) => (freezeViewportRef.current ? d.position : pt)
    // Disable all animations (layout, model changes, etc.) for a snappier UX
    if (diagram.animationManager) {
      diagram.animationManager.initialAnimationStyle = go.AnimationManager.None
      diagram.animationManager.isEnabled = false
    }
    // Set explicit width and height on the diagram's div element
    if (diagramDivRef.current) {
      diagramDivRef.current.style.width = '100%' // specify desired width
      diagramDivRef.current.style.height = '100%' // specify desired height
    }
    diagram.scale = 0.8

    // Helpers for ephemeral stub nodes/links (non-model)
    // Pin the root node's on-screen position across layout-affecting changes
    function createRootPinRestorer() {
      try {
        const rootKey = rootId || formObject?.obId
        const root = rootKey ? diagram.findPartForKey(rootKey) : null
        if (!root) return function noop() {}

        const oldCenterDoc = root.actualBounds.center.copy()
        const oldPos = diagram.position.copy()

        // Snap helper to avoid cumulative sub-pixel drift
        const snapToPixels = (pt, s) => {
          const scale = s && isFinite(s) && s > 0 ? s : 1
          return new go.Point(Math.round(pt.x * scale) / scale, Math.round(pt.y * scale) / scale)
        }

        return function restoreAfterLayout() {
          let restored = false

          const handler = () => {
            try {
              const currRoot = diagram.findPartForKey(rootKey)
              if (currRoot) {
                const newCenterDoc = currRoot.actualBounds.center.copy()
                const deltaDoc = newCenterDoc.copy().subtract(oldCenterDoc)
                const candidate = oldPos.copy().add(deltaDoc)
                const snapped = snapToPixels(candidate, diagram.scale)
                // Prevent internal re-computation of position while adjusting
                const prevFreeze = freezeViewportRef.current
                freezeViewportRef.current = true
                diagram.position = snapped
                freezeViewportRef.current = prevFreeze
              } else {
                diagram.position = oldPos
              }
            } catch (_) {
              try {
                diagram.position = oldPos
              } catch (_) {}
            } finally {
              if (!restored) {
                restored = true
                diagram.removeDiagramListener('LayoutCompleted', handler)
              }
            }
          }
          // One-time after next layout
          diagram.addDiagramListener('LayoutCompleted', handler)
          // Fallback in case no layout fires (rare): microtask defer
          setTimeout(() => {
            if (!restored) handler()
          }, 0)
        }
      } catch (_) {
        return function noop() {}
      }
    }

    function removeAncestorStub() {
      const { node, link } = ancestorStubRef.current || {}
      if (link && link.diagram) diagram.remove(link)
      if (node && node.diagram) diagram.remove(node)
      ancestorStubRef.current = { node: null, link: null }
    }

    function positionNearNode(target, side = 'before') {
      if (!target) return null
      const b = target.actualBounds
      const angle = displayAngle // 0 horizontal (left->right), 90 vertical (top->down)
      const inset = 12
      if (side === 'before') {
        return angle === 0 ? new go.Point(b.x - inset, b.centerY) : new go.Point(b.centerX, b.y - inset)
      } else {
        return angle === 0 ? new go.Point(b.right + inset, b.centerY) : new go.Point(b.centerX, b.bottom + inset)
      }
    }

    function createAncestorStubFor(target) {
      removeAncestorStub()
      if (!target) return

      const stub = $(
        go.Node,
        'Auto',
        {
          selectable: false,
          pickable: true,
          isLayoutPositioned: false,
          cursor: 'pointer'
        },
        $(go.Shape, 'RoundedRectangle', { fill: 'white', stroke: 'gray', width: 16, height: 16, parameter1: 2 }),
        $(go.Shape, 'PlusLine', { stroke: 'black', strokeWidth: 2, width: 10, height: 10 })
      )
      stub.click = function () {
        const oldPos = diagram.position.copy()
        freezeViewportRef.current = true
        // Clear view root via existing API and show all
        setViewRootKey(null)
        diagram.startTransaction('clear view root via stub')
        diagram.nodes.each(n => (n.visible = true))
        diagram.links.each(l => (l.visible = true))
        diagram.commitTransaction('clear view root via stub')
        removeAncestorStub()
        // restore viewport to prevent jumping
        diagram.position = oldPos
        freezeViewportRef.current = false
      }
      const pos = positionNearNode(target, 'before')
      stub.location = pos

      const l = $(
        go.Link,
        {
          selectable: false,
          routing: go.Routing.Orthogonal,
          corner: 10,
          curve: go.Curve.JumpOver,
          fromEndSegmentLength: 24,
          toEndSegmentLength: 24,
          fromSpot: displayAngle === 0 ? go.Spot.Right : go.Spot.Bottom,
          toSpot: displayAngle === 0 ? go.Spot.Left : go.Spot.Top
        },
        $(go.Shape, { strokeWidth: 3, stroke: 'gray' }),
        $(go.Shape, { toArrow: 'Standard', fromArrow: 'Standard', stroke: 'gray' })
      )
      l.fromNode = stub
      l.toNode = target
      diagram.add(stub)
      diagram.add(l)
      ancestorStubRef.current = { node: stub, link: l }
    }

    function updateDescendantStubFor(nodePart) {
      if (!nodePart) return
      let hasChildren = false
      nodePart.findTreeChildrenNodes().each(() => {
        hasChildren = true
      })
      const collapsed = !nodePart.isTreeExpanded
      const childKey = nodePart.data?.key ?? nodePart.data?.obId
      // Only clear placeholders when expanded or no children; creation is triggered explicitly by controls.
      if (!hasChildren || !collapsed) {
        if (childKey) clearDescendantPlaceholder(childKey)
      }
    }

    // Ancestor placeholder helpers (non-model)
    function clearAncestorPlaceholder(childKey) {
      const entry = ancPlaceholdersRef.current.get(childKey)
      if (!entry) return
      const { stub, link } = entry
      if (link && link.diagram) diagram.remove(link)
      if (stub && stub.diagram) diagram.remove(stub)
      ancPlaceholdersRef.current.delete(childKey)
    }

    function expandAncestorPlaceholder(childKey) {
      const entry = ancPlaceholdersRef.current.get(childKey)
      if (!entry) return

      const childPart = diagram.findPartForKey(childKey)
      const oldPos = diagram.position.copy()
      freezeViewportRef.current = true
      diagram.startTransaction('expand ancestor placeholder')
      // restore hidden nodes
      entry.hiddenKeys.forEach(k => {
        const p = diagram.findPartForKey(k)
        if (p) p.visible = true
      })
      // restore any links touching the hidden ancestors
      diagram.links.each(l => {
        const fromK = l.fromNode && l.fromNode.key
        const toK = l.toNode && l.toNode.key
        if (fromK && toK && (entry.hiddenKeys.has(fromK) || entry.hiddenKeys.has(toK))) l.visible = true
      })
      diagram.commitTransaction('expand ancestor placeholder')

      clearAncestorPlaceholder(childKey)
      diagram.position = oldPos
      freezeViewportRef.current = false
    }

    function createAncestorPlaceholder(childPart) {
      if (!childPart) return
      const childKey = childPart.data?.key ?? childPart.data?.obId
      if (!childKey) return
      if (ancPlaceholdersRef.current.has(childKey)) return

      const oldPos = diagram.position.copy()
      freezeViewportRef.current = true

      // Build set of ancestors to hide (parent chain)
      const hiddenKeys = new Set()
      let parent = childPart.findTreeParentNode()
      const immediateParentKey = parent ? parent.data?.key ?? parent.data?.obId : null
      while (parent) {
        if (hiddenKeys.has(parent.key)) break
        hiddenKeys.add(parent.key)
        parent = parent.findTreeParentNode()
      }
      if (hiddenKeys.size === 0) return

      diagram.startTransaction('collapse ancestors into placeholder')
      // Hide ancestors and any links touching them
      diagram.nodes.each(n => {
        if (hiddenKeys.has(n.key)) n.visible = false
      })
      diagram.links.each(l => {
        const fromK = l.fromNode && l.fromNode.key
        const toK = l.toNode && l.toNode.key
        if (fromK && toK && (hiddenKeys.has(fromK) || hiddenKeys.has(toK))) l.visible = false
      })

      // Create placeholder styled like a node
      const count = hiddenKeys.size

      const stub = $(
        go.Node,
        'Auto',
        {
          selectable: false,
          pickable: true,
          cursor: 'pointer',
          layerName: 'Foreground',
          locationSpot: go.Spot.Center
        },
        $(go.Shape, 'RoundedRectangle', {
          name: 'PH_SHAPE_ANC',
          fill: 'rgba(200,200,200,0.25)',
          stroke: 'gray',
          strokeDashArray: [6, 4],
          parameter1: 4
        }),
        $(
          go.Panel,
          'Horizontal',
          { alignment: go.Spot.Center, defaultAlignment: go.Spot.Center },
          $(go.Shape, 'PlusLine', { stroke: 'black', strokeWidth: 2, width: 14, height: 14 }),
          $(
            go.TextBlock,
            { margin: new go.Margin(0, 4, 0, 6), font: 'bold 10px sans-serif', stroke: '#333' },
            `+${count}`
          )
        )
      )
      stub.click = function () {
        expandAncestorPlaceholder(childKey)
      }

      diagram.add(stub)
      // Link placeholder (as parent) -> child

      const linkAnc = $(
        go.Link,
        {
          selectable: false,
          routing: go.Routing.Orthogonal,
          corner: 10,
          curve: go.Curve.JumpOver,
          fromEndSegmentLength: 24,
          toEndSegmentLength: 24,
          fromSpot: displayAngle === 0 ? go.Spot.Right : go.Spot.Bottom,
          toSpot: displayAngle === 0 ? go.Spot.Left : go.Spot.Top,
          layerName: 'Foreground'
        },
        $(go.Shape, { strokeWidth: 3, stroke: 'gray' }),
        $(go.Shape, { toArrow: 'Standard', fromArrow: 'Standard', stroke: 'gray' })
      )
      linkAnc.fromNode = stub
      linkAnc.toNode = childPart
      diagram.add(linkAnc)

      // Size to match the immediate parent (or child if parent not found)
      const sizePart = immediateParentKey ? diagram.findPartForKey(immediateParentKey) : childPart
      const b = sizePart ? sizePart.actualBounds : childPart.actualBounds
      const ph = stub.findObject('PH_SHAPE_ANC')
      if (ph) ph.desiredSize = new go.Size(b.width, b.height)

      diagram.commitTransaction('collapse ancestors into placeholder')

      ancPlaceholdersRef.current.set(childKey, { stub, link: linkAnc, hiddenKeys, parentKey: immediateParentKey })
      diagram.position = oldPos
      freezeViewportRef.current = false
    }

    // Descendant placeholder helpers (non-model)
    function clearDescendantPlaceholder(childKey) {
      const entry = descPlaceholdersRef.current.get(childKey)
      if (!entry) return
      const { stub, link } = entry
      if (link && link.diagram) diagram.remove(link)
      if (stub && stub.diagram) diagram.remove(stub)
      descPlaceholdersRef.current.delete(childKey)
    }

    function expandDescendantPlaceholder(childKey) {
      const entry = descPlaceholdersRef.current.get(childKey)
      if (!entry) return

      const childPart = diagram.findPartForKey(childKey)
      const oldPos = diagram.position.copy()
      freezeViewportRef.current = true
      diagram.startTransaction('expand descendant placeholder')
      // mark the child expanded so link icons update
      if (childPart) childPart.isTreeExpanded = true
      // restore hidden nodes and links
      entry.hiddenKeys.forEach(k => {
        const p = diagram.findPartForKey(k)
        if (p) p.visible = true
      })
      // Restore all links that touched the hidden subtree (both internal and edges to parent)
      diagram.links.each(l => {
        const fromK = l.fromNode && l.fromNode.key
        const toK = l.toNode && l.toNode.key
        if (fromK && toK && (entry.hiddenKeys.has(fromK) || entry.hiddenKeys.has(toK))) l.visible = true
      })
      diagram.commitTransaction('expand descendant placeholder')

      clearDescendantPlaceholder(childKey)
      diagram.position = oldPos
      freezeViewportRef.current = false
    }

    function createDescendantPlaceholder(parentPart, childPart) {
      if (!parentPart || !childPart) return
      const childKey = childPart.data?.key ?? childPart.data?.obId
      if (descPlaceholdersRef.current.has(childKey)) return // already exists

      const oldPos = diagram.position.copy()
      freezeViewportRef.current = true

      // Build set of nodes to hide: child + all descendants
      const hiddenKeys = new Set()

      const walk = part => {
        if (!part || hiddenKeys.has(part.key)) return
        hiddenKeys.add(part.key)
        part.findTreeChildrenNodes().each(c => walk(c))
      }

      walk(childPart)

      // Hide nodes and their internal links
      diagram.startTransaction('collapse into placeholder')
      // collapse the child logically so bindings (icons) switch
      childPart.isTreeExpanded = false
      diagram.nodes.each(n => {
        if (hiddenKeys.has(n.key)) n.visible = false
      })
      diagram.links.each(l => {
        const fromK = l.fromNode && l.fromNode.key
        const toK = l.toNode && l.toNode.key
        if (fromK && toK && (hiddenKeys.has(fromK) || hiddenKeys.has(toK))) l.visible = false
      })

      // Create placeholder styled like a node, sized to the hidden child
      const count = hiddenKeys.size

      const stub = $(
        go.Node,
        'Auto',
        {
          selectable: false,
          pickable: true,
          cursor: 'pointer',
          layerName: 'Foreground',
          locationSpot: go.Spot.Center
        },
        $(go.Shape, 'RoundedRectangle', {
          name: 'PH_SHAPE',
          fill: 'rgba(200,200,200,0.25)',
          stroke: 'gray',
          strokeDashArray: [6, 4],
          parameter1: 4
        }),
        $(
          go.Panel,
          'Horizontal',
          { alignment: go.Spot.Center, defaultAlignment: go.Spot.Center },
          $(go.Shape, 'PlusLine', { stroke: 'black', strokeWidth: 2, width: 14, height: 14 }),
          $(
            go.TextBlock,
            { margin: new go.Margin(0, 4, 0, 6), font: 'bold 10px sans-serif', stroke: '#333' },
            `+${count}`
          )
        )
      )
      stub.click = function () {
        expandDescendantPlaceholder(childKey)
      }

      // Let layout position this placeholder like a normal child
      diagram.add(stub)

      // Link parent -> stub
      const l = $(
        go.Link,
        {
          selectable: false,
          routing: go.Routing.Orthogonal,
          corner: 10,
          curve: go.Curve.JumpOver,
          fromEndSegmentLength: 24,
          toEndSegmentLength: 24,
          fromSpot: displayAngle === 0 ? go.Spot.Right : go.Spot.Bottom,
          toSpot: displayAngle === 0 ? go.Spot.Left : go.Spot.Top,
          layerName: 'Foreground'
        },
        $(go.Shape, { strokeWidth: 3, stroke: 'gray' }),
        $(go.Shape, { toArrow: 'Standard', fromArrow: 'Standard', stroke: 'gray' })
      )
      l.fromNode = parentPart
      l.toNode = stub
      diagram.add(l)

      // Size placeholder shape to match the child now; will also update on layout
      const b = childPart.actualBounds
      const phShape = stub.findObject('PH_SHAPE')
      if (phShape) phShape.desiredSize = new go.Size(b.width, b.height)

      diagram.commitTransaction('collapse into placeholder')

      descPlaceholdersRef.current.set(childKey, { stub, link: l, hiddenKeys, parentKey: parentPart.data?.key })
      diagram.position = oldPos
      freezeViewportRef.current = false
    }

    // Helper to update drop port visibility for all nodes:
    function updateDropPorts(isLinkActive) {
      diagram.nodes.each(node => {
        if (node.data) {
          // Only display drop port if linking is active and node meets condition.
          const showDrop = isLinkActive && node?.data?.nameSpace === 'S48.SYS.WF.ACTION'
          diagram.model.setDataProperty(node.data, 'dropVisible', showDrop)
        }
      })
    }

    // Validate a proposed reparent (fromKey becomes parent of toKey) won't create a cycle or self-parent.
    // Returns true if it's safe, false if it would create a circular reference.
    function canReparentWithoutCycle(fromKey, toKey) {
      try {
        if (!fromKey || !toKey) return false
        // self-link
        if (fromKey === toKey) return false

        const visited = new Set()
        // If the child (toKey) is an ancestor of the new parent (fromKey), this would create a cycle
        let curr = diagram.findPartForKey(fromKey)
        let guard = 0
        while (curr && guard++ < 10000) {
          if (visited.has(curr.key)) {
            // Detected an existing cycle in the chain; treat as unsafe
            return false
          }
          visited.add(curr.key)
          if (curr.key === toKey) return false // cycle if we make toKey child of its descendant
          curr = curr.findTreeParentNode()
        }
        return true
      } catch (e) {
        // On any unexpected error, be safe and disallow reparent to avoid corrupting the tree
        console.warn('[WF] canReparentWithoutCycle check failed; blocking link', e)
        return false
      }
    }

    // Define listeners as named functions
    const backgroundClickListener = function (e) {
      setDrawerOpen(false)
      setSelectedNode(null)
      // Clear temporary view root on background click
      setViewRootKey(null)
    }

    const linkDrawnListener = function (e) {
      const link = e.subject
      if (link) {
        console.log('>>>>>> New link: from ' + link.fromNode.data.key + ' to ' + link.toNode.data.key)

        const from = link.fromNode.data.key
        const to = link.toNode.data.key

        // Guard: prevent circular references or self-parenting
        if (!canReparentWithoutCycle(from, to)) {
          console.warn('[WF] Prevented circular reference: attempted to parent', from, '->', to)
          // Remove the invalid link immediately to avoid transient layout glitches
          try {
            diagram.remove(link)
          } catch (err) {}
          return
        }

        // Remove any existing incoming links to the child node (other than the new link)

        console.log('Dispatching move ' + from + ' to ' + to)
        moveChild({ parentId: from, obId: to })

        try {
          const child = link.toNode
          child.findLinksInto().each(function (existingLink) {
            if (existingLink !== link) {
              diagram.remove(existingLink)
            }
          })
        } catch (error) {}

        // // Relink using the new values: update the child node's parent field in the model
        // diagram.model.startTransaction("relink")
        // diagram.model.setDataProperty(child.data, "parentId", link.fromNode.data.key)
        // diagram.model.commitTransaction("relink")
      }
    }

    // Add diagram listeners
    diagram.addDiagramListener('BackgroundSingleClicked', backgroundClickListener)
    diagram.addDiagramListener('LinkDrawn', linkDrawnListener)

    // Expose helpers on diagram for external effects
    diagram.__createAncestorStubFor = createAncestorStubFor
    diagram.__removeAncestorStub = removeAncestorStub
    diagram.__updateDescendantStubFor = updateDescendantStubFor
    diagram.__createDescendantPlaceholder = (parentPart, childPart) =>
      createDescendantPlaceholder(parentPart, childPart)
    // Expose ancestor placeholder toggler for node-level control
    diagram.__toggleAncestorPlaceholderForKey = childKey => {
      if (!childKey) return
      const child = diagram.findPartForKey(childKey)
      if (!child) return
      if (ancPlaceholdersRef.current.has(childKey)) {
        expandAncestorPlaceholder(childKey)
      } else {
        createAncestorPlaceholder(child)
      }
    }

    // Expose root pin restorer so later effects can preserve viewport across model changes
    diagram.__createRootPinRestorer = createRootPinRestorer

    // Keep stubs positioned/updated after layout changes
    diagram.addDiagramListener('LayoutCompleted', () => {
      // One-time initial collapse after first layout for correct sizing/placement
      if (!initialCollapseAppliedRef.current) {
        const isTruthy = v => v === true || v === 'true' || v === 1 || v === '1'
        diagram.nodes.each(parentNode => {
          try {
            const data = parentNode.data || {}

            const shouldCollapseChildren =
              isTruthy(data.childrencollapsed) || data?.nameSpace === 'S48.SYS.WF.CLIPBOARD'
            if (!shouldCollapseChildren) return
            parentNode.findTreeChildrenNodes().each(childNode => {
              try {
                const childKey = childNode?.data?.key ?? childNode?.data?.obId
                if (!childKey) return
                if (descPlaceholdersRef.current.has(childKey)) return
                if (typeof diagram.__createDescendantPlaceholder === 'function') {
                  diagram.__createDescendantPlaceholder(parentNode, childNode)
                }
              } catch (_) {}
            })
          } catch (_) {}
        })
        initialCollapseAppliedRef.current = true
      }
      const key = viewRootKeyRef.current
      if (key) {
        const part = diagram.findPartForKey(key)
        if (part) {
          // ensure stub exists and is positioned
          const { node: stub } = ancestorStubRef.current || {}
          if (!stub) createAncestorStubFor(part)
          else stub.location = positionNearNode(part, 'before')
        }
      } else {
        removeAncestorStub()
      }
      // update descendant placeholders for all nodes
      diagram.nodes.each(n => updateDescendantStubFor(n))

      // update descendant placeholder sizes to match the hidden child; let layout handle positions
      descPlaceholdersRef.current.forEach((entry, childKey) => {
        const child = diagram.findPartForKey(childKey)
        if (child && entry.stub) {
          const b = child.actualBounds
          const shape = entry.stub.findObject('PH_SHAPE')
          if (shape) shape.desiredSize = new go.Size(b.width, b.height)
        }
      })
      // update ancestor placeholder sizes to match the immediate parent; positions by layout
      ancPlaceholdersRef.current.forEach((entry, childKey) => {
        const parent = entry.parentKey ? diagram.findPartForKey(entry.parentKey) : null
        const refPart = parent || diagram.findPartForKey(childKey)
        if (refPart && entry.stub) {
          const b = refPart.actualBounds
          const shape = entry.stub.findObject('PH_SHAPE_ANC')
          if (shape) shape.desiredSize = new go.Size(b.width, b.height)
        }
      })

      // Keep highlight box synced with its target node size/position
      try {
        const hl = highlightBoxRef.current
        if (hl && hl.part && hl.targetKey) {
          const target = diagram.findPartForKey(hl.targetKey)
          if (target && target.visible) {
            const b = target.actualBounds
            const pad = 24
            const shape = hl.part.findObject('HL_SHAPE')
            if (shape) shape.desiredSize = new go.Size(b.width + pad * 2, b.height + pad * 2)
            hl.part.location = b.center
            hl.part.visible = true
          } else {
            // If target is currently hidden (e.g. collapsed), hide highlight as well
            hl.part.visible = false
          }
        }
      } catch (_) {}

      // // Sync path highlights only when enabled
      // try {
      //   if (!pathFeatureEnabledRef.current) {
      //     if (typeof diagram.__removePathHighlights === 'function') diagram.__removePathHighlights()
      //     return
      //   }
      //   const keys = Array.isArray(pathHighlightKeysRef.current) ? pathHighlightKeysRef.current : []
      //   if (keys.length > 0 && typeof diagram.__ensurePathHighlightForKeys === 'function') {
      //     diagram.__ensurePathHighlightForKeys(keys)
      //   }
      // } catch (_) {}
    })

    // Animations are globally disabled above; nothing else to toggle here

    // Enhance linking behavior with validation to prevent circular refs before link creation
    const linkingTool = diagram.toolManager.linkingTool
    if (linkingTool) {
      // Validate potential links
      linkingTool.linkValidation = (fromNode, fromPort, toNode, toPort) => {
        try {
          const fromKey = fromNode?.data?.key ?? fromNode?.key
          const toKey = toNode?.data?.key ?? toNode?.key
          return canReparentWithoutCycle(fromKey, toKey)
        } catch (e) {
          return false
        }
      }
    }
    // Override doActivate and doDeactivate of the linking tool (kept as reference; not needed now)
    //###########################################################
    //###########################################################
    // const linkingTool = diagram.toolManager.linkingTool
    // const origActivate = linkingTool.doActivate
    // linkingTool.doActivate = function () {
    //   // Activate the linking tool as usual
    //   origActivate.call(linkingTool)
    //   console.log('Activate linking tool linkingTool', linkingTool)
    //   // Store the node that is being dragged from
    //   if (linkingTool.originalToNode) {
    //     const data = linkingTool.originalToNode.data
    //     if (data) {
    //       console.log('StartDrag TO NODE', data)
    //       console.log('...nameSpace...', data.nameSpace)

    //       // const metaData = getMetaData(data.nameSpace).then(data => {
    //       //   console.log('StartDrag TO NODE metaData', data) // This is the metadata for the node
    //       // })
    //       //console.log('StartDrag TO NODE metaData', metaData)
    //     }
    //   } else if (linkingTool.originalFromNode) {
    //     const data = linkingTool.originalFromNode.data
    //     console.log('StartDrag FROM NODE', data)
    //     console.log('...nameSpace', data.nameSpace)

    //     // const fromNode = linkingTool.originalFromNode
    //     // if (fromNode && fromNode.data) {
    //     //   const nodeType = fromNode.data.nameSpace
    //     //   console.log('Dragging from node:', fromNode.data, 'nodeType:', nodeType)
    //     //   // Only allow linking from nodes of type 'S48.SYS.WF.ACTION'
    //     //   const canLink = nodeType === 'S48.SYS.WF.ACTION'
    //     //   updateDropPorts(canLink)
    //     // } else {
    //     //   // If no node is detected, disable drop ports
    //     //   updateDropPorts(false)
    //     // }
    //   } else {
    //     // If temporaryFromNode is null, disable drop ports
    //     //updateDropPorts(false)
    //   }
    // }
    // const origDeactivate = linkingTool.doDeactivate
    // linkingTool.doDeactivate = function () {
    //   updateDropPorts(false)
    //   origDeactivate.call(linkingTool)
    //   dragStartNodeRef.current = null // Clear the reference after the drag operation
    // }

    // Create and add the node template
    const nodeTemplate = createNodeTemplate(
      setSelectedNode,
      setDrawerOpen,
      hasChilden,
      windowManager,
      setViewRootKey,
      viewRootKey,
      updateNodeText
    )
    diagram.nodeTemplateMap.add('', nodeTemplate)

    // Define a link template with inline controls.
    diagram.linkTemplate = $(
      go.Link,
      {
        routing: go.Routing.Orthogonal,
        corner: 10,
        curve: go.Curve.JumpOver,
        selectable: false,
        relinkableFrom: false,
        relinkableTo: false,
        fromEndSegmentLength: 24,
        toEndSegmentLength: 24,
        // Do not draw links attached to the synthetic parent ROOT node
        visible: true
      },
      new go.Binding('visible', '', (data, part) => {
        const link = part
        if (!link) return true
        const fromNode = link.fromNode?.data
        const toNode = link.toNode?.data
        const hideFrom = Utils.isSyntheticParentRootNode && Utils.isSyntheticParentRootNode(fromNode)
        const hideTo = Utils.isSyntheticParentRootNode && Utils.isSyntheticParentRootNode(toNode)
        return !(hideFrom || hideTo)
      }).ofObject(),
      $(go.Shape, { strokeWidth: 3, stroke: 'gray' }),
      $(go.Shape, { toArrow: 'Standard', fromArrow: 'Standard', stroke: 'gray' }),
      // Descendant control placed just back from the arrow head: collapse/expand child subtree
      $(
        go.Panel,
        'Auto',
        {
          segmentIndex: -1, // last segment
          segmentFraction: 0.92, // near the arrowhead
          isActionable: true,
          cursor: 'pointer',
          click: (e, obj) => {
            const link = obj.part
            if (!link) return
            const child = link.toNode
            if (!child) return
            const diagram = link.diagram
            const parent = link.fromNode
            const childKey = child.data?.key ?? child.data?.obId
            // If placeholder exists -> expand; else collapse into placeholder
            if (descPlaceholdersRef.current.has(childKey)) {
              // expand back
              const entry = descPlaceholdersRef.current.get(childKey)
              expandDescendantPlaceholder(childKey)
            } else {
              createDescendantPlaceholder(parent, child)
            }
          }
        },
        $(go.Shape, 'RoundedRectangle', { fill: 'white', stroke: 'gray', width: 14, height: 14, parameter1: 2 }),
        $(
          go.Shape,
          { stroke: 'black', strokeWidth: 2, width: 10, height: 10 },
          new go.Binding('figure', '', (data, target) => {
            const link = target.part
            const child = link && link.toNode
            return child && child.isTreeExpanded ? 'MinusLine' : 'PlusLine'
          })
        )
      )
    )

    diagramRef.current = diagram

    // Highlight helpers (non-model background part)
    function removeHighlightBox() {
      try {
        const { part } = highlightBoxRef.current || {}
        if (part && part.diagram) diagram.remove(part)
      } catch (_) {}
      highlightBoxRef.current = { part: null, targetKey: null }
    }

    function ensureHighlightForKey(targetKey) {
      try {
        if (!targetKey) return
        const target = diagram.findPartForKey(targetKey)
        if (!target) {
          // If target not found, remove any existing highlight to avoid stale position
          removeHighlightBox()
          return
        }
        const existing = highlightBoxRef.current.part
        const $ = go.GraphObject.make
        let box = existing
        if (!box) {
          box = $(
            go.Part,
            'Auto',
            {
              selectable: false,
              pickable: false,
              layerName: 'Background',
              locationSpot: go.Spot.Center,
              isLayoutPositioned: false
            },
            $(go.Shape, 'RoundedRectangle', {
              name: 'HL_SHAPE',
              fill: 'rgba(255, 200, 0, 0.35)',
              stroke: '#ff9800',
              strokeWidth: 3,
              parameter1: 4
            })
          )
          diagram.add(box)
          highlightBoxRef.current.part = box
        }
        const b = target.actualBounds
        const pad = 24
        const shape = box.findObject('HL_SHAPE')
        if (shape) shape.desiredSize = new go.Size(b.width + pad * 2, b.height + pad * 2)
        box.location = b.center
        box.visible = target.visible !== false
        highlightBoxRef.current.targetKey = targetKey
      } catch (_) {}
    }

    // Blue path highlight helpers (non-model background parts)
    function removePathHighlights() {
      try {
        const map = pathHighlightsRef.current
        if (map && map.size) {
          map.forEach(part => {
            try {
              if (part && part.diagram) diagram.remove(part)
            } catch (_) {}
          })
          map.clear()
        }
      } catch (_) {}
    }

    // function ensurePathHighlightForKeys(keys) {
    //   if (!pathFeatureEnabledRef.current) return
    //   if (!Array.isArray(keys) || keys.length === 0) return
    //   const $ = go.GraphObject.make
    //   const map = pathHighlightsRef.current
    //   // Choose palette based on current path direction
    //   const colorKey = pathHighlightColorRef.current === 'blue' ? 'blue' : 'grey'

    //   const palette =
    //     colorKey === 'blue'
    //       ? { fill: 'rgba(25, 118, 210, 0.25)', stroke: '#55585cff' }
    //       : { fill: 'rgba(158, 158, 158, 0.25)', stroke: '#5144faff' }
    //   keys.forEach(k => {
    //     if (!k) return
    //     const target = diagram.findPartForKey(k)
    //     if (!target) return
    //     let box = map.get(k)
    //     if (!box) {
    //       box = $(
    //         go.Part,
    //         'Auto',
    //         {
    //           selectable: false,
    //           pickable: false,
    //           layerName: 'Background',
    //           locationSpot: go.Spot.Center,
    //           isLayoutPositioned: false
    //         },
    //         $(go.Shape, 'RoundedRectangle', {
    //           name: 'HL_SHAPE_PATH',
    //           fill: palette.fill,
    //           stroke: palette.stroke,
    //           strokeWidth: 2,
    //           parameter1: 4
    //         })
    //       )
    //       diagram.add(box)
    //       map.set(k, box)
    //     }
    //     try {
    //       const b = target.actualBounds
    //       const pad = 14
    //       const shape = box.findObject('HL_SHAPE_PATH')
    //       if (shape) {
    //         // Update colors in case direction just changed
    //         shape.fill = palette.fill
    //         shape.stroke = palette.stroke
    //         shape.desiredSize = new go.Size(b.width + pad * 2, b.height + pad * 2)
    //       }
    //       box.location = b.center
    //       box.visible = target.visible !== false
    //     } catch (_) {}
    //   })
    //   // Remove stale boxes for keys no longer in path
    //   Array.from(map.keys()).forEach(exKey => {
    //     if (!keys.includes(exKey)) {
    //       const part = map.get(exKey)
    //       try {
    //         if (part && part.diagram) diagram.remove(part)
    //       } catch (_) {}
    //       map.delete(exKey)
    //     }
    //   })
    // }

    // Expose for outer effects
    // Re-enable ONLY the single-node orange highlight (requested); keep path highlight helpers disabled.
    diagram.__ensureHighlightForKey = ensureHighlightForKey
    diagram.__removeHighlight = removeHighlightBox
    // Intentionally NOT exposing path highlight helpers to avoid path rendering overhead.
    // diagram.__ensurePathHighlightForKeys = ensurePathHighlightForKeys
    // diagram.__removePathHighlights = removePathHighlights

    // Cleanup: Remove listeners and clear the diagram's div.
    const pathHighlightsAtInit = pathHighlightsRef.current // retained for safe cleanup; feature still disabled
    return () => {
      if (diagramRef.current) {
        diagram.removeDiagramListener('BackgroundSingleClicked', backgroundClickListener)
        diagram.removeDiagramListener('LinkDrawn', linkDrawnListener)
        diagram.removeDiagramListener('LayoutCompleted', () => {})
        // Remove any non-model highlight part
        try {
          if (highlightBoxRef.current?.part) diagram.remove(highlightBoxRef.current.part)
          // Remove any path highlight boxes
          if (pathHighlightsAtInit?.size) {
            pathHighlightsAtInit.forEach(part => {
              try {
                if (part && part.diagram) diagram.remove(part)
              } catch (_) {}
            })
            pathHighlightsAtInit.clear()
          }
        } catch (_) {}
        diagramRef.current.div = null
      }
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // When viewRootKey changes (from node or link control), ensure ancestor stub presence
  useEffect(() => {
    const diagram = diagramRef.current
    if (!diagram) return
    if (viewRootKey) {
      const part = diagram.findPartForKey(viewRootKey)
      if (part && typeof diagram.__createAncestorStubFor === 'function') {
        diagram.__createAncestorStubFor(part)
      }
    } else if (typeof diagram.__removeAncestorStub === 'function') {
      diagram.__removeAncestorStub()
    }
  }, [viewRootKey])

  // Track whether the previous model had data to avoid clearing the diagram on transient empty states
  const prevModelHasDataRef = useRef(false)
  // Track last applied model signature to avoid unnecessary redraws on selection-only changes
  const lastModelSignatureRef = useRef('')

  // Update the model when the flattened tree data materially changes (structure or minimal node fields)
  // Only replace the model if a stable signature differs; selection changes must not trigger redraws.
  useEffect(() => {
    const diagram = diagramRef.current
    if (!diagram) {
      try {
        console.log('[WF] Diagram not initialized yet; skip model apply')
      } catch {}
      return
    }
    const hasData = (nodeArray && nodeArray.length > 0) || (linkArray && linkArray.length > 0)

    // Filter nodes: only render workflow nodes whose nameSpace starts with 'S48.SYS.WF'
    const filteredNodeArray = Array.isArray(nodeArray)
      ? nodeArray.filter(n => typeof n?.nameSpace === 'string' && n.nameSpace.startsWith('S48.SYS.WF'))
      : []
    const validKeys = new Set(filteredNodeArray.map(n => n.key))

    const filteredLinkArray = Array.isArray(linkArray)
      ? linkArray.filter(l => validKeys.has(l.from) && validKeys.has(l.to))
      : []
    const hasFiltered = filteredNodeArray.length > 0 || filteredLinkArray.length > 0

    // If underlying data exists but filtering produced nothing, clear model (do not render non-workflow nodes)
    if (!hasFiltered) {
      if (diagram.model && (lastModelSignatureRef.current || prevModelHasDataRef.current)) {
        diagram.model = new go.GraphLinksModel([], [])
        prevModelHasDataRef.current = false
        lastModelSignatureRef.current = 'WF_EMPTY_FILTERED'
        setDebugInfo(info => ({
          ...info,
          time: new Date().toISOString(),
          nodes: 0,
          links: 0,
          signatureHash: '0',
          initialized: initializedRef.current === true
        }))
      }
      return
    }

    // Avoid initial empty draw if there was no raw data at all
    if (!hasData) {
      return
    }

    // Build a stable content signature; include key, nameSpace, and label so object-driven renames trigger redraws.
    const nodeSig = (filteredNodeArray || [])
      .map(n => {
        const hideVal =
          n?.hide !== undefined ? n.hide : Array.isArray(n?.props) ? n.props.find(p => p?.key === 'hide')?.value : ''
        return `${n.key}|${n.nameSpace || ''}|${n.objName || n.text || ''}|${hideVal ?? ''}`
      })
      .sort()
      .join(',')

    const linkSig = (filteredLinkArray || [])
      .map(l => `${l.from}->${l.to}`)
      .sort()
      .join(',')
    const rootSig = rootId ? String(rootId) : ''
    const modelSignature = `${rootSig}::${nodeSig}||${linkSig}`

    if (modelSignature === lastModelSignatureRef.current) {
      // No material change; do not replace model (prevents redraw on selection changes)
      return
    }

    try {
      console.log('[WF] Diagram redraw', {
        rootId,
        nodes: filteredNodeArray?.length || 0,
        links: filteredLinkArray?.length || 0,
        time: new Date().toISOString()
      })
    } catch {}

    // Reset initial collapse gate whenever model is replaced
    initialCollapseAppliedRef.current = false

    // Preserve viewport across model replacement: keep current scale and root-centered position
    const oldScale = diagram.scale

    const restoreAfterLayout =
      typeof diagram.__createRootPinRestorer === 'function' ? diagram.__createRootPinRestorer() : () => {}

    diagram.model = new go.GraphLinksModel(filteredNodeArray, filteredLinkArray)
    try {
      console.log('[WF] Model applied to diagram', {
        nodes: filteredNodeArray?.length || 0,
        links: filteredLinkArray?.length || 0
      })
    } catch {}
    // Restore previous zoom immediately; position will be corrected after layout via restorer
    diagram.scale = oldScale
    try {
      restoreAfterLayout()
    } catch (_) {}
    prevModelHasDataRef.current = true
    lastModelSignatureRef.current = modelSignature

    // Update debug panel state (non-structural React state; safe to update)
    const hash = (() => {
      // simple DJB2 hash for compact signature id
      let h = 5381
      for (let i = 0; i < modelSignature.length; i++) h = (h * 33) ^ modelSignature.charCodeAt(i)
      return (h >>> 0).toString(16)
    })()

    const info = {
      time: new Date().toISOString(),
      nodes: filteredNodeArray?.length || 0,
      links: filteredLinkArray?.length || 0,
      rootId: rootId ?? null,
      signatureHash: hash,
      viewRootKey: viewRootKeyRef.current ?? null,
      selectedNodeKey: selectedNodeKeyRef.current ?? null,
      descPlaceholders: descPlaceholdersRef.current?.size || 0,
      ancPlaceholders: ancPlaceholdersRef.current?.size || 0,
      initialized: initializedRef.current === true
    }
    setRedrawCount(c => c + 1)
    setDebugInfo(info)
    setRedrawHistory(h => [info, ...h].slice(0, 10))

    const keyToFocus = selectedNodeKeyRef.current
    if (keyToFocus) {
      const selectedPart = diagram.findPartForKey(keyToFocus)
      if (selectedPart) {
        diagram.select(selectedPart)
      }
    }

    // Apply initial collapsed-children placeholders based on node data flag
    const isTruthy = v => {
      if (v === true || v === 1) return true
      if (typeof v === 'string') {
        const s = v.trim().toLowerCase()
        return s === 'true' || s === '1' || s === 'yes' || s === 'on'
      }
      return false
    }
    diagram.nodes.each(parentNode => {
      try {
        const data = parentNode.data || {}
        // If the parent node requests children collapsed, or is a CLIPBOARD node, collapse each immediate child

        const shouldCollapseChildren = isTruthy(data.childrencollapsed) || data?.nameSpace === 'S48.SYS.WF.CLIPBOARD'
        if (!shouldCollapseChildren) return

        parentNode.findTreeChildrenNodes().each(childNode => {
          try {
            const childKey = childNode?.data?.key ?? childNode?.data?.obId
            if (!childKey) return
            if (descPlaceholdersRef.current.has(childKey)) return
            if (typeof diagram.__createDescendantPlaceholder === 'function') {
              diagram.__createDescendantPlaceholder(parentNode, childNode)
            }
          } catch (_) {}
        })
      } catch (_) {}
    })
  }, [
    // Depend on arrays and root id; arrays are immutable thanks to useWorkflowEdit changes
    rootId,
    nodeArray,
    linkArray
  ])

  // Maintain highlight from Redux UI state: if highlightedNodeKey present, show highlight behind that node
  useEffect(() => {
    const diagram = diagramRef.current
    if (!diagram) return
    try {
      if (highlightedNodeKey) {
        if (typeof diagram.__ensureHighlightForKey === 'function') diagram.__ensureHighlightForKey(highlightedNodeKey)
      } else {
        if (typeof diagram.__removeHighlight === 'function') diagram.__removeHighlight()
      }
    } catch (_) {}
  }, [highlightedNodeKey, nodeArray])

  // Keep a ref of current path keys for use in layout sync (exclude the orange highlighted node)
  // useEffect(() => {
  //   // if (!pathFeatureEnabledRef.current) {
  //   //   pathHighlightKeysRef.current = []
  //   //   return
  //   // }
  //   const raw = Array.isArray(pathHighlightKeys) ? pathHighlightKeys : []
  //   pathHighlightKeysRef.current = highlightedNodeKey ? raw.filter(k => k !== highlightedNodeKey) : [...raw]
  // }, [ highlightedNodeKey,])

  // Compute a safe path between lastHighlighted and current highlighted when highlighted changes; do after highlight
  // useEffect(() => {
  //   if (!pathFeatureEnabledRef.current) {
  //     const diagram = diagramRef.current
  //     if (diagram && typeof diagram.__removePathHighlights === 'function') {
  //       try {
  //         diagram.__removePathHighlights()
  //       } catch (_) {}
  //     }
  //     return
  //   }
  //   try {
  //     const curr = highlightedNodeKey || null
  //     const last = lastHighlightedNodeKey ?? lastHighlightedKeyRef.current ?? null
  //     // Update ref mirror for resilience across store races
  //     lastHighlightedKeyRef.current = lastHighlightedNodeKey ?? lastHighlightedKeyRef.current

  //     // Clear when no current or both are root/invalid
  //     if (!curr || curr === rootId) {
  //       pushDbg('PATH', `clear: curr=${String(curr)} root=${String(rootId)}`)
  //       setPathHighlightKeys([])
  //       return
  //     }
  //     // If no last or last is root: initialize last and do not compute a path yet
  //     if (!last || last === rootId) {
  //       pushDbg('PATH', `init: last=${String(last)} -> set last=${String(curr)}; no path this step`)
  //       setPathHighlightKeys([])
  //       setLastHighlightedNodeKey(curr)
  //       lastHighlightedKeyRef.current = curr
  //       return
  //     }
  //     // If last equals current, keep any existing path and do nothing
  //     if (last === curr) {
  //       pushDbg('PATH', `noop: last===curr (${String(curr)}); keep existing path`)
  //       return
  //     }

  //     // Build undirected adjacency from linkArray
  //     const adj = new Map()

  //     const safeAdd = (a, b) => {
  //       if (!a || !b) return
  //       if (!adj.has(a)) adj.set(a, new Set())
  //       adj.get(a).add(b)
  //     }

  //     const linksToScan = Array.isArray(linkArray) ? linkArray : []
  //     let edgeCount = 0
  //     linksToScan.forEach(l => {
  //       const f = l?.from
  //       const t = l?.to
  //       if (!f || !t) return
  //       safeAdd(f, t)
  //       safeAdd(t, f)
  //       edgeCount++
  //     })
  //     // Build parent map (directed) for direction classification: parentMap[child] = parent
  //     const parentMap = new Map()
  //     linksToScan.forEach(l => {
  //       const f = l?.from
  //       const t = l?.to
  //       if (f && t) parentMap.set(String(t), String(f))
  //     })
  //     pushDbg('PATH', `build: nodes=${nodeArray?.length || 0} edges=${edgeCount}`)

  //     if (!adj.has(curr) || !adj.has(last)) {
  //       pushDbg('PATH', `end-missing: currInAdj=${adj.has(curr)} lastInAdj=${adj.has(last)} curr=${curr} last=${last}`)
  //       // If either end is unknown in current graph, clear and advance last to curr to avoid loops
  //       setPathHighlightKeys([])
  //       setLastHighlightedNodeKey(curr)
  //       lastHighlightedKeyRef.current = curr
  //       return
  //     }

  //     // BFS with guards
  //     const maxSteps = Math.max(1000, (nodeArray?.length || 0) + 10)
  //     const queue = [last]
  //     const visited = new Set([last])
  //     const parent = new Map()
  //     let found = false
  //     let steps = 0
  //     while (queue.length && steps++ < maxSteps) {
  //       const v = queue.shift()
  //       if (v === curr) {
  //         found = true
  //         break
  //       }
  //       const nbrs = adj.get(v) || new Set()
  //       for (const n of nbrs) {
  //         if (!visited.has(n)) {
  //           visited.add(n)
  //           parent.set(n, v)
  //           queue.push(n)
  //         }
  //       }
  //     }
  //     if (!found) {
  //       pushDbg('PATH', `not-found: from=${last} to=${curr}`)
  //       setPathHighlightKeys([])
  //       setLastHighlightedNodeKey(curr)
  //       lastHighlightedKeyRef.current = curr
  //       return
  //     }
  //     // Reconstruct path curr -> last
  //     const path = []
  //     let p = curr
  //     const pathGuard = Math.max(1000, nodeArray?.length || 0)
  //     let guard = 0
  //     while (p && guard++ < pathGuard) {
  //       path.push(p)
  //       if (p === last) break
  //       p = parent.get(p)
  //     }
  //     // Sanity check includes both ends
  //     if (path.length === 0 || path[0] !== curr || path[path.length - 1] !== last) {
  //       pushDbg('PATH', `invalid: path=${JSON.stringify(path)}`)
  //       setPathHighlightKeys([])
  //     } else {
  //       // Classify direction: if curr is ancestor of last => UP (blue). If last is ancestor of curr => DOWN (grey). Else SIDE (grey)
  //       const isAncestor = (a, b) => {
  //         try {
  //           if (!a || !b) return false
  //           let x = String(b)
  //           const stop = Math.max(1000, (nodeArray?.length || 0) + 10)
  //           let c = 0
  //           while (x && c++ < stop) {
  //             if (String(a) === x) return true
  //             x = parentMap.get(x)
  //           }
  //           return false
  //         } catch (_) {
  //           return false
  //         }
  //       }

  //       let dir = 'SIDE'
  //       if (isAncestor(curr, last)) dir = 'UP'
  //       else if (isAncestor(last, curr)) dir = 'DOWN'

  //       pathHighlightColorRef.current = dir === 'UP' ? 'blue' : 'grey'
  //       pushDbg('PATH', `found: ${path.join(' -> ')} | dir=${dir}`)
  //       setPathHighlightKeys(path)
  //     }
  //     // Finally record the last highlighted as the current
  //     setLastHighlightedNodeKey(curr)
  //     lastHighlightedKeyRef.current = curr
  //   } catch (_) {
  //     // On any error, do not highlight path and advance last pointer
  //     const curr = highlightedNodeKey || null
  //     if (curr) {
  //       pushDbg('PATH', 'error: failed to compute path; cleared and advanced last')
  //       setPathHighlightKeys([])
  //       setLastHighlightedNodeKey(curr)
  //       lastHighlightedKeyRef.current = curr
  //     }
  //   }
  //   // eslint-disable-next-line react-hooks/exhaustive-deps
  // }, [highlightedNodeKey, rootId, linkArray, nodeArray, lastHighlightedNodeKey])

  // Reflect store path keys into GoJS parts immediately as well (exclude the orange highlighted node)
  // useEffect(() => {
  //   const diagram = diagramRef.current
  //   if (!diagram) return
  //   try {
  //     if (!pathFeatureEnabledRef.current) {
  //       if (typeof diagram.__removePathHighlights === 'function') diagram.__removePathHighlights()
  //       return
  //     }
  //     const raw = Array.isArray(pathHighlightKeys) ? pathHighlightKeys : []
  //     const keys = highlightedNodeKey ? raw.filter(k => k !== highlightedNodeKey) : raw
  //     if (keys.length > 0) {
  //       if (typeof diagram.__ensurePathHighlightForKeys === 'function') diagram.__ensurePathHighlightForKeys(keys)
  //     } else if (typeof diagram.__removePathHighlights === 'function') {
  //       diagram.__removePathHighlights()
  //     }
  //   } catch (_) {}
  // }, [pathHighlightKeys, highlightedNodeKey, nodeArray, PATH_FEATURE_ENABLED])

  // One-time auto-center on first init or when the incoming non-root node changes
  useEffect(() => {
    const diagram = diagramRef.current
    if (!diagram) return
    const targetKey = highlightedNodeKey
    if (!targetKey) return
    // Only when the passed obId is non-root (we infer: highlighted node key differs from rootId)
    if (targetKey === rootId) return

    const sig = `${String(effectiveObId || '')}::${String(targetKey)}`
    if (centeredKeySigRef.current === sig) return

    // Defer a bit and retry until bounds are valid, to run after root pin restore
    let done = false
    let attempts = 0

    const tryCenter = () => {
      if (done) return
      try {
        const part = diagram.findPartForKey(targetKey)
        if (part && part.actualBounds && part.actualBounds.width > 0) {
          const prevFreeze = freezeViewportRef.current
          freezeViewportRef.current = false
          diagram.select(part)
          diagram.centerRect(part.actualBounds)
          freezeViewportRef.current = prevFreeze
          centeredKeySigRef.current = sig
          done = true
          return
        }
      } catch (_) {
        // ignore
      }
      if (attempts++ < 8) setTimeout(tryCenter, 30)
    }

    setTimeout(tryCenter, 0)

    return () => {
      done = true
    }
  }, [highlightedNodeKey, rootId, effectiveObId])

  // When selection changes, focus without recreating the model
  useEffect(() => {
    const diagram = diagramRef.current
    if (!diagram) return
    const keyToFocus = selectedNodeKey || selectedNode?.key
    if (!keyToFocus) return
    const part = diagram.findPartForKey(keyToFocus)
    if (part) {
      diagram.select(part)
    }
  }, [selectedNodeKey, selectedNode])

  // Keep debug panel aware of selection changes
  useEffect(() => {
    setDebugInfo(prev => ({
      ...prev,
      selectedNodeKey: selectedNodeKey ?? selectedNode?.key ?? null
    }))
  }, [selectedNodeKey, selectedNode])

  // Helper to determine if there are children for a given node.
  // hasChilden is provided by the hook

  // Function to update the text of a node
  const updateNodeText = (key, newText) => {
    if (diagramRef.current) {
      const model = diagramRef.current.model
      const nodeData = model.findNodeDataForKey(key)
      if (nodeData) {
        model.startTransaction('update node text')
        model.setDataProperty(nodeData, 'text', newText)
        model.commitTransaction('update node text')
        // Persist via objects slice so useWorkflowEdit recomputes from state
        const obId = nodeData?.obId || key
        if (obId) {
          dispatch(setObjectProperty({ obId, key: 'objName', value: newText }))
        }
      }
    }
  }

  // Memoize the JSX part of the component
  const memoizedJSX = useMemo(() => {
    return (
      <Box style={{ position: 'relative', ...Utils.defaultContainerStyle, ...containerStyle }}>
        {/* Debug overlay panel */}
        <Box
          sx={{
            position: 'absolute',
            top: 0,
            left: 8,
            zIndex: 20,
            maxWidth: 420
          }}
        >
          <Paper elevation={2} sx={{ p: 1, bgcolor: 'background.paper', opacity: 0.95 }}>
            <Stack direction='row' spacing={1} alignItems='center'>
              <Typography variant='caption' sx={{ fontWeight: 700 }}>
                WF Info
              </Typography>
              <Typography variant='caption'>redraws: {redrawCount}</Typography>
              <Typography variant='caption'>nodes: {debugInfo.nodes}</Typography>
              <Box sx={{ flexGrow: 1 }} />
              <button
                onClick={() => (windowManager?.devMode ? windowManager.setDevModeOff() : windowManager.setDevModeOn())}
                style={{ fontSize: 10, padding: '2px 6px', cursor: 'pointer' }}
                title='Toggle debug panel'
              >
                {debugOpen ? 'Hide' : 'Show'}
              </button>
              {debugOpen ? (
                <button
                  onClick={() => dispatch(clearWorkflowDebugEvents({ rootId }))}
                  style={{ fontSize: 10, padding: '2px 6px', cursor: 'pointer', marginLeft: 6 }}
                  title='Clear debug events'
                >
                  Clear
                </button>
              ) : null}
            </Stack>
            {debugOpen ? (
              <Box sx={{ mt: 1 }}>
                <Stack direction='row' spacing={1} flexWrap='wrap'>
                  <Typography variant='caption'>root: {String(debugInfo.rootId || '')}</Typography>
                  <Typography variant='caption'>sig: {debugInfo.signatureHash}</Typography>
                  <Typography variant='caption'>time: {debugInfo.time}</Typography>
                  <Typography variant='caption'>init: {String(debugInfo.initialized)}</Typography>
                  <Typography variant='caption'>viewRoot: {String(debugInfo.viewRootKey || '')}</Typography>
                  <Typography variant='caption'>selected: {String(debugInfo.selectedNodeKey || '')}</Typography>
                  <Typography variant='caption'>ancPH: {debugInfo.ancPlaceholders}</Typography>
                  <Typography variant='caption'>descPH: {debugInfo.descPlaceholders}</Typography>
                </Stack>
                {/* {redrawHistory.length > 0 ? (
                  <Box sx={{ mt: 1 }}>
                    <Typography variant='caption' sx={{ fontWeight: 700 }}>
                      Recent redraws
                    </Typography>
                    <Box sx={{ maxHeight: 120, overflowY: 'auto', pr: 1 }}>
                      {redrawHistory.map((it, idx) => (
                        <Typography key={idx} variant='caption' display='block'>
                          #{redrawCount - idx} {it.time} n:{it.nodes} l:{it.links} sig:{it.signatureHash}
                        </Typography>
                      ))}
                    </Box>
                  </Box>
                ) : null} */}
                {debugEvents.length > 0 ? (
                  <Box sx={{ mt: 1 }}>
                    <Typography variant='caption' sx={{ fontWeight: 700 }}>
                      Events ({debugEvents.length})
                    </Typography>
                    <Box sx={{ maxHeight: 160, overflowY: 'auto', pr: 1 }}>
                      {debugEvents.map((ev, idx) => (
                        <Typography key={idx} variant='caption' display='block'>
                          {ev.at?.slice(11, 19) ?? ''} [{ev.type}] {ev.msg}
                        </Typography>
                      ))}
                    </Box>
                  </Box>
                ) : null}
              </Box>
            ) : null}
          </Paper>
        </Box>
        <div
          ref={diagramDivRef}
          style={{
            flex: 1,
            position: 'relative'
          }}
        ></div>
        {drawerOpen ? (
          <WorkflowSidePanel
            drawerOpen={drawerOpen}
            setDrawerOpen={setDrawerOpen}
            selectedNode={selectedNode}
            handleRedraw={handleRedraw}
            focusNode={focusNode}
          />
        ) : null}
      </Box>
    )
  }, [
    drawerOpen,
    containerStyle,
    selectedNode,
    focusNode,
    setDrawerOpen,
    debugOpen,
    redrawCount,
    debugInfo,
    debugEvents,
    dispatch,
    rootId,
    windowManager
  ])

  return memoizedJSX
}

export default React.memo(WorkflowGoDiagram, (prevProps, nextProps) => {
  // Re-render only when inputs that affect rendering change
  const prevId = prevProps?.obId ?? prevProps?.id
  const nextId = nextProps?.obId ?? nextProps?.id
  return prevId === nextId && prevProps.containerStyle === nextProps.containerStyle
})
