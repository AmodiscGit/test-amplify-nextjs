import React from 'react'
import { Box } from '@mui/material'
import Icon from 'src/@core/components/icon'

const LayoutDropZones = ({
  dragState,
  dragHandlers,
  position = 'around', // 'around', 'between', 'top', 'bottom'
  isLayoutControl = false,
  disabled = false
}) => {
  const { showDropZones, isDraggedOverTop, isDraggedOverBottom } = dragState

  if (!showDropZones) {
    return null
  }

  // Layout drop zones use purple theme; when disabled, show greyed out and ignore events
  const getDropZoneStyle = (isActive, position) => ({
    position: 'absolute',
    width: '100%',
    height: position === 'between' ? '8px' : '4px',
    background: disabled
      ? 'rgba(120, 120, 120, 0.12)'
      : isActive
      ? 'rgba(138, 43, 226, 0.4)'
      : 'rgba(138, 43, 226, 0.15)', // Purple theme vs grey disabled
    border: disabled
      ? '2px dashed rgba(120, 120, 120, 0.35)'
      : `2px dashed ${isActive ? 'rgba(138, 43, 226, 0.8)' : 'rgba(138, 43, 226, 0.4)'}`,
    borderRadius: '4px',
    zIndex: 1000,
    cursor: disabled ? 'not-allowed' : 'copy',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    opacity: disabled ? 0.6 : 0.9,
    pointerEvents: disabled ? 'none' : 'auto',
    transition: 'all 0.2s ease',
    ...(position === 'top' && { top: '-6px' }),
    ...(position === 'bottom' && { bottom: '-6px' }),
    ...(position === 'between' && { top: '-4px', height: '8px' })
  })

  const renderDropZone = (type, isActive, title) => (
    <Box
      sx={getDropZoneStyle(isActive, type)}
      onDragOver={
        disabled ? undefined : type === 'top' ? dragHandlers.handleDragOverTop : dragHandlers.handleDragOverBottom
      }
      onDragLeave={
        disabled ? undefined : type === 'top' ? dragHandlers.handleDragLeaveTop : dragHandlers.handleDragLeaveBottom
      }
      onDrop={disabled ? undefined : type === 'top' ? dragHandlers.handleDropTop : dragHandlers.handleDropBottom}
      title={title}
    >
      <Icon
        icon='material-symbols:add'
        fontSize='12px'
        style={{
          color: disabled ? 'rgba(120, 120, 120, 0.7)' : isActive ? 'rgba(138, 43, 226, 1)' : 'rgba(138, 43, 226, 0.7)'
        }}
      />
    </Box>
  )

  if (position === 'around') {
    return (
      <>
        {renderDropZone('top', isDraggedOverTop, 'Drop layout control here (before)')}
        {renderDropZone('bottom', isDraggedOverBottom, 'Drop layout control here (after)')}
      </>
    )
  }

  if (position === 'between') {
    return renderDropZone('between', isDraggedOverTop, 'Drop layout control here (between)')
  }

  if (position === 'top') {
    return renderDropZone('top', isDraggedOverTop, 'Drop layout control here (before)')
  }

  if (position === 'bottom') {
    return renderDropZone('bottom', isDraggedOverBottom, 'Drop layout control here (after)')
  }

  return null
}

export default LayoutDropZones
