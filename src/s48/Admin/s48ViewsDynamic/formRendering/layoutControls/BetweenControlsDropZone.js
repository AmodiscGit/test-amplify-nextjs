import React, { Component } from 'react'
import { connect } from 'react-redux'
import { Box } from '@mui/material'
import { modifyMetaData } from 'src/s48/Store/slices/metaData'
import LayoutDropZones from './components/LayoutDropZones'
import FieldKeyPrompt from '../../windows/devComponents/FieldKeyPrompt'
import MetaUpdateWaiter, { openMetaUpdateWaiter } from '../../windows/devComponents/MetaUpdateWaiter'
import PropertyEditorModal from '../../windows/devComponents/PropertyEditorModal'

class BetweenControlsDropZone extends Component {
  constructor(props) {
    super(props)

    this.state = {
      isGlobalDragActive: false,
      isDraggedOverTop: false,
      // Track global dev editing state to suppress zones while dialogs are open
      isDevEditingActive: (typeof window !== 'undefined' && window.__s48DevEditingActive) || false
    }
  }

  componentDidMount() {
    document.addEventListener('dragenter', this.handleGlobalDragEnter)
    document.addEventListener('dragleave', this.handleGlobalDragLeave)
    document.addEventListener('dragend', this.handleGlobalDragEnd)
    document.addEventListener('drop', this.handleGlobalDragEnd)
    try {
      window.addEventListener('s48:dev-editing', this.handleDevEditingEvent)
      if (typeof window !== 'undefined' && window.__s48DevEditingActive) {
        this.setState({ isDevEditingActive: true, isGlobalDragActive: false, isDraggedOverTop: false })
      }
    } catch {}
  }

  componentWillUnmount() {
    document.removeEventListener('dragenter', this.handleGlobalDragEnter)
    document.removeEventListener('dragleave', this.handleGlobalDragLeave)
    document.removeEventListener('dragend', this.handleGlobalDragEnd)
    document.removeEventListener('drop', this.handleGlobalDragEnd)
    try {
      window.removeEventListener('s48:dev-editing', this.handleDevEditingEvent)
    } catch {}
  }

  handleDevEditingEvent = e => {
    try {
      const active = Boolean(e?.detail?.active)
      this.setState({
        isDevEditingActive: active,
        isGlobalDragActive: active ? false : this.state.isGlobalDragActive,
        isDraggedOverTop: active ? false : this.state.isDraggedOverTop
      })
    } catch {}
  }

  handleGlobalDragEnter = e => {
    if (this.state.isDevEditingActive || (typeof window !== 'undefined' && window.__s48DevEditingActive)) return
    if (this.isLayoutControlDrag(e)) {
      this.setState({ isGlobalDragActive: true })
    }
  }

  handleGlobalDragLeave = e => {
    if (!e.relatedTarget) {
      this.setState({ isGlobalDragActive: false })
    }
  }

  handleGlobalDragEnd = e => {
    this.setState({
      isGlobalDragActive: false,
      isDraggedOverTop: false
    })
  }

  isLayoutControlDrag = e => {
    try {
      const data = e.dataTransfer?.getData('application/json')
      if (data) {
        const parsedData = JSON.parse(data)
        if (parsedData.type === 'DRAGGABLE_CONTROL') {
          const layoutControlTypes = [
            'CARD',
            'BOX',
            'ACCORDION',
            'TAB',
            'TABS',
            'ROW',
            'COLUMNS',
            'LISTGRID',
            'BUTTONROW',
            'ALERT',
            'PATH'
          ]
          const hybridTypes = ['LISTGRID', 'INPUT_LAYOUT', 'BUTTONROW']
          return layoutControlTypes.includes(parsedData.controlType) || hybridTypes.includes(parsedData.controlType)
        }
        if (parsedData.type === 'LAYOUT_CONTROL') {
          return true
        }
      }
    } catch (error) {
      // Silent fail
    }
    return false
  }

  handleDragOverTop = e => {
    e.preventDefault()
    this.setState({ isDraggedOverTop: true })
  }

  handleDragLeaveTop = e => {
    this.setState({ isDraggedOverTop: false })
  }

