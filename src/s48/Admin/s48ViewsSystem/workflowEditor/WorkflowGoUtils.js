export const defaultContainerStyle = {
  width: '100%',
  height: '700px',
  boxSizing: 'border-box',
  display: 'flex',
  flexDirection: 'column'
}

export const canDisplayPlus = (data, hasOutgoing) => {
  // For now, just return true. Later you can examine number of factors in node data.
  //console.log(`canDisplayPlus()`, data)
  if (data.nameSpace === 'S48.SYS.WF.GOTO' || data.nameSpace === 'S48.SYS.WF.GOTOWORKFLOW') {
    return false
  }
  // if (hasOutgoing) {
  //   if (data.nameSpace !== 'S48.SYS.WF.NODE') {
  //     return false
  //   }
  // }
  return true
}

const countDescendants = node => {
  if (!node) return 0

  let count = 0
  node.findTreeChildrenParts().each(child => {
    count += 1 + countDescendants(child) // Add 1 for the child and recursively count its descendants
  })

  return count
}

export const canDisplayDropPort = (data, hasOutgoing) => {
  // For now, just return true. Later you can examine number of factors in node data.
  //console.log(`canDisplayPlus()`, data)
  //console.log('canDisplayDropPort data', data)
  // if (data.nameSpace === 'S48.SYS.WF.GOTO' || data.nameSpace === 'S48.SYS.WF.GOTOWORKFLOW') {
  //   return false
  // }
  // if (hasOutgoing) {
  //   if (data.nameSpace !== 'S48.SYS.WF.NODE') {
  //     return false
  //   }
  // }
  return true
}

export const canDisplayDragPort = (data, hasOutgoing) => {
  //console.log('canDisplayDragPort data', data)
  // For now, just return true. Later you can examine number of factors in node data.
  //console.log(`canDisplayPlus()`, data)
  // if (data.nameSpace === 'S48.SYS.WF.GOTO' || data.nameSpace === 'S48.SYS.WF.GOTOWORKFLOW') {
  //   return false
  // }
  // if (hasOutgoing) {
  //   if (data.nameSpace !== 'S48.SYS.WF.NODE') {
  //     return false
  //   }
  // }
  return true
}

// Define helper to return color based on nameSpace.
export const getColor = nameSpace => {
  //console.log('nameSpace', nameSpace)
  switch (nameSpace) {
    case 'S48.SYS.WF.ROOT':
      return 'blue'
    case 'S48.SYS.WF.ACTION':
      return '#DFFFD9'
    case 'S48.SYS.WF.PROCESS.CREATE':
    case 'S48.SYS.WF.ROUTER':
    case 'S48.SYS.WF.PROCESS.LAMBDA':
    case 'S48.SYS.WF.RAISETICKET':
    case 'S48.SYS.WF.PASS':
    case 'S48.SYS.WF.NOTIFY':
      return 'white'
    case 'S48.SYS.WF.PROCESS.TRANSFORM':
      return 'transparent'
    case 'S48.SYS.WF.TRIGGERWORKFLOW':
      return '#FFD9A0'
    case 'S48.SYS.WF.NODE':
      return 'gray'
    case 'S48.SYS.WF.GOTO':
      return 'lightYellow'
    case 'S48.SYS.WF.GOTOWORKFLOW':
      return 'orange'
    case 'S48.SYS.WF.TIMER':
      return 'lightgreen'
    case 'S48.SYS.WF.CLIPBOARD':
      return 'red'
    default:
      return 'lightblue'
  }
}

export const getBorderColor = nameSpace => {
  switch (nameSpace) {
    case 'S48.SYS.WF.NODE':
      return 'black'
    case 'S48.SYS.WF.PROCESS.LAMBDA':
    case 'S48.SYS.WF.TRIGGERWORKFLOW':
      return 'orange'
    case 'S48.SYS.WF.ACTION':
      return 'green'
    case 'S48.SYS.WF.PROCESS.TRANSFORM':
    case 'S48.SYS.WF.TIMER':
    case 'S48.SYS.WF.RAISETICKET':
      return 'red'
    case 'S48.SYS.WF.PROCESS.CREATE':
      return 'blue'
    case 'S48.SYS.WF.ROUTER':
    case 'S48.SYS.WF.NOTIFY':
      return 'magenta'
    case 'S48.SYS.WF.GOTO':
    case 'S48.SYS.WF.GOTOWORKFLOW':
      return 'gray'

    default:
      return 'transparent'
  }
}

export const getTextColor = nameSpace => {
  //console.log('nameSpace', nameSpace)
  switch (nameSpace) {
    case 'S48.SYS.WF.ROOT':
    case 'S48.SYS.WF.NODE':
    case 'S48.SYS.WF.CLIPBOARD':
    case 'S48.SYS.WF.GOTOWORKFLOW':
      return 'white'

    default:
      return 'gray'
  }
}

