import React, { Component } from 'react'
import { Box, Typography } from '@mui/material'
import { connect } from 'react-redux'
import FieldKeyPrompt from '../../../windows/devComponents/FieldKeyPrompt'
import PropertyEditorModal from '../../../windows/devComponents/PropertyEditorModal'
import MetaUpdateWaiter, { openMetaUpdateWaiter } from '../../../windows/devComponents/MetaUpdateWaiter'
import { modifyMetaData } from 'src/s48/Store/slices/metaData'

// Drop zone that appears inside empty container controls (Card, Accordion, TabPanel)
// Accepts input/control drags (internal text/plain or DevInspector DRAGGABLE_CONTROL that is not a layout type)
// Logs result: { addAsChild, draggableId, parentKey }
class ControlsEmptyDropZone extends Component {
  constructor(props) {
    super(props)
    this.state = {
      isGlobalDragActive: false,
      isHovered: false,
      isLayoutDragActive: false
    }
  }

  componentDidMount() {
    document.addEventListener('dragenter', this.handleGlobalDragEnter)
    document.addEventListener('dragleave', this.handleGlobalDragLeave)
    document.addEventListener('dragend', this.handleGlobalDragEnd)
    document.addEventListener('drop', this.handleGlobalDragEnd)
  }

  componentWillUnmount() {
    document.removeEventListener('dragenter', this.handleGlobalDragEnter)
    document.removeEventListener('dragleave', this.handleGlobalDragLeave)
    document.removeEventListener('dragend', this.handleGlobalDragEnd)
    document.removeEventListener('drop', this.handleGlobalDragEnd)
  }

  isControlDrag = e => {
    try {
      const types = e?.dataTransfer?.types
      if (!types) return false
      // Prefer explicit JSON payload when present
      if (types.includes?.('application/json') || types.contains?.('application/json')) {
        const data = e.dataTransfer.getData('application/json')
        if (data) {
          const parsed = JSON.parse(data)
          if (parsed?.type === 'DRAGGABLE_CONTROL') {
            // Treat as a control only if NOT a layout control type
            const layoutTypes = ['CARD', 'BOX', 'ACCORDION', 'TAB', 'TABS', 'ROW', 'COLUMNS', 'PATH']
            return !layoutTypes.includes(parsed.controlType)
          }
        }
      }
      // Fallback: internal control drag uses text/plain with prop key
      if (types.includes?.('text/plain') || types.contains?.('text/plain')) return true
    } catch {}
    return false
  }

  // Detects whether the current drag is a layout control (from DevInspector or internal layout handle)
  isLayoutDrag = e => {
    try {
      // Prefer DevInspector flag if present
      if (window?.devInspectorDrag?.active && window?.devInspectorDrag?.isLayout) return true
      const types = e?.dataTransfer?.types
      if (!types) return Boolean(window?.layoutControlDragActive)
      if (types.includes?.('application/json') || types.contains?.('application/json')) {
        const data = e.dataTransfer.getData('application/json')
        if (data) {
          const parsed = JSON.parse(data)
          if (parsed?.type === 'DRAGGABLE_CONTROL') {
            const layoutTypes = ['CARD', 'BOX', 'ACCORDION', 'TAB', 'TABS', 'ROW', 'COLUMNS', 'PATH']
            return layoutTypes.includes(parsed.controlType)
          }
          if (parsed?.type === 'LAYOUT_CONTROL') return true
        }
      }
      // Fallback to global flag from layout handle drag
      return Boolean(window?.layoutControlDragActive)
    } catch {
      return Boolean(window?.layoutControlDragActive)
    }
  }

  handleGlobalDragEnter = e => {
    const { devMode } = this.props
    if (!devMode) return
    const isLayout = this.isLayoutDrag(e)
    const isControl = this.isControlDrag(e)
    if (isLayout || isControl) this.setState({ isGlobalDragActive: true, isLayoutDragActive: isLayout })
  }

  handleGlobalDragLeave = e => {
    if (!e.relatedTarget) {
      this.setState({ isGlobalDragActive: false, isHovered: false })
    }
  }

  handleGlobalDragEnd = () => {
    this.setState({ isGlobalDragActive: false, isHovered: false, isLayoutDragActive: false })
  }

  onDragOver = e => {
    e.preventDefault()
    const layoutNow = this.isLayoutDrag(e)
    if (!this.state.isHovered || this.state.isLayoutDragActive !== layoutNow) {
      this.setState({ isHovered: true, isLayoutDragActive: layoutNow })
    }
  }

