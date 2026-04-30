// ** React Imports
import React, { useEffect, useState, useMemo } from 'react'

// ** MUI Imports
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import Paper from '@mui/material/Paper'
import List from '@mui/material/List'
import ListItem from '@mui/material/ListItem'
import ListItemText from '@mui/material/ListItemText'
import ListItemIcon from '@mui/material/ListItemIcon'
import Divider from '@mui/material/Divider'
import Chip from '@mui/material/Chip'
import Icon from 'src/@core/components/icon'

// (Removed PerfectScrollbar for native scrolling)

import { useWindowManager } from '../../s48Hooks/appHooks'
import { draggableItems } from './DevDragControls' // Import the draggable items

/**
 * ControlLibraryPanel Component
 *
 * A sliding panel that appears from the right side of a window when in dev mode
 * and the mouse cursor is in the right 10% of the window.
 *
 * @param {Object} props - Component props
 * @param {string} props.winId - The window ID this panel belongs to
 * @param {Object} props.formObject - The form object for the current window
 * @param {React.RefObject} props.containerRef - Reference to the container element
 * @returns {JSX.Element} The control library panel
 */
const ControlLibraryPanel = React.forwardRef(({ winId, formObject, containerRef }, ref) => {
  const { focusedWindowId, devMode, getDevPanelState, setDevPanelState } = useWindowManager(winId)

  const [hoveredControl, setHoveredControl] = useState(null)
  const [isDragging, setIsDragging] = useState(false)
  const [selectedCategory, setSelectedCategory] = useState('Input')
  const [usableHeight, setUsableHeight] = useState(typeof window !== 'undefined' ? window.innerHeight : 0)

  // Offset for the activation strip so it doesn't interfere with top bar/buttons
  const STRIP_TOP_OFFSET = 140 // px; tweak if your top area height changes

  // Helper to fully reset drag-related global flags
  const resetDragGlobals = React.useCallback(() => {
    if (window.layoutControlDragActive) window.layoutControlDragActive = false
    if (window.devInspectorDrag) window.devInspectorDrag.active = false
    setIsDragging(false)
  }, [])

  // Global safety net: if a library drag is cancelled or dropped on invalid area, ensure flags clear
  useEffect(() => {
    if (!isDragging) return

    const handleGlobalDragEnd = () => {
      // Only act if our library drag flag is (or was) active
      if (window.devInspectorDrag || window.layoutControlDragActive) {
        // Delay slightly to allow any legitimate drop handlers to run first
        setTimeout(() => {
          resetDragGlobals()
        }, 0)
      }
    }
    window.addEventListener('dragend', handleGlobalDragEnd, true)
    window.addEventListener('drop', handleGlobalDragEnd, true)
    // Some browsers allow ESC to cancel without a drop; mouseup fallback just in case
    window.addEventListener('mouseup', handleGlobalDragEnd, true)
    return () => {
      window.removeEventListener('dragend', handleGlobalDragEnd, true)
      window.removeEventListener('drop', handleGlobalDragEnd, true)
      window.removeEventListener('mouseup', handleGlobalDragEnd, true)
    }
  }, [isDragging, resetDragGlobals])

  // Track viewport height so internal list can scroll properly without clipping
  useEffect(() => {
    const handleResize = () => {
      try {
        const vh = window.innerHeight || document.documentElement.clientHeight || 0
        setUsableHeight(vh)
      } catch {}
    }
    handleResize()
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  // NOTE: ContainerRef no longer used for positioning; panel & strip are fixed to viewport.

  // Derive categories dynamically from draggableItems to avoid hardcoding
  const categories = useMemo(() => {
    const present = new Set(draggableItems.map(i => i.category))
    const hasOther = ['Hybrid', 'Development'].some(c => present.has(c))
    const base = ['Input', 'Lookup', 'Picker', 'Layout', 'Display']
    if (hasOther) base.push('Other')
    return base.filter(cat => {
      if (cat !== 'Other') return present.has(cat)
      // 'Other' shown if any Hybrid/Development present
      return true
    })
  }, [])

  const filteredItems = useMemo(
    () =>
      draggableItems.filter(item => {
        if (selectedCategory === 'Other') return ['Hybrid', 'Development'].includes(item.category)
        return item.category === selectedCategory
      }),
    [selectedCategory]
  )

  // Handle drag start
  const handleDragStart = (event, item) => {
    // Determine control category (input, layout, or hybrid)
    const layoutControlTypes = [
      'CARD',
      'BOX',
      'ACCORDION',
      'TAB',
      'TABS',
      'ROW',
      'COLUMNS',
      'DIVIDER',
      'SPACER',
      'ALERT',
      'PATH'
    ]
    const hybridTypes = ['LISTGRID', 'INPUT_LAYOUT', 'BUTTONROW']
    const isLayoutControl = layoutControlTypes.includes(item.type)
    const isHybrid = hybridTypes.includes(item.type)

    // Set global flag for layout controls so layout drop zones show instead of input drop zones
    if (isLayoutControl || isHybrid) {
      window.layoutControlDragActive = true
    }

    // Set a global flag for any ControlLibrary drag (used by HOCs to show/hide zones)
    window.devInspectorDrag = {
      active: true,
      isLayout: isLayoutControl,
      isHybrid: isHybrid,
      controlType: item.type,
      label: item.label,
      sourceId: item.id
    }

    event.dataTransfer.setData(
      'application/json',
      JSON.stringify({
        type: 'DRAGGABLE_CONTROL',
        controlType: item.type,
        isHybrid,
        label: item.label,
        sourceId: item.id,
        openEditor: item.openEditor === true,
        defaultColsize: item.defaultColsize ?? null
      })
    )
    // Fallback plain text to satisfy some droppable checks and improve compatibility
    try {
      event.dataTransfer.setData('text/plain', item.id || item.type)
    } catch {}
    event.dataTransfer.effectAllowed = 'copy'
    // Provide a simple drag image for better visual feedback
    try {
      const img = document.createElement('canvas')
      img.width = 140
      img.height = 28
      const ctx = img.getContext('2d')
      ctx.fillStyle = 'rgba(0, 150, 255, 0.15)'
      ctx.strokeStyle = 'rgba(0, 150, 255, 0.5)'
      ctx.lineWidth = 1
      ctx.fillRect(0, 0, img.width, img.height)
      ctx.strokeRect(0.5, 0.5, img.width - 1, img.height - 1)
      ctx.fillStyle = 'rgba(0,0,0,0.7)'
      ctx.font = '12px sans-serif'
      ctx.textBaseline = 'middle'
      ctx.fillText(item.label || item.type, 8, img.height / 2)
      event.dataTransfer.setDragImage(img, 8, img.height / 2)
    } catch {}
    setIsDragging(true)
    // Auto-close the panel during drag to free workspace. Use rAF to avoid interfering with drag image capture.
    try {
      if (setDevPanelState) {
        if (typeof requestAnimationFrame !== 'undefined') {
          requestAnimationFrame(() => setDevPanelState({ drawerOpen: false }))
        } else {
          setTimeout(() => setDevPanelState({ drawerOpen: false }), 0)
        }
      }
    } catch (err) {
      console.warn('Failed to auto-close ControlLibraryPanel on drag start', err)
    }
    console.log('Drag started for:', item.label, isLayoutControl ? '(Layout Control)' : '(Input Control)')
  }

  // Handle drag end
  const handleDragEnd = () => {
    // Reset the global flag
    resetDragGlobals()
    console.log('Drag ended')
  }

  // Get the current panel state for this window
  const panelState = getDevPanelState?.() || { drawerOpen: false }
  const { drawerOpen } = panelState

  // Keep panel state independent of drag so the source element stays in DOM during drag
  const shouldPanelBeOpen = drawerOpen

  // Function to be called when controls are hovered
  const handleControlHover = React.useCallback(
    propDef => {
      if (devMode && drawerOpen) {
        setHoveredControl(propDef)
      }
    },
    [devMode, drawerOpen]
  )

  const handleControlLeave = React.useCallback(() => {
    if (devMode) {
      setHoveredControl(null)
    }
  }, [devMode])

  // Expose control handlers for parent components
  React.useImperativeHandle(ref, () => ({ handleControlHover, handleControlLeave }))

  // Hide for system namespaces regardless of global devMode
  const ns = (formObject?.nameSpace || '').split('>>')[0]
  const allowPanel = devMode === true && !(typeof ns === 'string' && ns.startsWith('S48.SYS'))
  if (!allowPanel || focusedWindowId !== formObject?.obId) return null

  return (
    <>
      {/* Activation strip fixed to right edge; does not consume layout width */}
      <Box
        sx={{
          position: 'fixed',
          top: STRIP_TOP_OFFSET,
          right: 0,
          width: 20,
          height: `calc(100vh - ${STRIP_TOP_OFFSET}px)`,
          backgroundColor: shouldPanelBeOpen ? 'rgba(0, 150, 255, 0.1)' : 'rgba(0, 150, 255, 0.05)',
          borderLeft: '2px dashed rgba(0, 150, 255, 0.3)',
          transition: 'background-color 0.2s ease',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '10px',
          color: 'rgba(0, 150, 255, 0.7)',
          writingMode: 'vertical-rl',
          textOrientation: 'mixed',
          userSelect: 'none',
          zIndex: 999
        }}
        onMouseEnter={() => !isDragging && setDevPanelState?.({ drawerOpen: true })}
        onMouseLeave={() => {
          if (!isDragging) setDevPanelState?.({ drawerOpen: false })
        }}
      >
        Components
      </Box>

      {/* Sliding toolbox panel overlay (fixed) */}
      <Box
        sx={{
          position: 'fixed',
          top: 0,
          right: shouldPanelBeOpen ? 0 : -200,
          width: 200,
          height: '100vh',
          backgroundColor: 'rgba(255, 255, 255, 0.95)',
          backdropFilter: 'blur(10px)',
          border: '1px solid rgba(0, 150, 255, 0.3)',
          boxShadow: '-4px 0 20px rgba(0, 0, 0, 0.1)',
          transition: 'right 0.3s ease-in-out',
          zIndex: 1000,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden'
        }}
        onMouseEnter={() => !isDragging && setDevPanelState?.({ drawerOpen: true })}
        onMouseLeave={() => {
          if (!isDragging) setDevPanelState?.({ drawerOpen: false })
        }}
      >
        <Box
          sx={{
            p: 2,
            flex: 1,
            overflowY: 'auto',
            overflowX: 'hidden',
            overscrollBehavior: 'contain',
            maxHeight: usableHeight, // ensure inner scroll limited to viewport height
            boxSizing: 'border-box'
          }}
        >
          {/* Draggable Toolbox Section */}
          <Paper elevation={1} sx={{ mb: 2, backgroundColor: 'rgba(0, 150, 255, 0.05)' }}>
            <Box sx={{ p: 1 }}>
              {/* Category Tabs / Chips */}
              <Box
                sx={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: 0.5,
                  mb: 1
                }}
              >
                {categories.map(cat => (
                  <Chip
                    key={cat}
                    label={cat}
                    size='small'
                    clickable
                    onClick={() => setSelectedCategory(cat)}
                    sx={theme => ({
                      height: 18,
                      fontSize: '9px',
                      borderRadius: '12px',
                      px: 0.5,
                      backgroundColor: selectedCategory === cat ? 'rgba(0,150,255,0.15)' : 'rgba(0,150,255,0.05)',
                      border: '1px solid',
                      borderColor: selectedCategory === cat ? 'rgba(0,150,255,0.6)' : 'rgba(0,150,255,0.25)',
                      color: 'text.secondary',
                      '&:hover': {
                        backgroundColor: 'rgba(0,150,255,0.25)'
                      }
                    })}
                  />
                ))}
              </Box>
              <List dense sx={{ py: 0 }}>
                {filteredItems.map(item => (
                  <ListItem
                    key={item.id}
                    draggable
                    onDragStart={e => handleDragStart(e, item)}
                    onDragEnd={handleDragEnd}
                    sx={{
                      cursor: 'grab',
                      borderRadius: 1,
                      mb: 0.5,
                      backgroundColor: 'rgba(255, 255, 255, 0.7)',
                      border: '1px solid rgba(0, 150, 255, 0.2)',
                      transition: 'all 0.2s ease',
                      '&:hover': {
                        backgroundColor: 'rgba(0, 150, 255, 0.1)',
                        border: '1px solid rgba(0, 150, 255, 0.4)'
                      },
                      '&:active': {
                        cursor: 'grabbing',
                        opacity: 0.3,
                        transform: 'scale(0.95)'
                      },
                      py: 0.5,
                      px: 1
                    }}
                  >
                    <ListItemIcon sx={{ minWidth: 24, fontSize: '12px' }}>
                      {<Icon icon={item.icon} fontSize={18} />}
                    </ListItemIcon>
                    <ListItemText
                      primary={item.label}
                      secondary={
                        <Chip
                          label={item.category}
                          size='small'
                          variant='outlined'
                          sx={{
                            fontSize: '9px',
                            height: 16,
                            color: 'text.secondary',
                            borderColor: 'rgba(0, 150, 255, 0.3)'
                          }}
                        />
                      }
                      primaryTypographyProps={{ fontSize: '11px', fontWeight: 'medium' }}
                      secondaryTypographyProps={{ fontSize: '9px' }}
                    />
                  </ListItem>
                ))}
              </List>
            </Box>
          </Paper>
          {/* Additional sections could go here */}
        </Box>
      </Box>
    </>
  )
})

export default ControlLibraryPanel
