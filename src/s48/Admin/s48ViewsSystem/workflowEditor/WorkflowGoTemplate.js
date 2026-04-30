import * as go from 'gojs'
import * as Utils from './WorkflowGoUtils'

const createNodeTemplate = (setSelectedNode, setDrawerOpen, hasChilden, windowManager) => {
  const $ = go.GraphObject.make

  return $(
    go.Node,
    'Auto',
    {
      // Hide the synthetic parent ROOT square (objName==='ROOT' on a WF.NODE with no parentId)
      visible: false
    },
    new go.Binding('visible', '', data => !Utils.isSyntheticParentRootNode(data)),
    {
      movable: false,
      isClipping: false,
      // Subtle drop shadow for nodes (Part-level)
      isShadowed: true,
      shadowColor: 'rgba(20, 20, 20, 0.42)',
      shadowOffset: new go.Point(8, 8),
      shadowBlur: 15
    },
    {
      doubleClick(e, obj) {
        const node = obj.part
        if (node) {
          windowManager.openWindow(node.data.key)
        }
      },
      click: (e, obj) => {
        if (Utils.isSyntheticParentRootNode(obj.part?.data)) {
          e.handled = true
          return
        }
        e.handled = true
        setSelectedNode(obj.part.data)
        setDrawerOpen(true)
      }
    },
    $(
      go.Shape,
      {
        strokeWidth: 2,
        strokeJoin: 'bevel',
        alignment: go.Spot.Center
        // Shadow styling is configured at the Node (Part) level
      },
      new go.Binding('height', 'nameSpace', Utils.getHeight),
      // Fill: grey out ACTION nodes when hide is truthy (supports top-level or props[]); otherwise use normal color
      new go.Binding('fill', '', (data, part) => {
        const isTruthy = v => {
          if (v === true || v === 1) return true
          if (typeof v === 'string') {
            const s = v.trim().toLowerCase()
            return s === 'true' || s === '1' || s === 'yes' || s === 'on'
          }
          return false
        }

        const hideVal =
          data?.hide !== undefined
            ? data.hide
            : Array.isArray(data?.props)
            ? data.props.find(p => p?.key === 'hide')?.value
            : undefined
        if (data?.nameSpace === 'S48.SYS.WF.ACTION' && isTruthy(hideVal)) {
          return '#9e9e9e' // grey background when ACTION node is hidden
        }
        return Utils.getColor(data?.nameSpace)
      }),
      new go.Binding('figure', 'nameSpace', Utils.getShape),
      new go.Binding('stroke', 'nameSpace', Utils.getBorderColor)
    ),
    // Main content (centered text)
    $(
      go.Panel,
      'Vertical',
      { alignment: go.Spot.Center, margin: 20 },
      $(
        go.TextBlock,
        {
          font: 'bold 10pt sans-serif',
          alignment: go.Spot.Center,
          wrap: go.Wrap.None,
          maxLines: 3,
          editable: true
        },
        new go.Binding('text', 'objName'),
        new go.Binding('stroke', 'nameSpace', Utils.getTextColor)
      ),
      $(
        go.TextBlock,
        {
          font: '7pt sans-serif',
          wrap: go.Wrap.None
        },
        new go.Binding('stroke', 'nameSpace', Utils.getTextColor),
        new go.Binding('text', 'nameSpace', Utils.getTypeText)
      )
    ),
    // Top-left small icon
    $(
      go.Panel,
      'Spot',
      { alignment: new go.Spot(0, 0, -4, -4), scale: 2 },
      $(
        go.Picture,
        {
          visible: true,
          imageStretch: go.GeometryStretch.Uniform,
          width: 13,
          height: 13,
          alignment: go.Spot.Center
        },
        new go.Binding('source', 'nameSpace', Utils.getIcon)
      )
    ),
    // Bottom-left ancestor toggle button placed like ports
    $(
      go.Panel,
      'Auto',
      {
        alignment: new go.Spot(0, 1, 6, -6),
        alignmentFocus: go.Spot.BottomLeft,
        isActionable: true,
        cursor: 'pointer',
        click: (e, obj) => {
          const node = obj.part
          const diagram = node?.diagram
          const key = node?.data?.key ?? node?.data?.obId
          if (!diagram || !key) return
          if (typeof diagram.__toggleAncestorPlaceholderForKey === 'function') {
            diagram.__toggleAncestorPlaceholderForKey(key)
          }
          e.handled = true
        }
      },
      new go.Binding('visible', 'parentId', p => !!p),
      $(go.Shape, 'Circle', { fill: 'white', stroke: 'gray', width: 14, height: 14 }),
      $(go.Shape, 'Circle', { fill: 'black', stroke: null, width: 6, height: 6 })
    ),
    // Ports back at root so their alignment is untouched
    $(
      go.Shape,
      {
        portId: 'topPort',
        fromLinkable: false,
        toLinkable: true,
        desiredSize: new go.Size(10, 10),
        alignment: new go.Spot(0.5, 0),
        fill: 'lightblue',
        stroke: 'transparent'
      },
      new go.Binding('visible', '', function (data, textBlock) {
        const linksOut = hasChilden(data.key)
        const visible = Utils.canDisplayDropPort(data, linksOut)
        return visible
      })
    ),
    $(
      go.Shape,
      {
        portId: 'bottomPort',
        fromLinkable: true,
        toLinkable: false,
        desiredSize: new go.Size(10, 10),
        alignment: new go.Spot(0.5, 1),
        fill: 'lightblue',
        stroke: 'transparent'
      },
      new go.Binding('visible', '', function (data, textBlock) {
        const linksOut = hasChilden(data.key)
        const visible = Utils.canDisplayDragPort(data, linksOut)
        return visible
      })
    )
  )
}

export default createNodeTemplate