  onDragLeave = () => {
    if (this.state.isHovered) this.setState({ isHovered: false })
  }

  onDrop = e => {
    e.preventDefault()
    const { parentKey } = this.props
    let draggableId = null
    let controlType = null
    let isNew = false
    let payload = null
    try {
      const data = e.dataTransfer.getData('application/json')
      if (data) {
        payload = JSON.parse(data)
        if (payload?.type === 'DRAGGABLE_CONTROL') {
          isNew = true
          controlType = payload?.controlType
          draggableId = payload?.id || payload?.key || payload?.controlType || 'unknown'
        }
      }
    } catch {}
    if (!draggableId) {
      const t = e.dataTransfer.getData('text/plain')
      if (t) draggableId = t
    }
    try {
      console.log('[DND Drop]', {
        dropAction: isNew ? 'new' : 'move',
        itemKey: draggableId,
        targetKey: parentKey,
        position: 'child',
        controlType: controlType || undefined
      })
    } catch {}
    // If new control, prompt for key and insert as child of parentKey
    if (isNew && controlType) {
      const existingKeys = this.props?.metaDataKeys || []
      const initialKey = `${(controlType || 'field').toLowerCase()}_${Date.now().toString().slice(-5)}`
      if (this.props?.openModal) {
        this.props.openModal({
          component: (
            <FieldKeyPrompt
              initialKey={initialKey}
              initialLabel={payload?.label}
              existingKeys={existingKeys}
              controlType={controlType}
              initialColsize={payload?.defaultColsize ?? undefined}
              title={`New ${controlType} key`}
              onConfirm={(newKey, newLabel, newColsize) => {
                this.props?.closeModal?.()
                const ns = this.props.formObject?.nameSpace
                const initialVid = this.props?.metaDataVid
                this.props.dispatch?.(
                  modifyMetaData({
                    nameSpace: ns,
                    controlModification: {
                      type: 'INSERT_CONTROL',
                      target: parentKey,
                      position: 'child',
                      controlType,
                      key: newKey,
                      label: newLabel,
                      colsize: newColsize ?? 2
                    }
                  })
                )
                // Wait overlay
                openMetaUpdateWaiter({
                  openModal: this.props?.openModal,
                  closeModal: this.props?.closeModal,
                  nameSpace: ns,
                  initialVid,
                  message: `Adding ${newLabel || controlType}…`,
                  highlightKey: newKey,
                  width: 32,
                  height: 18
                })
                if (payload?.openEditor === true) {
                  this.props?.openModal?.({
                    component: (
                      <PropertyEditorModal
                        formObject={this.props.formObject}
                        nameSpace={this.props.formObject?.nameSpace}
                        closeModal={this.props?.closeModal}
                        prop={{ key: newKey, type: controlType }}
                        isNewProp={true}
                      />
                    ),
                    width: 95,
                    height: 90
                  })
                }
              }}
              onCancel={() => this.props?.closeModal?.()}
            />
          ),
          width: 80,
          height: 80
        })
      } else {
        // Fallback: insert immediately using generated key
        const ns = this.props.formObject?.nameSpace
        const initialVid = this.props?.metaDataVid
        this.props.dispatch?.(
          modifyMetaData({
            nameSpace: ns,
            controlModification: {
              type: 'INSERT_CONTROL',
              target: parentKey,
              position: 'child',
              controlType,
              key: initialKey,
              // default to 2 for immediate insert fallback
              colsize: 2
            }
          })
        )
        openMetaUpdateWaiter({
          openModal: this.props?.openModal,
          closeModal: this.props?.closeModal,
          nameSpace: ns,
          initialVid,
          message: `Adding ${controlType}…`,
          highlightKey: initialKey,
          width: 32,
          height: 18
        })
      }
    } else if (draggableId) {
      // Move existing control into this container as a child
      const ns = this.props.formObject?.nameSpace
      const initialVid = this.props?.metaDataVid
      this.props.dispatch?.(
        modifyMetaData({
          nameSpace: ns,
          controlModification: {
            type: 'MOVE_CONTROL_INTO',
            target: parentKey,
            subject: draggableId
          }
        })
      )
      openMetaUpdateWaiter({
        openModal: this.props?.openModal,
        closeModal: this.props?.closeModal,
        nameSpace: ns,
        initialVid,
        message: 'Moving into container…',
        highlightKey: draggableId,
        width: 28,
        height: 16
      })
    }
    this.setState({ isHovered: false })
  }

