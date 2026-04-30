import React from 'react'
import Box from '@mui/material/Box'

/**
 * DragHintOverlay
 * A lightweight, window-scoped HUD that follows the cursor during drag and shows
 * contextual feedback like "Add Tabs after ROW_1". It listens to CustomEvents:
 *  - 's48-drag-hint' with detail { winId, text }
 *  - 's48-drag-hint-clear' with detail { winId }
 * It also hides on global dragend/drop. Position is updated from document dragover.
 */
const DragHintOverlay = ({ winId, containerRef }) => {
  const [visible, setVisible] = React.useState(false)
  const [text, setText] = React.useState('')
  const [pos, setPos] = React.useState({ x: 0, y: 0 })

  React.useEffect(() => {
    const onHint = e => {
      try {
        const d = e?.detail || {}
        if (d.winId && d.winId !== winId) return
        if (d.text) {
          setText(d.text)
          setVisible(true)
        }
      } catch {}
    }

    const onClear = e => {
      try {
        const d = e?.detail || {}
        if (d.winId && d.winId !== winId) return
      } catch {}
      setVisible(false)
      setText('')
    }

    const onDragOver = e => {
      // Position relative to the container so it stays window-scoped
      const rect = containerRef?.current?.getBoundingClientRect?.()
      const x = e.clientX - (rect?.left || 0)
      const y = e.clientY - (rect?.top || 0)
      setPos({ x, y })
    }
    const onDragEnd = () => onClear({})
    const onDrop = () => onClear({})

    window.addEventListener('s48-drag-hint', onHint)
    window.addEventListener('s48-drag-hint-clear', onClear)
    document.addEventListener('dragover', onDragOver)
    document.addEventListener('dragend', onDragEnd)
    document.addEventListener('drop', onDrop)
    return () => {
      window.removeEventListener('s48-drag-hint', onHint)
      window.removeEventListener('s48-drag-hint-clear', onClear)
      document.removeEventListener('dragover', onDragOver)
      document.removeEventListener('dragend', onDragEnd)
      document.removeEventListener('drop', onDrop)
    }
  }, [winId, containerRef])

  if (!visible || !text) return null

  return (
    <Box
      sx={{
        position: 'absolute',
        left: pos.x + 14,
        top: pos.y + 18,
        transform: 'translate(-50%, -10%)',
        zIndex: 12000,
        pointerEvents: 'none',
        background: 'rgba(40, 40, 55, 0.92)',
        color: 'white',
        px: 1.2,
        py: 0.6,
        borderRadius: 1,
        fontSize: '12px',
        boxShadow: '0 2px 8px rgba(0,0,0,0.25)',
        border: '1px solid rgba(140, 100, 255, 0.35)'
      }}
    >
      {text}
    </Box>
  )
}

export default DragHintOverlay
