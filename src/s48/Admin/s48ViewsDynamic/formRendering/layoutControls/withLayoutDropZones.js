import React, { Component } from 'react'
import { connect } from 'react-redux'
import { Box, Stack, Tooltip, IconButton, Typography } from '@mui/material'
import Icon from 'src/@core/components/icon'
import { modifyMetaData } from 'src/s48/Store/slices/metaData'
import LayoutDropZones from './components/LayoutDropZones'
import { useWindowManager } from '../../../s48Hooks/appHooks'
import FieldKeyPrompt from '../../windows/devComponents/FieldKeyPrompt'
import MetaUpdateWaiter, { openMetaUpdateWaiter } from '../../windows/devComponents/MetaUpdateWaiter'
import PropertyEditorModal from '../../windows/devComponents/PropertyEditorModal'
import LayoutEditorModal from '../../windows/devComponents/LayoutEditorModal'

// Global right gutter (in px) for all layout components to give scrollbars breathing room
const RIGHT_SCROLL_GUTTER_PX = 12

const withLayoutDropZones = WrappedComponent => {
  // First create the class component
  class LayoutControlHOC extends Component {
    constructor(props) {
      super(props)

      this.state = {
        isGlobalDragActive: false,
        isDraggedOverTop: false,
        isDraggedOverBottom: false,
        isThisControlBeingDragged: false,
        isHoveringBorder: false,
        isTopHandleHovered: false,
        isTopHoverActive: false,
        isDraggedOverInside: false,
        isDraggedOverLeft: false,
        isDraggedOverRight: false,
        sideTopOffsetPx: 0,
        sideBottomOffsetPx: 0,
        // Track when any dev edit dialog is open so we can suppress handles/overlays
        isDevEditingActive: (typeof window !== 'undefined' && window.__s48DevEditingActive) || false,
        // Custom dev actions registered by wrapped control (e.g. Add Tab / Reorder Tabs for TABS control)
        devActions: []
      }

      if (typeof window !== 'undefined' && !window.layoutControlDragActive) {
        window.layoutControlDragActive = false
      }
    }

    // Allow wrapped components to register custom action buttons for the layout pill.
    registerLayoutDevActions = actions => {
      // actions: [{ key, icon, label (tooltip), onClick }] order preserved
      try {
        if (!Array.isArray(actions)) {
          this.setState({ devActions: [] })
          return
        }
        // Shallow clone to avoid external mutation
        this.setState({ devActions: [...actions] })
      } catch {
        this.setState({ devActions: [] })
      }
    }

    componentDidMount() {
      // Global listeners to toggle layout drag mode and show zones
      document.addEventListener('dragenter', this.handleGlobalDragEnter)
      document.addEventListener('dragleave', this.handleGlobalDragLeave)
      document.addEventListener('dragend', this.handleGlobalDragEnd)
      document.addEventListener('drop', this.handleGlobalDragEnd)

      // Measure initial offsets
      this.updateSideOffsets()
      if (typeof window !== 'undefined') {
        window.addEventListener('resize', this.updateSideOffsets)
        // Listen for dev-editing so we can hide handles/zones while dialogs are open
        try {
          window.addEventListener('s48:dev-editing', this.handleDevEditingEvent)
          // Sync initial state
          if (window.__s48DevEditingActive) {
            this.setState({ isDevEditingActive: true, isGlobalDragActive: false, isTopHoverActive: false })
          }
        } catch {}
      }
    }

    componentWillUnmount() {
      document.removeEventListener('dragenter', this.handleGlobalDragEnter)
      document.removeEventListener('dragleave', this.handleGlobalDragLeave)
      document.removeEventListener('dragend', this.handleGlobalDragEnd)
      document.removeEventListener('drop', this.handleGlobalDragEnd)
      if (typeof window !== 'undefined') {
        window.removeEventListener('resize', this.updateSideOffsets)
        try {
          window.removeEventListener('s48:dev-editing', this.handleDevEditingEvent)
        } catch {}
      }
    }

    componentDidUpdate(prevProps, prevState) {
      // Recalculate offsets when layout or visibility might change
      if (prevProps.prop !== this.props.prop || prevState.isGlobalDragActive !== this.state.isGlobalDragActive) {
        this.updateSideOffsets()
      }
    }

    setWrapperRef = el => {
      this.wrapperRef = el
    }

    updateSideOffsets = () => {
      try {
        const root = this.wrapperRef
        if (!root) return
        const wrapperRect = root.getBoundingClientRect()
        const child = root.firstElementChild || root
        const childRect = child.getBoundingClientRect()
        // Compute a bar that is 50% of control height, centered vertically
        const controlHeight = Math.max(0, Math.round(childRect.height))
        const desiredBarHeight = Math.round(controlHeight * 0.5)
        const extraSpace = Math.max(0, controlHeight - desiredBarHeight)
        const topInsetFromChild = Math.round(extraSpace / 2)
        const bottomInsetFromChild = controlHeight - desiredBarHeight - topInsetFromChild
        // Convert to wrapper offsets by adding margins from child to wrapper
        const childToWrapperTop = Math.max(0, Math.round(childRect.top - wrapperRect.top))
        const childToWrapperBottom = Math.max(0, Math.round(wrapperRect.bottom - childRect.bottom))
        const top = childToWrapperTop + topInsetFromChild
        const bottom = childToWrapperBottom + bottomInsetFromChild
        if (top !== this.state.sideTopOffsetPx || bottom !== this.state.sideBottomOffsetPx) {
          this.setState({ sideTopOffsetPx: top, sideBottomOffsetPx: bottom })
        }
      } catch {}
    }

    handleDevEditingEvent = e => {
      try {
        const active = Boolean(e?.detail?.active)
        // When dialogs open, immediately hide zones/handles
        this.setState({
          isDevEditingActive: active,
          isGlobalDragActive: active ? false : this.state.isGlobalDragActive,
          isTopHoverActive: active ? false : this.state.isTopHoverActive,
          isDraggedOverTop: active ? false : this.state.isDraggedOverTop,
          isDraggedOverBottom: active ? false : this.state.isDraggedOverBottom,
          isDraggedOverInside: active ? false : this.state.isDraggedOverInside,
          isDraggedOverLeft: active ? false : this.state.isDraggedOverLeft,
          isDraggedOverRight: active ? false : this.state.isDraggedOverRight
        })
      } catch {}
    }

    handleGlobalDragEnter = e => {
      // Suppress while a dev edit dialog is open
      if (this.state.isDevEditingActive || (typeof window !== 'undefined' && window.__s48DevEditingActive)) return

      const isLayoutDrag =
        (typeof window !== 'undefined' && window.layoutControlDragActive) || this.isLayoutControlDrag(e)
      if (isLayoutDrag) {
        if (typeof window !== 'undefined') window.layoutControlDragActive = true
        this.setState({ isGlobalDragActive: true })
        // Recalculate to match visible control height at drag time
        this.updateSideOffsets()
      }
    }

    handleGlobalDragLeave = e => {
      // When leaving the window, hide zones
      if (!e.relatedTarget) {
        this.setState({ isGlobalDragActive: false })
      }
    }

    handleGlobalDragEnd = () => {
      if (typeof window !== 'undefined') {
        window.layoutControlDragActive = false
        // clear which layout was dragged
        try {
          delete window.currentLayoutDraggedKey
          delete window.currentLayoutDraggedType
        } catch {
          window.currentLayoutDraggedKey = undefined
          window.currentLayoutDraggedType = undefined
        }
      }
      this.setState({
        isGlobalDragActive: false,
        isDraggedOverTop: false,
        isDraggedOverBottom: false,
        isDraggedOverInside: false,
        isThisControlBeingDragged: false,
        isDraggedOverLeft: false,
        isDraggedOverRight: false
      })
    }

    // Determine if the current drag payload represents a layout control
    isLayoutControlDrag = e => {
      try {
        const json = e.dataTransfer?.getData('application/json')
        if (json) {
          const data = JSON.parse(json)
          if (data?.type === 'DRAGGABLE_CONTROL') {
            const layoutTypes = [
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
            return layoutTypes.includes(data.controlType) || hybridTypes.includes(data.controlType)
          }
          if (data?.type === 'LAYOUT_CONTROL') return true
        }
      } catch {}
      return false
    }

    handleDragStart = e => {
      if (typeof window !== 'undefined') {
        window.layoutControlDragActive = true
        window.currentLayoutDraggedKey = this.props.prop.key
        try {
          window.currentLayoutDraggedType = this.props.prop.type
        } catch {
          window.currentLayoutDraggedType = undefined
        }
      }
      e.dataTransfer.setData('text/plain', this.props.prop.key)
      e.dataTransfer.setData(
        'application/json',
        JSON.stringify({ type: 'LAYOUT_CONTROL', controlType: this.props.prop.type, key: this.props.prop.key })
      )
      this.setState({ isThisControlBeingDragged: true })
    }

    handleDragOverTop = e => {
      e.preventDefault()
      this.setState({ isDraggedOverTop: true })
    }

    handleDragLeaveTop = () => {
      this.setState({ isDraggedOverTop: false })
    }

    handleDragOverBottom = e => {
      e.preventDefault()
      this.setState({ isDraggedOverBottom: true })
    }

    handleDragLeaveBottom = () => {
      this.setState({ isDraggedOverBottom: false })
    }

    handleDropTop = e => {
      e.preventDefault()
      this.setState({ isDraggedOverTop: false })
      this.handleLayoutControlDrop('before', e)
    }

    handleDropBottom = e => {
      e.preventDefault()
      this.setState({ isDraggedOverBottom: false })
      this.handleLayoutControlDrop('after', e)
    }

    // Side (left/right) drop handlers
    handleDragOverLeft = e => {
      e.preventDefault()
      this.setState({ isDraggedOverLeft: true })
    }

    handleDragLeaveLeft = () => {
      this.setState({ isDraggedOverLeft: false })
    }

    handleDropLeft = e => {
      e.preventDefault()
      this.setState({ isDraggedOverLeft: false })
      this.handleLayoutControlDrop('before', e)
    }

    handleDragOverRight = e => {
      e.preventDefault()
      this.setState({ isDraggedOverRight: true })
    }

    handleDragLeaveRight = () => {
      this.setState({ isDraggedOverRight: false })
    }

    handleDropRight = e => {
      e.preventDefault()
      this.setState({ isDraggedOverRight: false })
      this.handleLayoutControlDrop('after', e)
    }

    handleLayoutControlDrop = (position, e) => {
      try {
        const data = JSON.parse(e.dataTransfer.getData('application/json'))
        // New control coming from the devbar
        if (data?.type === 'DRAGGABLE_CONTROL') {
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
                  title={`New ${controlType} key`}
                  helpText={'Choose a unique key. Use letters, numbers, and underscore only. No spaces.'}
                  initialLabel={data?.label}
                  onConfirm={(newKey, newLabel) => {
                    this.props?.closeModal?.()
                    const ns = this.props.formObject?.nameSpace
                    const initialVid = this.props?.metaDataVid
                    this.handleInsertLayoutControl(
                      this.props.prop.key,
                      position,
                      controlType,
                      newLabel || data.label,
                      newKey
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
            this.handleInsertLayoutControl(this.props.prop.key, position, controlType, data.label, initialKey)
          }
          return
        }
        // Existing layout control being moved (drag started from a control's handle)
        if (data?.type === 'LAYOUT_CONTROL' && data?.key) {
          // Prevent noop moves (dropping onto itself)
          if (data.key !== this.props.prop.key) {
            this.handleMoveLayoutControl(this.props.prop.key, data.key, position)
          }
          return
        }
      } catch {}

      const droppedKey = e.dataTransfer.getData('text/plain')
      if (droppedKey) {
        this.handleMoveLayoutControl(this.props.prop.key, droppedKey, position)
      }
    }

    handleInsertLayoutControl = (targetControlKey, position, controlType, label, keyOverride) => {
      this.props.dispatch(
        modifyMetaData({
          nameSpace: this.props.formObject.nameSpace,
          controlModification: {
            type: 'INSERT_LAYOUT_CONTROL',
            target: targetControlKey,
            position,
            controlType,
            label,
            key: keyOverride,
            prop: {}
          }
        })
      )
    }

    handleMoveLayoutControl = (targetControlKey, dragControlKey, position) => {
      const ns = this.props.formObject.nameSpace
      const initialVid = this.props?.metaDataVid
      this.props.dispatch(
        modifyMetaData({
          nameSpace: ns,
          controlModification: {
            type: 'MOVE_LAYOUT_CONTROL',
            target: targetControlKey,
            subject: dragControlKey,
            position,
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
        highlightKey: dragControlKey,
        width: 28,
        height: 16
      })
    }

    render() {
      const { devMode, focusedWindowId, formObject } = this.props

      const {
        isGlobalDragActive,
        isDraggedOverTop,
        isDraggedOverBottom,
        isThisControlBeingDragged,
        isDraggedOverInside,
        isDraggedOverLeft,
        isDraggedOverRight,
        isDevEditingActive
      } = this.state

      // Match input control tooltip behavior (z-index + slight upward offset)
      const toolTipSlot = {
        popper: {
          sx: { zIndex: 9999999999 },
          modifiers: [
            {
              name: 'offset',
              options: { offset: [0, -10] }
            }
          ]
        }
      }

      const isActuallyLayoutControl = [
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
      ].includes(this.props.prop?.type)
      const isEditing = isDevEditingActive || (typeof window !== 'undefined' && window.__s48DevEditingActive)

      const showDropZones =
        devMode && isGlobalDragActive && !isThisControlBeingDragged && isActuallyLayoutControl && !isEditing
      const draggedKey = typeof window !== 'undefined' ? window.currentLayoutDraggedKey : undefined
      const isThisDragged = draggedKey && draggedKey === this.props.prop?.key

      const isDescendantOf = (key, ancestor, parentMap) => {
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

      const isNestedInDragged = draggedKey
        ? isDescendantOf(this.props.prop?.key, draggedKey, this.props.parentMap)
        : false
      const showHandleZone = !!devMode && !isEditing

      return (
        <Box sx={{ position: 'relative', width: '100%' }}>
          {showHandleZone && (
            <Box
              sx={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                // Small hover area similar to the handle height
                height: '12px',
                zIndex: 4000,
                pointerEvents: 'auto',
                background: 'transparent'
              }}
              onMouseEnter={() => this.setState({ isTopHoverActive: true })}
              onMouseLeave={() => this.setState({ isTopHoverActive: false, isTopHandleHovered: false })}
              title='Layout control handle'
            >
              {this.state.isTopHoverActive && (
                <>
                  {/* Centered drag handle bar */}
                  <Box
                    sx={{
                      position: 'absolute',
                      top: 0,
                      left: '50%',
                      transform: 'translateX(-50%)',
                      width: '25%',
                      height: '6px',
                      userSelect: 'none',
                      cursor: 'grab',
                      // Solid, softly-muted purple (non-transparent)
                      backgroundColor: this.state.isTopHandleHovered ? '#D6C8F3' : '#E7E1F6'
                    }}
                    draggable={Boolean(devMode)}
                    onDragStart={devMode ? this.handleDragStart : undefined}
                    onMouseEnter={() => this.setState({ isTopHandleHovered: true })}
                    onMouseLeave={() => this.setState({ isTopHandleHovered: false })}
                  />
                  {/* Action pill top-aligned with the drag handle */}
                  <Box
                    sx={{
                      position: 'absolute',
                      top: 0,
                      left: '50%',
                      transform: 'translateX(-50%)',
                      zIndex: 4001
                    }}
                  >
                    <Stack
                      direction='row'
                      spacing={0.75}
                      alignItems='center'
                      sx={{
                        px: 0.8,
                        py: 0.4,
                        // Solid, softly-muted purple to match the handle (non-transparent)
                        backgroundColor: '#E7E1F6',
                        borderRadius: '0px',
                        boxShadow: '0 0 0 1px rgba(0,0,0,0.06)'
                      }}
                    >
                      {this.props.prop?.type === 'PATH' ? (
                        // PATH: only show Advanced Properties button
                        <Tooltip
                          title={`Advanced properties: ${this.props.prop?.key || ''}`}
                          placement='bottom'
                          slotProps={toolTipSlot}
                        >
                          <IconButton
                            color='primary'
                            size='small'
                            aria-label='Advanced properties'
                            sx={{
                              width: 25,
                              height: 25,
                              p: 0,
                              color: 'primary.dark',
                              borderRadius: '50%',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              transition: 'background-color 0.15s ease, color 0.15s ease, box-shadow 0.15s ease',
                              '&:hover': { backgroundColor: '#D6C8F3', color: 'primary.dark' }
                            }}
                            onClick={() =>
                              this.props?.openModal?.({
                                component: (
                                  <PropertyEditorModal
                                    formObject={this.props.formObject}
                                    nameSpace={this.props.formObject?.nameSpace}
                                    closeModal={this.props?.closeModal}
                                    prop={this.props.prop}
                                  />
                                ),
                                width: 95,
                                height: 90
                              })
                            }
                            onKeyDown={e => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault()
                                this.props?.openModal?.({
                                  component: (
                                    <PropertyEditorModal
                                      formObject={this.props.formObject}
                                      nameSpace={this.props.formObject?.nameSpace}
                                      closeModal={this.props?.closeModal}
                                      prop={this.props.prop}
                                    />
                                  ),
                                  width: 95,
                                  height: 90
                                })
                              }
                            }}
                          >
                            <Icon icon='mdi:cog-outline' fontSize='15px' />
                          </IconButton>
                        </Tooltip>
                      ) : (
                        <>
                          {/* Custom pre-defined dev actions from wrapped component (rendered BEFORE standard actions) */}
                          {Array.isArray(this.state.devActions) && this.state.devActions.length > 0
                            ? this.state.devActions.map(act => (
                                <Tooltip
                                  key={act.key || act.label}
                                  title={act.label || ''}
                                  placement='bottom'
                                  slotProps={toolTipSlot}
                                >
                                  <IconButton
                                    color='primary'
                                    size='small'
                                    aria-label={act.label || act.key}
                                    sx={{
                                      width: 25,
                                      height: 25,
                                      p: 0,
                                      color: 'primary.dark',
                                      borderRadius: '50%',
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      transition:
                                        'background-color 0.15s ease, color 0.15s ease, box-shadow 0.15s ease',
                                      '&:hover': { backgroundColor: '#D6C8F3', color: 'primary.dark' }
                                    }}
                                    onClick={e => {
                                      try {
                                        e.stopPropagation?.()
                                        act.onClick?.(e)
                                      } catch {}
                                    }}
                                    onKeyDown={e => {
                                      if (e.key === 'Enter' || e.key === ' ') {
                                        e.preventDefault()
                                        act.onClick?.(e)
                                      }
                                    }}
                                  >
                                    <Icon icon={act.icon} fontSize='15px' />
                                  </IconButton>
                                </Tooltip>
                              ))
                            : null}
                          {/* Standard Layout actions for other layout controls */}
                          <Tooltip
                            title={`Edit layout: ${this.props.prop?.key || ''}`}
                            placement='bottom'
                            slotProps={toolTipSlot}
                          >
                            <IconButton
                              color='primary'
                              size='small'
                              aria-label='Edit layout'
                              sx={{
                                width: 25,
                                height: 25,
                                p: 0,
                                color: 'primary.dark',
                                borderRadius: '50%',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                transition: 'background-color 0.15s ease, color 0.15s ease, box-shadow 0.15s ease',
                                // Solid muted purple on hover (non-transparent)
                                '&:hover': { backgroundColor: '#D6C8F3', color: 'primary.dark' }
                              }}
                              onClick={() =>
                                this.props?.openModal?.({
                                  component: (
                                    <LayoutEditorModal
                                      formObject={this.props.formObject}
                                      nameSpace={this.props.formObject?.nameSpace}
                                      closeModal={this.props?.closeModal}
                                      prop={this.props.prop}
                                    />
                                  ),
                                  width: 95,
                                  height: 90
                                })
                              }
                              onKeyDown={e => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault()
                                  this.props?.openModal?.({
                                    component: (
                                      <LayoutEditorModal
                                        formObject={this.props.formObject}
                                        nameSpace={this.props.formObject?.nameSpace}
                                        closeModal={this.props?.closeModal}
                                        prop={this.props.prop}
                                      />
                                    ),
                                    width: 95,
                                    height: 90
                                  })
                                }
                              }}
                            >
                              <Icon icon='akar-icons:edit' fontSize='15px' />
                            </IconButton>
                          </Tooltip>
                          {['CARD', 'TABS'].includes(this.props.prop?.type) ? (
                            <Tooltip
                              title={(this.props.prop?.showMaximize !== false ? 'Hide' : 'Show') + ' maximize button'}
                              placement='bottom'
                              slotProps={toolTipSlot}
                            >
                              <IconButton
                                color='primary'
                                size='small'
                                aria-label='Toggle maximize button'
                                sx={{
                                  width: 25,
                                  height: 25,
                                  p: 0,
                                  color: 'primary.dark',
                                  borderRadius: '50%',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  transition: 'background-color 0.15s ease, color 0.15s ease, box-shadow 0.15s ease',
                                  '&:hover': { backgroundColor: '#D6C8F3', color: 'primary.dark' }
                                }}
                                onClick={() => {
                                  const ns = this.props.formObject?.nameSpace
                                  const initialVid = this.props?.metaDataVid
                                  const controlKey = this.props.prop?.key
                                  const isShown = this.props.prop?.showMaximize !== false
                                  this.props.dispatch(
                                    modifyMetaData({
                                      nameSpace: ns,
                                      controlModification: {
                                        type: 'UPDATE_CONTROL',
                                        subject: controlKey,
                                        data: { showMaximize: !isShown }
                                      }
                                    })
                                  )
                                  openMetaUpdateWaiter({
                                    openModal: this.props?.openModal,
                                    closeModal: this.props?.closeModal,
                                    nameSpace: ns,
                                    initialVid,
                                    message: (isShown ? 'Hiding' : 'Showing') + ' maximize…',
                                    highlightKey: controlKey,
                                    width: 28,
                                    height: 16
                                  })
                                }}
                              >
                                <Icon
                                  icon={
                                    this.props.prop?.showMaximize !== false ? 'mdi:fullscreen-exit' : 'mdi:fullscreen'
                                  }
                                  fontSize='15px'
                                />
                              </IconButton>
                            </Tooltip>
                          ) : null}
                          <Tooltip title='Delete layout' placement='bottom' slotProps={toolTipSlot}>
                            <IconButton
                              color='primary'
                              size='small'
                              aria-label='Delete layout'
                              sx={{
                                width: 25,
                                height: 25,
                                p: 0,
                                color: 'primary.dark',
                                borderRadius: '50%',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                transition: 'background-color 0.15s ease, color 0.15s ease, box-shadow 0.15s ease',
                                // Solid muted purple on hover (non-transparent)
                                '&:hover': { backgroundColor: '#D6C8F3', color: 'primary.dark' }
                              }}
                              onClick={() => {
                                const ns = this.props.formObject?.nameSpace
                                const initialVid = this.props?.metaDataVid
                                const controlKey = this.props.prop?.key
                                this.props?.openModal?.({
                                  component: (
                                    <Box sx={{ p: 2 }}>
                                      <Box component='h3' sx={{ m: 0, mb: 1, fontSize: '1.1rem' }}>
                                        Delete layout
                                      </Box>
                                      <Box sx={{ mb: 2, fontSize: '0.9rem' }}>
                                        Are you sure you want to delete “{this.props.prop?.label || controlKey}” (
                                        {controlKey})?
                                      </Box>
                                      <Stack direction='row' spacing={1} justifyContent='flex-end'>
                                        <IconButton onClick={() => this.props?.closeModal?.()} size='small'>
                                          <Icon icon='mdi:close' />
                                        </IconButton>
                                        <IconButton
                                          color='error'
                                          size='small'
                                          onClick={() => {
                                            this.props?.closeModal?.()
                                            this.props.dispatch(
                                              modifyMetaData({
                                                nameSpace: ns,
                                                controlModification: { type: 'DELETE_CONTROL', subject: controlKey }
                                              })
                                            )
                                            openMetaUpdateWaiter({
                                              openModal: this.props?.openModal,
                                              closeModal: this.props?.closeModal,
                                              nameSpace: ns,
                                              initialVid,
                                              message: 'Deleting layout…',
                                              highlightKey: controlKey,
                                              width: 30,
                                              height: 16
                                            })
                                          }}
                                        >
                                          <Icon icon='akar-icons:trash-can' />
                                        </IconButton>
                                      </Stack>
                                    </Box>
                                  ),
                                  width: 48,
                                  height: 28
                                })
                              }}
                              onKeyDown={e => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault()
                                  const ns = this.props.formObject?.nameSpace
                                  const initialVid = this.props?.metaDataVid
                                  const controlKey = this.props.prop?.key
                                  this.props?.openModal?.({
                                    component: (
                                      <Box sx={{ p: 2 }}>
                                        <Box component='h3' sx={{ m: 0, mb: 1, fontSize: '1.1rem' }}>
                                          Delete layout
                                        </Box>
                                        <Box sx={{ mb: 2, fontSize: '0.9rem' }}>
                                          Are you sure you want to delete “{this.props.prop?.label || controlKey}” (
                                          {controlKey})?
                                        </Box>
                                        <Stack direction='row' spacing={1} justifyContent='flex-end'>
                                          <IconButton onClick={() => this.props?.closeModal?.()} size='small'>
                                            <Icon icon='mdi:close' />
                                          </IconButton>
                                          <IconButton
                                            color='error'
                                            size='small'
                                            onClick={() => {
                                              this.props?.closeModal?.()
                                              this.props.dispatch(
                                                modifyMetaData({
                                                  nameSpace: ns,
                                                  controlModification: { type: 'DELETE_CONTROL', subject: controlKey }
                                                })
                                              )
                                              openMetaUpdateWaiter({
                                                openModal: this.props?.openModal,
                                                closeModal: this.props?.closeModal,
                                                nameSpace: ns,
                                                initialVid,
                                                message: 'Deleting layout…',
                                                highlightKey: controlKey,
                                                width: 30,
                                                height: 16
                                              })
                                            }}
                                          >
                                            <Icon icon='akar-icons:trash-can' />
                                          </IconButton>
                                        </Stack>
                                      </Box>
                                    ),
                                    width: 48,
                                    height: 28
                                  })
                                }
                              }}
                            >
                              <Icon icon='akar-icons:trash-can' fontSize='15px' />
                            </IconButton>
                          </Tooltip>
                        </>
                      )}
                    </Stack>
                  </Box>
                </>
              )}
            </Box>
          )}

          {/* Around and inside drop overlays are disabled; only between-controls zones should show */}

          <Box
            sx={{
              position: 'relative',
              display: 'flow-root',
              // Subtle dev-mode visual: thin dotted outline that does not affect layout size
              outline: devMode ? '1px dotted rgba(120,120,120,0.35)' : undefined,
              // Pull it slightly inward so it feels part of the control without changing size
              outlineOffset: devMode ? '-2px' : undefined,
              // Provide a small right-side gutter so native scrollbars don't overlap content
              paddingRight: `${RIGHT_SCROLL_GUTTER_PX}px`
            }}
            ref={this.setWrapperRef}
          >
            <WrappedComponent {...this.props} registerLayoutDevActions={this.registerLayoutDevActions} />

            {/* Unified dev actions are handled in top hover area above */}

            {/* Left/Right full-height drop zones for layout controls (constrained to control height) */}
            {showDropZones && !isThisDragged && (
              <>
                {/* Left zone */}
                <Box
                  sx={{
                    position: 'absolute',
                    top: `${this.state.sideTopOffsetPx}px`,
                    bottom: `${this.state.sideBottomOffsetPx}px`,
                    left: 0,
                    width: '7px',
                    zIndex: 3500,
                    pointerEvents: isNestedInDragged ? 'none' : 'auto',
                    background: isNestedInDragged
                      ? 'rgba(120, 120, 120, 0.12)'
                      : isDraggedOverLeft
                      ? 'rgba(138, 43, 226, 0.28)'
                      : 'rgba(138, 43, 226, 0.12)',
                    borderRight: isNestedInDragged
                      ? '2px dashed rgba(120, 120, 120, 0.35)'
                      : `2px dashed ${isDraggedOverLeft ? 'rgba(138, 43, 226, 0.8)' : 'rgba(138, 43, 226, 0.45)'}`,
                    borderTopRightRadius: '3px',
                    borderBottomRightRadius: '3px',
                    cursor: isNestedInDragged ? 'not-allowed' : 'copy',
                    transition: 'all 0.15s ease',
                    opacity: isNestedInDragged ? 0.6 : 1
                  }}
                  onDragOver={isNestedInDragged ? undefined : this.handleDragOverLeft}
                  onDragLeave={isNestedInDragged ? undefined : this.handleDragLeaveLeft}
                  onDrop={isNestedInDragged ? undefined : this.handleDropLeft}
                  title='Drop layout here (before)'
                />
                {/* Right zone */}
                <Box
                  sx={{
                    position: 'absolute',
                    top: `${this.state.sideTopOffsetPx}px`,
                    bottom: `${this.state.sideBottomOffsetPx}px`,
                    right: 0,
                    width: '7px',
                    zIndex: 3500,
                    pointerEvents: isNestedInDragged ? 'none' : 'auto',
                    background: isNestedInDragged
                      ? 'rgba(120, 120, 120, 0.12)'
                      : isDraggedOverRight
                      ? 'rgba(138, 43, 226, 0.28)'
                      : 'rgba(138, 43, 226, 0.12)',
                    borderLeft: isNestedInDragged
                      ? '2px dashed rgba(120, 120, 120, 0.35)'
                      : `2px dashed ${isDraggedOverRight ? 'rgba(138, 43, 226, 0.8)' : 'rgba(138, 43, 226, 0.45)'}`,
                    borderTopLeftRadius: '3px',
                    borderBottomLeftRadius: '3px',
                    cursor: isNestedInDragged ? 'not-allowed' : 'copy',
                    transition: 'all 0.15s ease',
                    opacity: isNestedInDragged ? 0.6 : 1
                  }}
                  onDragOver={isNestedInDragged ? undefined : this.handleDragOverRight}
                  onDragLeave={isNestedInDragged ? undefined : this.handleDragLeaveRight}
                  onDrop={isNestedInDragged ? undefined : this.handleDropRight}
                  title='Drop layout here (after)'
                />
              </>
            )}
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
    return {
      metaDataKeys: keys,
      metaDataVid: md?.vid,
      parentMap
    }
  }

  const ConnectedLayoutControlHOC = connect(mapStateToProps)(LayoutControlHOC)

  // Functional wrapper to use hooks
  const LayoutControlWrapper = props => {
    const { focusedWindowId } = useWindowManager(props.formObject?.obId)

    return <ConnectedLayoutControlHOC {...props} focusedWindowId={focusedWindowId} />
  }

  return LayoutControlWrapper
}

export default withLayoutDropZones
