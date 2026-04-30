import React, { Component } from 'react'
import { Box, Typography } from '@mui/material'
import { connect } from 'react-redux'
import FieldKeyPrompt from '../../../windows/devComponents/FieldKeyPrompt'
import PropertyEditorModal from '../../../windows/devComponents/PropertyEditorModal'
import { modifyMetaData } from 'src/s48/Store/slices/metaData'
import { openMetaUpdateWaiter } from '../../../windows/devComponents/MetaUpdateWaiter'

// A root-level drop zone shown when metadata properties are empty
// Accepts both input and layout controls and inserts them at the root
class RootEmptyDropZone extends Component {
  state = {
    isGlobalDragActive: false,
    isHovered: false,
    isLayoutDragActive: false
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

  isLayoutDrag = e => {
    try {
      const types = e?.dataTransfer?.types
      if (!types) return false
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
    } catch {}
    return false
  }

  isControlDrag = e => {
    try {
      const types = e?.dataTransfer?.types
      if (!types) return false
      if (types.includes?.('application/json') || types.contains?.('application/json')) {
        const data = e.dataTransfer.getData('application/json')
        if (data) {
          const parsed = JSON.parse(data)
          if (parsed?.type === 'DRAGGABLE_CONTROL') {
            const layoutTypes = ['CARD', 'BOX', 'ACCORDION', 'TAB', 'TABS', 'ROW', 'COLUMNS', 'PATH']
            return !layoutTypes.includes(parsed.controlType)
          }
        }
      }
      if (types.includes?.('text/plain') || types.contains?.('text/plain')) return true
    } catch {}
    return false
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
      this.setState({ isGlobalDragActive: false, isHovered: false, isLayoutDragActive: false })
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
    const { formObject } = this.props
    let payload = null
    try {
      const data = e.dataTransfer.getData('application/json')
      if (data) payload = JSON.parse(data)
    } catch {}

    // New control from DevInspector
    if (payload?.type === 'DRAGGABLE_CONTROL') {
      const controlType = payload?.controlType
      const layoutTypes = ['CARD', 'BOX', 'ACCORDION', 'TAB', 'TABS', 'ROW', 'COLUMNS', 'PATH']
      const isLayout = layoutTypes.includes(controlType)
      const existingKeys = this.props?.metaDataKeys || []
      const initialKey = `${(controlType || 'control').toLowerCase()}_${Date.now().toString().slice(-5)}`
      const ns = formObject?.nameSpace
      const initialVid = this.props?.metaDataVid

      const doInsert = (newKey, newLabel) => {
        if (isLayout) {
          this.props.dispatch?.(
            modifyMetaData({
              nameSpace: ns,
              controlModification: {
                type: 'INSERT_LAYOUT_CONTROL_BETWEEN',
                beforeControl: null,
                afterControl: null,
                controlType,
                label: newLabel || payload?.label,
                key: newKey,
                prop: {}
              }
            })
          )
          openMetaUpdateWaiter({
            openModal: this.props?.openModal,
            closeModal: this.props?.closeModal,
            nameSpace: ns,
            initialVid,
            message: `Adding ${controlType}…`,
            highlightKey: newKey,
            width: 32,
            height: 18
          })
        } else {
          this.props.dispatch?.(
            modifyMetaData({
              nameSpace: ns,
              controlModification: {
                type: 'INSERT_CONTROL',
                target: null, // root
                position: 'child',
                controlType,
                label: newLabel || payload?.label,
                key: newKey,
                colsize: payload?.defaultColsize ?? 2
              }
            })
          )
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
        }
      }

      if (this.props?.openModal) {
        this.props.openModal({
          component: (
            <FieldKeyPrompt
              initialKey={initialKey}
              initialLabel={payload?.label}
              existingKeys={existingKeys}
              controlType={controlType}
              title={`New ${controlType} key`}
              onConfirm={(newKey, newLabel) => {
                this.props?.closeModal?.()
                doInsert(newKey, newLabel)
                if (payload?.openEditor === true) {
                  this.props?.openModal?.({
                    component: (
                      <PropertyEditorModal
                        formObject={formObject}
                        nameSpace={formObject?.nameSpace}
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
        doInsert(initialKey, payload?.label)
      }
    }

    this.setState({ isHovered: false })
  }

  render() {
    const { devMode, minHeight = 160 } = this.props
    const { isHovered, isLayoutDragActive } = this.state

    if (!devMode) return null

    return (
      <Box sx={{ position: 'relative', width: '100%', minHeight: `${minHeight}px` }}>
        <Box
          sx={{
            position: 'absolute',
            left: 16,
            right: 16,
            top: '24px',
            height: `${Math.max(48, Math.round(minHeight / 3))}px`,
            border: `2px dashed ${
              isLayoutDragActive
                ? isHovered
                  ? 'rgba(103, 58, 183, 0.65)'
                  : 'rgba(103, 58, 183, 0.45)'
                : isHovered
                ? 'rgba(0, 200, 100, 0.6)'
                : 'rgba(25, 118, 210, 0.35)'
            }`,
            backgroundColor: isLayoutDragActive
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
            color: isLayoutDragActive
              ? 'rgba(103, 58, 183, 0.9)'
              : isHovered
              ? 'rgba(0, 200, 100, 0.9)'
              : 'rgba(25, 118, 210, 0.9)',
            transition: 'all 0.15s ease',
            pointerEvents: 'auto'
          }}
          onDragOver={this.onDragOver}
          onDragLeave={this.onDragLeave}
          onDrop={this.onDrop}
        >
          <Typography variant='caption'>Drop a layout or input here to start</Typography>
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

  const walk = node => {
    if (!node) return
    if (Array.isArray(node)) return node.forEach(walk)
    if (node.key) keys.push(node.key)
    if (Array.isArray(node.controls)) node.controls.forEach(walk)
  }
  if (Array.isArray(propsVal)) walk(propsVal)
  else if (propsVal && Array.isArray(propsVal.controls)) walk(propsVal.controls)
  return { metaDataKeys: keys, metaDataVid: md?.vid }
}

export default connect(mapStateToProps)(RootEmptyDropZone)
