import React, { useEffect, useLayoutEffect, useState, useRef, useMemo, useCallback, memo } from 'react'

import ReactDOM from 'react-dom'
import Draggable from 'react-draggable'
import { ResizableBox } from 'react-resizable'
import 'react-resizable/css/styles.css'
import { Typography, Box, GlobalStyles } from '@mui/material'

//HOOKS
import useModal from './useModal'
import useWindowStyles from './WindowStyles'
import { useObjectAndMeta, useWindowManager } from '../../s48Hooks/appHooks'
import { useSelector } from 'react-redux'

import WindowBar from './WindowBar'
import WindowInfoBar from './WindowInfoBar'

import WindowModal from './WindowModal'
import WindowWorkflowInfo from './WindowWorkFlowInfo'
import WindowButtons from './WindowButtons'

import OpenTicketInfo from './ticketing/OpenTicketInfo'
import WindowSaveModal from './WindowSaveModal'

import WindowContent from './WindowContent'
import ErrorBoundary from '../formRendering/ErrorBoundary'

const DraggableResizableWindow = memo(({ ...props }) => {
  const { id } = props

  const {
    devMode,
    windowFrame,
    focusWindow,
    focusedWindowId,
    setPosition,
    setWindowSize,
    closeWindow,
    processingMessage,
    setProcessingMessage
  } = useWindowManager(id)

  const objAndMeta = useObjectAndMeta(id)
  const { formObject, metaData } = objAndMeta

  // Modal (declare early so it exists before effects reference any of its values)
  const {
    isOpen,
    openModal,
    closeModal,
    ModalContent,
    width,
    height,
    zIndex,
    maxWidthPx,
    maxHeightPx,
    closeOnBackdrop,
    showCloseIcon
  } = useModal()
  const modalContainerRef = useRef(null)

  // Source of truth flags
  const storeEdited = useSelector(state => state?.objects?.objectState?.[id]?.edited ?? false)
  const isEditedEffective = formObject?.isEdited !== undefined ? formObject.isEdited : storeEdited

  // Position/size and bounds
  const [bounds, setBounds] = useState({ left: 0, top: 0, right: 0, bottom: 0 })

  const [size, setSize] = useState(() => {
    const metaW = Number(metaData?.windowWidth)
    const metaH = Number(metaData?.windowHeight)
    return {
      width: windowFrame?.size?.width ?? (Number.isFinite(metaW) ? metaW : 600),
      height: windowFrame?.size?.height ?? (Number.isFinite(metaH) ? metaH : 1) // 1 indicates uninitialized; effect may set it
    }
  })
  const [isResizing, setIsResizing] = useState(false)
  const [isDragging, setIsDragging] = useState(false)

  const [currentPos, setCurrentPos] = useState(() => ({
    x: windowFrame?.position?.x ?? 300,
    y: windowFrame?.position?.y ?? 0
  }))
  const isDraggingRef = useRef(false)
  const syncHoldUntilRef = useRef(0)
  const appliedInitialMetaSizeRef = useRef(false)

  // Focus helper
  const isFocused = () => id == focusedWindowId

  const { windowWrapperStyle, windowHeaderStyle, windowInfoStyle, windowWorkflowInfoStyle } = useWindowStyles({
    isPanelMode: false,
    isFocused: isFocused(),
    isMinimized: windowFrame?.isMinimized ?? false,
    barColor: isFocused() ? 'rgba(184, 184, 184, 0.66)' : 'rgba(238, 237, 237, 0.42)',
    localZIndex: windowFrame?.zIndex
  })

  // Set initial bounds
  useEffect(() => {
    const viewportWidth = window.innerWidth
    const viewportHeight = window.innerHeight
    setBounds({ left: 0, top: 0, right: viewportWidth - size.width * 0.5, bottom: viewportHeight - 50 })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Update bounds on window resize
  useEffect(() => {
    const handleResize = () => {
      const viewportWidth = window.innerWidth
      const viewportHeight = window.innerHeight
      setBounds({ left: 0, top: 0, right: viewportWidth - size.width * 0.5, bottom: viewportHeight - 50 })
    }
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [size.width, size.height])

  // Maximize/unmaximize: save/restore position
  const preMaximizePositionRef = useRef(null)
  useEffect(() => {
    if (windowFrame?.isMaximized && windowFrame?.position) {
      preMaximizePositionRef.current = { ...windowFrame.position }
    } else if (!windowFrame?.isMaximized && preMaximizePositionRef.current) {
      setPosition(preMaximizePositionRef.current)
      setCurrentPos(preMaximizePositionRef.current)
      preMaximizePositionRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [windowFrame?.isMaximized, setPosition])

  // Sync local position if external position changes (guarded)
  useEffect(() => {
    if (!windowFrame?.isMaximized) {
      const now = Date.now()
      if (isDraggingRef.current || now < syncHoldUntilRef.current) return
      const px = windowFrame?.position?.x
      const py = windowFrame?.position?.y
      if (typeof px === 'number' && typeof py === 'number') {
        setCurrentPos(prev => (prev.x !== px || prev.y !== py ? { x: px, y: py } : prev))
      }
    }
  }, [windowFrame?.position?.x, windowFrame?.position?.y, windowFrame?.isMaximized])

  // Sync local size if external size changes (e.g., from another source or reopen)
  useEffect(() => {
    const w = windowFrame?.size?.width
    const h = windowFrame?.size?.height
    if (typeof w === 'number' && typeof h === 'number') {
      setSize(prev => (prev.width !== w || prev.height !== h ? { width: w, height: h } : prev))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [windowFrame?.size?.width, windowFrame?.size?.height])

  // Meta-driven initial size (apply once if no persisted store size yet)
  useLayoutEffect(() => {
    if (appliedInitialMetaSizeRef.current) return

    const storeExists = !!windowFrame

    const storeHasSize = typeof windowFrame?.size?.width === 'number' && typeof windowFrame?.size?.height === 'number'

    const metaW = Number(metaData?.windowWidth)
    const metaH = Number(metaData?.windowHeight)
    const hasMetaW = Number.isFinite(metaW)
    const hasMetaH = Number.isFinite(metaH)

    const localPlaceholder = !Number.isFinite(size?.height) || size?.height === 1

    if (localPlaceholder || !storeHasSize) {
      const vw = window.innerWidth
      const vh = window.innerHeight
      const maxW = Math.max(300, vw - 100)
      const maxH = Math.max(200, vh - 100)
      const baseW = hasMetaW ? metaW : 1100
      const baseH = hasMetaH ? metaH : vh - 350

      const target = {
        width: Math.max(300, Math.min(baseW, maxW)),
        height: Math.max(200, Math.min(baseH, maxH))
      }

      // Always reflect locally so first paint looks right
      if (localPlaceholder || size.width !== target.width || size.height !== target.height) {
        setSize(target)
      }

      // Persist only once with meta-based size, when the window exists and has no size yet
      const shouldPersist = (hasMetaW || hasMetaH) && storeExists && !storeHasSize
      if (shouldPersist) {
        setWindowSize(target)
        appliedInitialMetaSizeRef.current = true
      }
    }
  }, [
    metaData,
    windowFrame,
    windowFrame?.size?.width,
    windowFrame?.size?.height,
    size?.height,
    size?.width,
    setWindowSize
  ])

  useEffect(() => {
    if (formObject) setProcessingMessage(formObject.obId, null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formObject?.vid])

  const onFocus = id => {
    if (id !== focusedWindowId) focusWindow(id)
  }

  // Dev-only: render marks
  const [renderMarks, setRenderMarks] = useState([])
  const rafRef = useRef(null)
  useEffect(() => {
    if (!devMode) return
    const now = Date.now()
    const idMark = `${now}-${Math.random().toString(36).slice(2, 7)}`
    const newItem = { id: idMark, ts: now, bg: 'rgba(255,0,0,0.5)' }
    setRenderMarks(prev => [{ ...newItem }, ...prev.filter(item => now - item.ts < 30000)])
    rafRef.current = requestAnimationFrame(() => {
      setRenderMarks(prev => prev.map(item => (item.id === idMark ? { ...item, bg: 'rgba(255,255,255,0.95)' } : item)))
    })
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
    }
  }, [
    id,
    processingMessage,
    formObject?.vid,
    formObject?.nodeId,
    formObject?.isEdited,
    formObject?.s48openticketcount,
    windowFrame.isMinimized,
    windowFrame?.isMaximized,
    windowFrame?.pinned,
    windowFrame.zIndex,
    focusedWindowId,
    size.width,
    size.height,
    devMode,
    metaData?.vid
  ])

  useEffect(() => {
    if (!devMode) return

    const interval = setInterval(() => {
      const now = Date.now()
      setRenderMarks(prev => prev.filter(item => now - item.ts < 30000))
    }, 1000)
    return () => clearInterval(interval)
  }, [devMode])

  const handleDragStop = useCallback(
    data => {
      setPosition({ x: data.x, y: data.y })
    },
    [setPosition]
  )

  const closeWindowFrame = useCallback(() => {
    if (!isEditedEffective) {
      closeWindow(id)
    } else {
      openModal({
        component: <WindowSaveModal closeModal={closeModal} formObject={formObject} closeWindow={closeWindow} />,
        width: 65,
        height: 40
      })
    }
  }, [isEditedEffective, formObject, id, closeWindow, openModal, closeModal])

  const portalContainer = useMemo(() => {
    let container = document.getElementById('window-portal')
    if (!container) {
      container = document.createElement('div')
      container.id = 'window-portal'
      document.body.appendChild(container)
      container.style.position = 'fixed'
      container.style.top = '0'
      container.style.left = '0px'
      container.style.width = '0'
      container.style.height = '0'
      container.style.overflow = 'visible'
      container.style.zIndex = '30000'
    }
    return container
  }, [])

  // Ensure newly opened windows get focus and rise to top
  useEffect(() => {
    if (id) focusWindow(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  const windowContent = useMemo(() => {
    const isMax = windowFrame?.isMaximized === true
    const fullW = window.innerWidth
    const fullH = window.innerHeight

    const maximizedIndentX = 50
    const maximizedIndentY = 5
    const maximizedWidthAdjust = 10
    const maximizedHeightAdjust = 50

    const maxWidth = fullW - maximizedIndentX * 2 - maximizedWidthAdjust
    const maxHeight = fullH - maximizedIndentY * 2 - maximizedHeightAdjust

    return (
      <Draggable
        handle='.drag-handle'
        cancel='.react-resizable-handle'
        onMouseDown={() => onFocus(id)}
        onStart={() => {
          // If we're resizing, do not start a drag
          if (isResizing) return false
          isDraggingRef.current = true
          syncHoldUntilRef.current = 0
          setIsDragging(true)
        }}
        onDrag={(e, data) => setCurrentPos({ x: data.x, y: data.y })}
        onStop={(e, data) => {
          setCurrentPos({ x: data.x, y: data.y })
          syncHoldUntilRef.current = Date.now() + 400
          handleDragStop(data)
          isDraggingRef.current = false
          // Defer to next frame so CSS can animate filter back to none
          if (typeof window !== 'undefined' && window.requestAnimationFrame) {
            window.requestAnimationFrame(() => setIsDragging(false))
          } else {
            setIsDragging(false)
          }
        }}
        bounds={isMax ? { left: 0, top: 0, right: 0, bottom: 0 } : bounds}
        position={isMax ? { x: maximizedIndentX, y: maximizedIndentY } : currentPos}
        disabled={isMax}
      >
        <ResizableBox
          width={isMax ? maxWidth : size.width}
          height={isMax ? maxHeight : size.height}
          resizeHandles={isMax ? [] : ['n', 's', 'e', 'se', 'w', 'sw']}
          className={`s48-resizable-window${isResizing ? ' is-resizing' : ''}`}
          onResize={
            isMax
              ? undefined
              : (e, data) => {
                  if (!isResizing) setIsResizing(true)
                  // Ensure drag visual state is cleared while resizing
                  if (isDragging) {
                    isDraggingRef.current = false
                    setIsDragging(false)
                  }
                  if (data?.size) setSize({ width: data.size.width, height: data.size.height })
                  if (data?.handle === 'w' || data?.handle === 'sw') {
                    const oldWidth = size.width
                    const newWidth = data.size.width
                    const deltaX = oldWidth - newWidth
                    const currX = currentPos.x ?? 300
                    const currY = currentPos.y ?? 0
                    const unclampedX = currX + deltaX
                    const clampedX = Math.max(bounds.left ?? 0, Math.min(unclampedX, bounds.right ?? unclampedX))
                    setCurrentPos({ x: clampedX, y: currY })
                  }
                  if (data?.handle === 'n') {
                    const oldHeight = size.height
                    const newHeight = data.size.height
                    const deltaY = oldHeight - newHeight
                    const currX = currentPos.x ?? 300
                    const currY = currentPos.y ?? 0
                    const unclampedY = currY + deltaY
                    const clampedY = Math.max(bounds.top ?? 0, Math.min(unclampedY, bounds.bottom ?? unclampedY))
                    setCurrentPos({ x: currX, y: clampedY })
                  }
                }
          }
          onResizeStop={
            isMax
              ? undefined
              : (e, data) => {
                  // Make sure drag state is cleared after resizing ends
                  if (isDragging) {
                    isDraggingRef.current = false
                    setIsDragging(false)
                  }
                  if (data?.size) setSize({ width: data.size.width, height: data.size.height })
                  // persist latest size to store
                  if (data?.size) setWindowSize({ width: data.size.width, height: data.size.height })
                  const handle = data?.handle
                  if (handle === 'w' || handle === 'sw') {
                    const oldWidth = size.width
                    const newWidth = data.size.width
                    const deltaX = oldWidth - newWidth
                    const currX = currentPos.x ?? 300
                    const currY = currentPos.y ?? 0
                    const unclampedX = currX + deltaX
                    const clampedX = Math.max(bounds.left ?? 0, Math.min(unclampedX, bounds.right ?? unclampedX))
                    setCurrentPos({ x: clampedX, y: currY })
                    setPosition({ x: clampedX, y: currY })
                  }
                  if (handle === 'n') {
                    const oldHeight = size.height
                    const newHeight = data.size.height
                    const deltaY = oldHeight - newHeight
                    const currX = currentPos.x ?? 300
                    const currY = currentPos.y ?? 0
                    const unclampedY = currY + deltaY
                    const clampedY = Math.max(bounds.top ?? 0, Math.min(unclampedY, bounds.bottom ?? unclampedY))
                    setCurrentPos({ x: currX, y: clampedY })
                    setPosition({ x: currX, y: clampedY })
                  }
                  // End resizing state immediately; fallback clears next tick too
                  setIsResizing(false)
                  setTimeout(() => setIsResizing(false), 0)
                }
          }
          onResizeStart={
            isMax
              ? undefined
              : () => {
                  if (!isResizing) setIsResizing(true)
                  // Prevent drag style from persisting if a drag was active
                  if (isDragging) {
                    isDraggingRef.current = false
                    setIsDragging(false)
                  }
                }
          }
          style={{
            ...windowWrapperStyle,
            ...(isMax && {
              position: 'fixed',
              top: maximizedIndentY,
              left: maximizedIndentX,
              width: maxWidth,
              height: maxHeight,
              margin: 0,
              padding: 0
            }),
            // Deepen the shadow while dragging without overriding existing boxShadow
            // Use drop-shadow filter so base boxShadow from windowWrapperStyle remains intact
            filter: isFocused()
              ? isDragging && !isResizing
                ? 'drop-shadow(0 12px 24px rgba(0,0,0,0.22)) drop-shadow(0 6px 12px rgba(0,0,0,0.18))'
                : 'drop-shadow(0 0 0 rgba(0,0,0,0)) drop-shadow(0 0 0 rgba(0,0,0,0))'
              : 'drop-shadow(0 0 0 rgba(0,0,0,0)) drop-shadow(0 0 0 rgba(0,0,0,0))',
            overflow: 'hidden',
            display: windowFrame?.isMinimized ? 'none' : 'block',
            transition: isMax || isResizing ? 'none' : 'width 0.3s ease, height 0.3s ease, filter 0.3s ease',
            willChange: isResizing ? 'width, height, filter' : 'filter',
            contain: 'layout paint size',
            position: isMax ? 'fixed' : 'absolute',
            top: 0,
            left: 0,
            '--s48-handles-z': (typeof windowFrame?.zIndex === 'number' ? windowFrame.zIndex : 0) + 5,
            zIndex: (windowFrame?.zIndex ?? 0) + 2
          }}
        >
          <GlobalStyles
            styles={{
              '.s48-resizable-window .react-resizable-handle': {
                zIndex: 'var(--s48-handles-z, 5)',
                display: 'block',
                boxSizing: 'border-box',
                touchAction: 'none',
                pointerEvents: 'auto',
                userSelect: 'none',
                transform: 'none !important',
                transition: 'background-color 120ms ease'
              },
              // Remove default diagonal pseudo-element
              '.s48-resizable-window .react-resizable-handle::after': {
                display: 'none !important',
                content: '""'
              },
              '.s48-resizable-window .react-resizable-handle-se': {
                position: 'absolute',
                right: 0,
                bottom: 0,
                width: '5px',
                height: '5px',
                cursor: 'nwse-resize',
                backgroundColor: 'transparent'
              },
              '.s48-resizable-window .react-resizable-handle-se:hover': {
                backgroundColor: '#aaa'
              },
              '.s48-resizable-window .react-resizable-handle-sw': {
                position: 'absolute',
                left: 0,
                bottom: 0,
                width: '5px',
                height: '5px',
                cursor: 'nesw-resize',
                backgroundColor: 'transparent'
              },
              '.s48-resizable-window .react-resizable-handle-sw:hover': {
                backgroundColor: '#aaa'
              },
              '.s48-resizable-window .react-resizable-handle-e': {
                position: 'absolute',
                top: 0,
                bottom: 0,
                right: 0,
                width: '5px',
                height: 'auto',
                cursor: 'ew-resize',
                transform: 'none !important',
                backgroundColor: 'transparent'
              },
              '.s48-resizable-window .react-resizable-handle-e:hover': {
                backgroundColor: '#aaa'
              },
              '.s48-resizable-window .react-resizable-handle-w': {
                position: 'absolute',
                top: 0,
                bottom: 0,
                left: 0,
                width: '5px',
                height: 'auto',
                cursor: 'ew-resize',
                transform: 'none !important',
                backgroundColor: 'transparent'
              },
              '.s48-resizable-window .react-resizable-handle-w:hover': {
                backgroundColor: '#aaa'
              },
              '.s48-resizable-window .react-resizable-handle-s': {
                position: 'absolute',
                left: 0,
                right: 0,
                bottom: 0,
                width: 'auto',
                height: '5px',
                cursor: 'ns-resize',
                transform: 'none !important',
                backgroundColor: 'transparent'
              },
              '.s48-resizable-window .react-resizable-handle-s:hover': {
                backgroundColor: '#aaa'
              },
              '.s48-resizable-window .react-resizable-handle-n': {
                position: 'absolute',
                left: 0,
                right: 0,
                top: 0,
                width: 'auto',
                height: '3px',
                cursor: 'ns-resize',
                transform: 'none !important',
                backgroundColor: 'transparent'
              },
              '.s48-resizable-window .react-resizable-handle-n:hover': {
                backgroundColor: '#aaa'
              },
              // Darker while actively resizing
              '.s48-resizable-window.is-resizing .react-resizable-handle, .s48-resizable-window.is-resizing .react-resizable-handle:hover':
                {
                  backgroundColor: '#555 !important'
                }
            }}
          />

          {/* Ensure header/info/button bars are always visible: use flex column layout */}
          <div style={{ display: 'flex', flexDirection: 'column', width: '100%', height: '100%', overflow: 'hidden' }}>
            <div
              className='drag-handle'
              style={{
                display: windowFrame?.isMinimized ? 'none' : 'block',
                padding: '0px',
                cursor: 'move',
                flex: '0 0 auto'
              }}
            >
              <WindowBar {...{ id, windowHeaderStyle, closeWindowFrame }} />
              <WindowInfoBar id={id} windowInfoStyle={windowInfoStyle} />
              {formObject?.nodeId ? (
                <div style={{ ...windowWorkflowInfoStyle, display: 'block', overflow: 'visible' }}>
                  {!processingMessage ? (
                    <WindowWorkflowInfo nodeId={formObject?.nodeId} />
                  ) : (
                    <Typography variant={'caption'}>...</Typography>
                  )}
                </div>
              ) : null}
            </div>

            {/* Fixed button bar (not part of drag handle) */}
            <div style={{ flex: '0 0 auto', padding: 0 }}>
              <WindowButtons obId={id} openModal={openModal} closeModal={closeModal} isOpen={isOpen} />
            </div>

            <div
              ref={modalContainerRef}
              style={{ position: 'relative', width: '100%', flex: '1 1 auto', minHeight: 0, overflow: 'auto' }}
            >
              {isOpen && (
                <WindowModal
                  isOpen={isOpen}
                  onClose={closeModal}
                  width={width}
                  height={height}
                  zIndex={
                    zIndex != null ? zIndex : (typeof windowFrame?.zIndex === 'number' ? windowFrame.zIndex : 0) + 5000
                  }
                  maxWidthPx={maxWidthPx}
                  maxHeightPx={maxHeightPx}
                  portalContainer={modalContainerRef.current}
                  scope='window'
                  closeOnBackdrop={closeOnBackdrop}
                  showCloseIcon={showCloseIcon}
                >
                  {ModalContent}
                </WindowModal>
              )}
              {+formObject?.s48openticketcount > 0 ? (
                <OpenTicketInfo
                  obId={formObject?.obId}
                  sx={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: '100%',
                    zIndex: 1000,
                    backgroundColor: 'rgba(255, 255, 255, 0.8)',
                    padding: '5px',
                    boxShadow: '0px 2px 4px rgba(0, 0, 0, 0.1)',
                    borderRadius: '4px'
                  }}
                />
              ) : null}
              <ErrorBoundary>
                {formObject ? <WindowContent {...props} openModal={openModal} closeModal={closeModal} /> : null}
              </ErrorBoundary>
              {devMode ? (
                <Box
                  sx={{
                    position: 'absolute',
                    left: 8,
                    bottom: 6,
                    zIndex: 2000,
                    pointerEvents: 'none',
                    display: 'flex',
                    flexDirection: 'row',
                    gap: 1,
                    alignItems: 'center',
                    maxWidth: '90%',
                    overflow: 'hidden'
                  }}
                >
                  {renderMarks.map(mark => {
                    const d = new Date(mark.ts)
                    const ms = String(d.getMilliseconds()).padStart(3, '0')
                    const text = `${d.toLocaleTimeString([], { hour12: false })}.${ms}`
                    return (
                      <Box
                        key={mark.id}
                        sx={{
                          transition: 'background-color 10s linear',
                          backgroundColor: mark.bg,
                          color: 'text.primary',
                          border: theme => `1px solid ${theme.palette.divider}`,
                          borderRadius: 1,
                          px: 1,
                          py: 0.25,
                          fontSize: '0.72rem',
                          opacity: 0.95,
                          whiteSpace: 'nowrap'
                        }}
                      >
                        {text}
                      </Box>
                    )
                  })}
                </Box>
              ) : null}
            </div>
          </div>
        </ResizableBox>
      </Draggable>
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    id,
    processingMessage,
    formObject?.vid,
    formObject?.nodeId,
    formObject?.isEdited,
    formObject?.s48openticketcount,
    windowFrame.isMinimized,
    windowFrame?.isMaximized,
    windowFrame?.pinned,
    windowFrame.zIndex,
    focusedWindowId,
    size.width,
    size.height,
    devMode,
    metaData?.vid,
    renderMarks,
    bounds,
    currentPos.x,
    currentPos.y,
    isResizing,
  isDragging,
    // Ensure modal state changes trigger re-render of memoized content
    isOpen,
    ModalContent,
    width,
    height,
    zIndex,
    maxWidthPx,
    maxHeightPx,
    closeModal,
    closeOnBackdrop,
    showCloseIcon
  ])

  return ReactDOM.createPortal(windowContent, portalContainer)
})

export default React.memo(DraggableResizableWindow, (prevProps, nextProps) => prevProps.id === nextProps.id)