  // Helper: is key a descendant of ancestor using a parent map
  isDescendantOf = (key, ancestor, parentMap) => {
    if (!key || !ancestor || !parentMap) return false
    let cur = key
    const guard = 1000
    let steps = 0
    while (cur && steps++ < guard) {
      if (cur === ancestor) return true
      cur = parentMap[cur]
    }
    return false
  }

  render() {
    const {
      devMode,
      minHeight = 120,
      align = 'center',
      topOffset = 12,
      bandMin = 32,
      parentKey,
      parentMap
    } = this.props
    const { isHovered, isLayoutDragActive } = this.state

    if (!devMode) return null

    // Disable when this container is the dragged layout OR any descendant of it
    const draggedKey = typeof window !== 'undefined' ? window.currentLayoutDraggedKey : undefined

    const isDisabled = Boolean(
      draggedKey && (draggedKey === parentKey || this.isDescendantOf(parentKey, draggedKey, parentMap))
    )

    const bandHeight = Math.max(bandMin, Math.round(minHeight / 3))

    return (
      <Box sx={{ position: 'relative', width: '100%', minHeight: `${minHeight}px` }}>
        <Box
          sx={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: align === 'top' ? `${topOffset}px` : '50%',
            transform: align === 'top' ? 'none' : 'translateY(-50%)',
            height: `${bandHeight}px`,
            border: isDisabled
              ? '2px dashed rgba(120, 120, 120, 0.35)'
              : `2px dashed ${
                  isLayoutDragActive
                    ? isHovered
                      ? 'rgba(103, 58, 183, 0.65)'
                      : 'rgba(103, 58, 183, 0.45)'
                    : isHovered
                    ? 'rgba(0, 200, 100, 0.6)'
                    : 'rgba(25, 118, 210, 0.35)'
                }`,
            backgroundColor: isDisabled
              ? 'rgba(120, 120, 120, 0.12)'
              : isLayoutDragActive
              ? isHovered
                ? 'rgba(103, 58, 183, 0.30)'
                : 'rgba(103, 58, 183, 0.18)'
              : isHovered
              ? 'rgba(0, 200, 100, 0.3)'
              : 'rgba(25, 118, 210, 0.18)',
            borderRadius: '6px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: isDisabled
              ? 'rgba(120, 120, 120, 0.7)'
              : isLayoutDragActive
              ? 'rgba(103, 58, 183, 0.9)'
              : isHovered
              ? 'rgba(0, 200, 100, 0.9)'
              : 'rgba(25, 118, 210, 0.9)',
            transition: 'all 0.15s ease',
            pointerEvents: isDisabled ? 'none' : 'auto',
            opacity: isDisabled ? 0.6 : 1
          }}
          onDragOver={isDisabled ? undefined : this.onDragOver}
          onDragLeave={isDisabled ? undefined : this.onDragLeave}
          onDrop={isDisabled ? undefined : this.onDrop}
        >
          <Typography variant='caption'>{isDisabled ? 'Dragging this layout…' : 'Drop controls here'}</Typography>
        </Box>
      </Box>
    )
  }
}

const mapStateToProps = (state, ownProps) => {
  const ns = ownProps.formObject?.nameSpace?.split('>>')[0]
  const md = state.metadata?.metaData?.[ns]
  let propsVal = md?.properties
  try {
    if (typeof propsVal === 'string') propsVal = JSON.parse(propsVal)
  } catch {}
  const keys = []
  const parentMap = {}

  const walk = (node, parentKey = null) => {
    if (!node) return
    if (Array.isArray(node)) {
      node.forEach(child => walk(child, parentKey))
      return
    }
    if (node.key) {
      keys.push(node.key)
      if (parentKey) parentMap[node.key] = parentKey
    }
    if (Array.isArray(node.controls)) node.controls.forEach(child => walk(child, node.key))
  }
  if (Array.isArray(propsVal)) walk(propsVal)
  else if (propsVal && Array.isArray(propsVal.controls)) walk(propsVal.controls)
  return { metaDataKeys: keys, metaDataVid: md?.vid, parentMap }
}

export default connect(mapStateToProps)(ControlsEmptyDropZone)
