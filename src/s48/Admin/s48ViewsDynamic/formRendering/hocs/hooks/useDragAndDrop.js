import { useState, useEffect } from 'react'
import { useDispatch } from 'react-redux'
import { modifyMetaData } from 'src/s48/Store/slices/metaData'

export const useDragAndDrop = (prop, formObject, devMode) => {
  const dispatch = useDispatch()

  const [dragState, setDragState] = useState({
    isDraggedOverLeft: false,
    isDraggedOverRight: false,
    isGlobalDragActive: false,
    isThisControlBeingDragged: false
  })

  // Global drag event handlers
  const handleGlobalDragEnter = e => {
    setDragState(prev => ({ ...prev, isGlobalDragActive: true }))
  }

  const handleGlobalDragLeave = e => {
    // Only hide drop zones if we're leaving the document completely
    if (!e.relatedTarget) {
      setDragState(prev => ({ ...prev, isGlobalDragActive: false }))
    }
  }

  const handleGlobalDragEnd = e => {
    setDragState({
      isGlobalDragActive: false,
      isDraggedOverLeft: false,
      isDraggedOverRight: false,
      isThisControlBeingDragged: false
    })
  }

  // Component-specific drag handlers
  const handleDragStart = e => {
    // Save this control's prop.key in the dataTransfer
    e.dataTransfer.setData('text/plain', prop.key)
    setDragState(prev => ({ ...prev, isThisControlBeingDragged: true }))
    console.log('drag start:', prop.key)
  }

  const handleDragOverLeft = e => {
    e.preventDefault()
    setDragState(prev => ({ ...prev, isDraggedOverLeft: true }))
  }

  const handleDragLeaveLeft = e => {
    setDragState(prev => ({ ...prev, isDraggedOverLeft: false }))
  }

  const handleDragOverRight = e => {
    e.preventDefault()
    setDragState(prev => ({ ...prev, isDraggedOverRight: true }))
  }

  const handleDragLeaveRight = e => {
    setDragState(prev => ({ ...prev, isDraggedOverRight: false }))
  }

  const handleDropLeft = e => {
    e.preventDefault()
    setDragState(prev => ({ ...prev, isDraggedOverLeft: false }))

    // Check if it's a draggable control from DevInspector
    try {
      const data = JSON.parse(e.dataTransfer.getData('application/json'))
      if (data.type === 'DRAGGABLE_CONTROL') {
        handleInsertControl(prop.key, 'left', data.controlType, data.label)
        return
      }
    } catch (error) {
      // Not JSON data, continue with existing logic
    }

    // Existing logic for internal drag/drop
    const droppedKey = e.dataTransfer.getData('text/plain')
    if (droppedKey) {
      handleMoveControl(prop.key, droppedKey, 'left')
    }
  }

  const handleDropRight = e => {
    e.preventDefault()
    setDragState(prev => ({ ...prev, isDraggedOverRight: false }))

    // Check if it's a draggable control from DevInspector
    try {
      const data = JSON.parse(e.dataTransfer.getData('application/json'))
      if (data.type === 'DRAGGABLE_CONTROL') {
        handleInsertControl(prop.key, 'right', data.controlType, data.label)
        return
      }
    } catch (error) {
      // Not JSON data, continue with existing logic
    }

    // Existing logic for internal drag/drop
    const droppedKey = e.dataTransfer.getData('text/plain')
    if (droppedKey) {
      console.log('🔄 HOC control moved to RIGHT of:', prop.key, 'Moving control:', droppedKey)
      handleMoveControl(prop.key, droppedKey, 'right')
    }
  }

  const handleInsertControl = (targetControlKey, position, controlType, label) => {
    console.log(
      `🎯 DevInspector control at ${position} of target key:${targetControlKey} control type: ${controlType} - ${label}`
    )
  }

  const handleMoveControl = (targetControlKey, dragControlKey, position) => {
    console.log(
      `🔄 HOC control moved at ${position} of target key:${targetControlKey}. draggedControl Key: ${dragControlKey}`
    )
    dispatch(
      modifyMetaData({
        nameSpace: formObject.nameSpace,
        controlModification: {
          type: 'MOVE_CONTROL',
          target: targetControlKey,
          subject: dragControlKey,
          position,
          prop: {}
        }
      })
    )
  }

  // Add/remove global event listeners
  useEffect(() => {
    document.addEventListener('dragenter', handleGlobalDragEnter)
    document.addEventListener('dragleave', handleGlobalDragLeave)
    document.addEventListener('dragend', handleGlobalDragEnd)
    document.addEventListener('drop', handleGlobalDragEnd)

    return () => {
      document.removeEventListener('dragenter', handleGlobalDragEnter)
      document.removeEventListener('dragleave', handleGlobalDragLeave)
      document.removeEventListener('dragend', handleGlobalDragEnd)
      document.removeEventListener('drop', handleGlobalDragEnd)
    }
  }, [])

  return {
    dragState,
    handlers: {
      handleDragStart,
      handleDragOverLeft,
      handleDragLeaveLeft,
      handleDragOverRight,
      handleDragLeaveRight,
      handleDropLeft,
      handleDropRight
    }
  }
}