  handleDropTop = e => {
    e.preventDefault()
    this.setState({ isDraggedOverTop: false })

    const { beforeControlKey, afterControlKey } = this.props

    try {
      // Check for new control from DevInspector
      const data = JSON.parse(e.dataTransfer.getData('application/json'))
      if (data.type === 'DRAGGABLE_CONTROL') {
        console.log(`🎯 Insert layout control between ${beforeControlKey} and ${afterControlKey}`)
        const controlType = data.controlType
        const existingKeys = this.props?.metaDataKeys || []
        const initialKey = `${(controlType || 'layout').toLowerCase()}_${Date.now().toString().slice(-5)}`
        if (this.props?.openModal) {
          this.props.openModal({
            component: (
              <FieldKeyPrompt
                initialKey={initialKey}
                existingKeys={existingKeys}
                controlType={controlType}
                initialLabel={data?.label}
                title={`New ${controlType} key`}
                onConfirm={(newKey, newLabel) => {
                  this.props?.closeModal?.()
                  const ns = this.props.formObject.nameSpace
                  const initialVid = this.props?.metaDataVid
                  this.props.dispatch(
                    modifyMetaData({
                      nameSpace: ns,
                      controlModification: {
                        type: 'INSERT_LAYOUT_CONTROL_BETWEEN',
                        beforeControl: beforeControlKey,
                        afterControl: afterControlKey,
                        controlType,
                        label: newLabel || data.label,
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
                  if (data?.openEditor === true) {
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
          this.props.dispatch(
            modifyMetaData({
              nameSpace: this.props.formObject.nameSpace,
              controlModification: {
                type: 'INSERT_LAYOUT_CONTROL_BETWEEN',
                beforeControl: beforeControlKey,
                afterControl: afterControlKey,
                controlType,
                label: data.label,
                key: initialKey,
                prop: {}
              }
            })
          )
        }
        return
      }
    } catch (error) {
      // Not JSON data, continue with move logic
    }

    // Handle layout control moves
    const droppedKey = e.dataTransfer.getData('text/plain')
    if (droppedKey) {
      console.log(`🔄 Move layout control ${droppedKey} between ${beforeControlKey} and ${afterControlKey}`)
      const ns = this.props.formObject.nameSpace
      const initialVid = this.props?.metaDataVid
      this.props.dispatch(
        modifyMetaData({
          nameSpace: ns,
          controlModification: {
            type: 'MOVE_LAYOUT_CONTROL_BETWEEN',
            subject: droppedKey,
            beforeControl: beforeControlKey,
            afterControl: afterControlKey,
            prop: {}
          }
        })
      )
      openMetaUpdateWaiter({
        openModal: this.props?.openModal,
        closeModal: this.props?.closeModal,
        nameSpace: ns,
        initialVid,
        message: 'Reordering…',
        highlightKey: droppedKey,
        width: 28,
        height: 16
      })
    }
  }

  render() {
    const { devMode, beforeControlKey, afterControlKey } = this.props
    const { isGlobalDragActive, isDraggedOverTop, isDevEditingActive } = this.state

    // If the dragged layout is either side of this between-zone, disable it to prevent dropping on itself
    const draggedKey = typeof window !== 'undefined' ? window.currentLayoutDraggedKey : undefined
    const isAdjacentToDragged = draggedKey && (draggedKey === beforeControlKey || draggedKey === afterControlKey)
    const isEditing = isDevEditingActive || (typeof window !== 'undefined' && window.__s48DevEditingActive)
    const showDropZones = devMode && isGlobalDragActive && !isEditing

    if (!showDropZones) {
      return null
    }

    return (
      <Box sx={{ position: 'relative', height: '8px', width: '100%', margin: '4px 0' }}>
        <LayoutDropZones
          dragState={{
            showDropZones: true,
            isDraggedOverTop
          }}
          dragHandlers={{
            handleDragOverTop: this.handleDragOverTop,
            handleDragLeaveTop: this.handleDragLeaveTop,
            handleDropTop: this.handleDropTop
          }}
          position='between'
          isLayoutControl={true}
          disabled={Boolean(isAdjacentToDragged)}
        />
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
    if (Array.isArray(node)) {
      node.forEach(walk)
      return
    }
    if (node.key) keys.push(node.key)
    if (Array.isArray(node.controls)) node.controls.forEach(walk)
  }
  if (Array.isArray(propsVal)) walk(propsVal)
  else if (propsVal && Array.isArray(propsVal.controls)) walk(propsVal.controls)
  return {
    metaDataKeys: keys,
    metaDataVid: md?.vid
  }
}

export default connect(mapStateToProps)(BetweenControlsDropZone)