// Define helper to return shape (figure) based on nameSpace.
export const getShape = nameSpace => {
  switch (nameSpace) {
    case 'S48.SYS.WF.NODE':
      return 'Rectangle'
    case 'S48.SYS.WF.ACTION':
    case 'S48.SYS.WF.PROCESS.LAMBDA':
      return 'RoundedRectangle'
    case 'S48.SYS.WF.PROCESS.CREATE':
      return 'RoundedRectangle'
    case 'S48.SYS.WF.ROUTER':
      return 'Diamond'
    case 'S48.SYS.WF.TRIGGERWORKFLOW':
      return 'Hexagon'
    case 'S48.SYS.WF.GOTO':
    case 'S48.SYS.WF.GOTOWORKFLOW':
      return 'Ellipse'
    case 'S48.SYS.WF.RAISETICKET':
    case 'S48.SYS.WF.NOTIFY':
      return 'RoundedRectangle'

    case 'S48.SYS.WF.TIMER':
      return 'Circle'
    case 'S48.SYS.WF.PROCESS.TRANSFORM':
    case 'S48.SYS.WF.CLIPBOARD':
      return 'RoundedRectangle'
    default:
      return 'Ellipse'
  }
}

import * as icons from './workflowSVGIcons'

export const getIcon = nameSpace => {
  switch (nameSpace) {
    case 'S48.SYS.WF.ACTION':
      return icons.actionIcon
    case 'S48.SYS.WF.NODE':
      return icons.nodeIcon
    case 'S48.SYS.WF.TIMER':
      return icons.timerIcon
    case 'S48.SYS.WF.NOTIFY':
      return icons.notificationIcon
    case 'S48.SYS.WF.PROCESS.TRANSFORM':
      return icons.transformIcon
    case 'S48.SYS.WF.GOTO':
      return icons.gotoIcon
    case 'S48.SYS.WF.GOTOWORKFLOW':
    case 'S48.SYS.WF.TRIGGERWORKFLOW':
      return icons.gotoWorkflowIcon
    case 'S48.SYS.WF.RAISETICKET':
      return icons.raiseTicketIcon
    case 'S48.SYS.WF.CLIPBOARD':
      return icons.clipboardIcon
    case 'S48.SYS.WF.PROCESS.LAMBDA':
      return icons.lambdaIcon
    case 'S48.SYS.WF.PROCESS.CREATE':
      return icons.createIcon
    case 'S48.SYS.WF.ROUTER':
      return icons.routerIcon
    case 'S48.SYS.WF.PASS':
      return icons.passIcon
    default:
      return icons.defaultIcon
  }
}

export const getHeight = nameSpace => {
  switch (nameSpace) {
    case 'S48.SYS.WF.ACTION':
      return 70
    case 'S48.SYS.WF.ROOT':
      return 110
    case 'S48.SYS.WF.ROUTER':
      return 100
    case 'S48.SYS.WF.PROCESS.TRANSFORM':
      return 80
    default:
      return 80
  }
}

export const getWidth = nameSpace => {
  switch (nameSpace) {
    case 'S48.SYS.WF.ROUTER':
    case 'S48.SYS.WF.GOTO':
    case 'S48.SYS.WF.GOTOWORKFLOW':
      return 20
    case 'S48.SYS.WF.PROCESS.TRANSFORM':
      return 50
    default:
      return 50
  }
}

export const getTypeText = nameSpace => {
  switch (nameSpace) {
    case 'S48.SYS.WF.ROOT':
      return 'Start / Root'
    case 'S48.SYS.WF.NODE':
      return 'User Node'
    case 'S48.SYS.WF.ACTION':
      return 'User Action'
    case 'S48.SYS.WF.PROCESS.CREATE':
      return 'Create Object'
    case 'S48.SYS.WF.ROUTER':
      return 'Decision'
    case 'S48.SYS.WF.TIMER':
      return 'Timer'
    case 'S48.SYS.WF.GOTO':
      return 'Go to'
    case 'S48.SYS.WF.PROCESS.LAMBDA':
      return 'Lambda'
    case 'S48.SYS.WF.GOTOWORKFLOW':
      return 'Go to other workflow'
    default:
      return 'NA'
  }
}

// Returns true for the special invisible synthetic parent "ROOT" user node.
// This node only exists to provide a parent above the real workflow root and should not render.
// Heuristics: it is a normal WF.NODE, has label 'ROOT' (case-insensitive), and has no parentId.
export const isSyntheticParentRootNode = data => {
  if (!data) return false
  const isUserNode = data.nameSpace === 'S48.SYS.WF.NODE'
  const label = typeof data.objName === 'string' ? data.objName.trim().toUpperCase() : ''
  const isRootLabel = label === 'ROOT'
  const noParent = !data.parentId
  return !!(isUserNode && isRootLabel && noParent)
}
