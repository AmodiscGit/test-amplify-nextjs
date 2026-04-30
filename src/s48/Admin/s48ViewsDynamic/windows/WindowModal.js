// WindowModal.jsx
import React from 'react'
import ReactDOM from 'react-dom'

// scope: 'global' => fixed to viewport (default)
//        'window' => absolute to provided portal container (required)
const WindowModal = ({
  isOpen,
  onClose,
  children,
  width,
  height,
  zIndex,
  maxWidthPx,
  maxHeightPx,
  portalContainer,
  scope = 'global',
  closeOnBackdrop = true,
  showCloseIcon = true
}) => {
  //console.log('>>>>> WindowModal props', { isOpen, onClose, children, width, height, scope })

  const dialogWidth = width ?? 90
  const dialogHeight = height ?? 90

  // Resolve z-index: keep overlay below MUI Menus/Popovers (which are ~1300),
  // but above drawers (1200). Use a sensible default and map 'top'/'max' to this default, not MAX_INT.
  const DEFAULT_OVERLAY_Z = 1100
  const resolvedZ =
    zIndex === 'top' || zIndex === 'max'
      ? DEFAULT_OVERLAY_Z
      : typeof zIndex === 'number' && Number.isFinite(zIndex)
      ? zIndex
      : DEFAULT_OVERLAY_Z

  const overlayStyles =
    scope === 'window'
      ? {
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          backgroundColor: 'rgba(0, 0, 0, 0.3)',
          zIndex: resolvedZ,
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'flex-start'
        }
      : {
          position: 'fixed', // Use fixed so it covers the entire viewport irrespective of parent stacking contexts
          top: 0,
          left: 0,
          width: '100vw',
          height: '100vh',
          backgroundColor: 'rgba(0, 0, 0, 0.3)',
          zIndex: resolvedZ, // Allow caller to override for extreme stacking
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'flex-start'
        }

  // For window-scoped modals, size relative to the container (percent). For global, use viewport units.
  const modalStyles =
    scope === 'window'
      ? {
          marginTop: '60px',
          backgroundColor: '#fff',
          padding: '20px',
          borderRadius: '2px',
          boxSizing: 'border-box',
          maxWidth: '100%',
          maxHeight: '100%',
          width: `${dialogWidth}%`,
          height: `${dialogHeight}%`,
          overflowY: 'auto',
          overflowX: 'hidden',
          boxShadow: '0 8px 24px rgba(0,0,0,0.25)'
        }
      : {
          marginTop: '60px',
          backgroundColor: '#fff',
          padding: '20px',
          borderRadius: '2px',
          boxSizing: 'border-box',
          maxWidth: maxWidthPx ? `${maxWidthPx}px` : '1500px',
          // Clamp height to the smaller of requested vh and max px (when provided)
          width: maxWidthPx ? `min(${dialogWidth}vw, ${maxWidthPx}px)` : `${dialogWidth}vw`,
          height: maxHeightPx ? `min(${dialogHeight}vh, ${maxHeightPx}px)` : `${dialogHeight}vh`,
          overflowY: 'auto',
          overflowX: 'hidden',
          boxShadow: '0 8px 24px rgba(0,0,0,0.25)'
        }

  if (!isOpen) return null

  const portalTarget = typeof document !== 'undefined' ? portalContainer ?? document.body : null
  if (!portalTarget) return null

  const handleOverlayClick = e => {
    if (!closeOnBackdrop) return
    onClose?.(e)
  }

  const closeBtnStyles = {
    position: 'absolute',
    top: '8px',
    right: '10px',
    width: '24px',
    height: '24px',
    border: 'none',
    borderRadius: '12px',
    background: 'rgba(0,0,0,0.4)',
    color: '#fff',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    lineHeight: 1,
    fontSize: '16px'
  }

  return ReactDOM.createPortal(
    <div style={overlayStyles} onClick={handleOverlayClick}>
      <div style={{ position: 'relative', ...modalStyles }} onClick={e => e.stopPropagation()}>
        {showCloseIcon && (
          <button aria-label='Close' style={closeBtnStyles} onClick={onClose}>
            ×
          </button>
        )}
        {children}
      </div>
    </div>,
    portalTarget
  )
}

export default WindowModal
