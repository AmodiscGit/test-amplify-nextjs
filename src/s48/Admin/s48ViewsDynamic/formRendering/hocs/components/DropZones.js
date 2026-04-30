import React from 'react'
import Icon from 'src/@core/components/icon'

const DropZones = ({ dragState, dragHandlers }) => {
  const { showDropZones, isDraggedOverLeft, isDraggedOverRight } = dragState

  if (!showDropZones) {
    return null
  }

  return (
    <>
      <div
        style={{
          position: 'absolute',
          left: -6,
          width: 12,
          height: '100%',
          background: isDraggedOverLeft ? 'rgba(0, 200, 100, 0.3)' : 'rgba(0, 150, 255, 0.2)',
          border: `1px dashed ${isDraggedOverLeft ? 'rgba(0, 200, 100, 0.6)' : 'rgba(0, 150, 255, 0.4)'}`,
          borderRadius: '2px',
          zIndex: 3,
          cursor: 'copy',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          opacity: 0.8,
          transition: 'all 0.2s ease'
        }}
        onDragOver={dragHandlers.handleDragOverLeft}
        onDragLeave={dragHandlers.handleDragLeaveLeft}
        onDrop={dragHandlers.handleDropLeft}
        title='Drop new control here (before)'
      >
        <Icon
          icon='material-symbols:add'
          fontSize='10px'
          style={{
            color: isDraggedOverLeft ? 'rgba(0, 200, 100, 0.9)' : 'rgba(0, 150, 255, 0.8)'
          }}
        />
      </div>
      <div
        style={{
          position: 'absolute',
          right: -6,
          width: 12,
          height: '100%',
          background: isDraggedOverRight ? 'rgba(0, 200, 100, 0.3)' : 'rgba(0, 150, 255, 0.2)',
          border: `1px dashed ${isDraggedOverRight ? 'rgba(0, 200, 100, 0.6)' : 'rgba(0, 150, 255, 0.4)'}`,
          borderRadius: '2px',
          zIndex: 3,
          cursor: 'copy',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          opacity: 0.8,
          transition: 'all 0.2s ease'
        }}
        onDragOver={dragHandlers.handleDragOverRight}
        onDragLeave={dragHandlers.handleDragLeaveRight}
        onDrop={dragHandlers.handleDropRight}
        title='Drop new control here (after)'
      >
        <Icon
          icon='material-symbols:add'
          fontSize='10px'
          style={{
            color: isDraggedOverRight ? 'rgba(0, 200, 100, 0.9)' : 'rgba(0, 150, 255, 0.8)'
          }}
        />
      </div>
    </>
  )
}

export default DropZones
