// // ** React Imports
// import React, { useEffect, useState } from 'react'

// // ** MUI Imports
// import Box from '@mui/material/Box'
// import Typography from '@mui/material/Typography'
// import Paper from '@mui/material/Paper'
// import List from '@mui/material/List'
// import ListItem from '@mui/material/ListItem'
// import ListItemText from '@mui/material/ListItemText'
// import ListItemIcon from '@mui/material/ListItemIcon'
// import Divider from '@mui/material/Divider'
// import Chip from '@mui/material/Chip'
// import Icon from 'src/@core/components/icon'

// // ** Perfect Scrollbar Import
// import PerfectScrollbar from 'react-perfect-scrollbar'
// import 'react-perfect-scrollbar/dist/css/styles.css'

// import { useWindowManager } from '../../s48Hooks/appHooks'
// import { draggableItems } from './DevDragControls' // Import the draggable items

// /**
//  * DevInspectorPanel Component
//  *
//  * A sliding panel that appears from the right side of a window when in dev mode
//  * and the mouse cursor is in the right 10% of the window.
//  *
//  * @param {Object} props - Component props
//  * @param {string} props.winId - The window ID this panel belongs to
//  * @param {Object} props.formObject - The form object for the current window
//  * @param {React.RefObject} props.containerRef - Reference to the container element
//  * @returns {JSX.Element} The dev inspector panel
//  */
// const DevInspectorPanel = React.forwardRef(({ winId, formObject, containerRef }, ref) => {
//   const { focusedWindowId, devMode, getDevPanelState, setDevPanelState } = useWindowManager(winId)

//   const [hoveredControl, setHoveredControl] = useState(null)
//   const [isDragging, setIsDragging] = useState(false)

//   // Handle drag start
//   const handleDragStart = (event, item) => {
//     // Determine control category (input, layout, or hybrid)
//     const layoutControlTypes = [
//       'CARD',
//       'BOX',
//       'ACCORDION',
//       'TAB',
//       'TABS',
//       'ROW',
//       'COLUMNS',
//       'DIVIDER',
//       'SPACER',
//       'ALERT'
//     ]
//     const hybridTypes = ['LISTGRID', 'INPUT_LAYOUT', 'BUTTONROW']
//     const isLayoutControl = layoutControlTypes.includes(item.type)
//     const isHybrid = hybridTypes.includes(item.type)

//     // Set global flag for layout controls so layout drop zones show instead of input drop zones
//     if (isLayoutControl || isHybrid) {
//       window.layoutControlDragActive = true
//     }

//     // Set a global flag for any DevInspector drag (used by HOCs to show/hide zones)
//     window.devInspectorDrag = {
//       active: true,
//       isLayout: isLayoutControl,
//       isHybrid: isHybrid,
//       controlType: item.type,
//       label: item.label,
//       sourceId: item.id
//     }

//     event.dataTransfer.setData(
//       'application/json',
//       JSON.stringify({
//         type: 'DRAGGABLE_CONTROL',
//         controlType: item.type,
//         isHybrid,
//         label: item.label,
//         sourceId: item.id,
//         openEditor: item.openEditor === true,
//         defaultColsize: item.defaultColsize ?? null
//       })
//     )
//     // Fallback plain text to satisfy some droppable checks and improve compatibility
//     try {
//       event.dataTransfer.setData('text/plain', item.id || item.type)
//     } catch {}
//     event.dataTransfer.effectAllowed = 'copy'
//     // Provide a simple drag image for better visual feedback
//     try {
//       const img = document.createElement('canvas')
//       img.width = 140
//       img.height = 28
//       const ctx = img.getContext('2d')
//       ctx.fillStyle = 'rgba(0, 150, 255, 0.15)'
//       ctx.strokeStyle = 'rgba(0, 150, 255, 0.5)'
//       ctx.lineWidth = 1
//       ctx.fillRect(0, 0, img.width, img.height)
//       ctx.strokeRect(0.5, 0.5, img.width - 1, img.height - 1)
//       ctx.fillStyle = 'rgba(0,0,0,0.7)'
//       ctx.font = '12px sans-serif'
//       ctx.textBaseline = 'middle'
//       ctx.fillText(item.label || item.type, 8, img.height / 2)
//       event.dataTransfer.setDragImage(img, 8, img.height / 2)
//     } catch {}
//     setIsDragging(true)
//     console.log('Drag started for:', item.label, isLayoutControl ? '(Layout Control)' : '(Input Control)')
//   }

//   // Handle drag end
//   const handleDragEnd = () => {
//     // Reset the global flag
//     window.layoutControlDragActive = false
//     if (window.devInspectorDrag) {
//       window.devInspectorDrag.active = false
//     }
//     setIsDragging(false)
//     console.log('Drag ended')
//   }

//   // Get the current panel state for this window
//   const panelState = getDevPanelState?.() || { drawerOpen: false }
//   const { drawerOpen } = panelState

//   // Keep panel state independent of drag so the source element stays in DOM during drag
//   const shouldPanelBeOpen = drawerOpen

//   // Mouse tracking for right edge detection within the container - NOT NEEDED ANYMORE since we have dedicated strip
//   // useEffect(() => {
//   //   if (!devMode || !containerRef?.current) return
//   //   // ... old mouse tracking code removed
//   // }, [devMode, containerRef, setDevPanelState])

//   // Function to be called when controls are hovered
//   const handleControlHover = propDef => {
//     if (devMode && drawerOpen) {
//       setHoveredControl(propDef)
//     }
//   }

//   const handleControlLeave = () => {
//     if (devMode) {
//       setHoveredControl(null)
//     }
//   }

//   // Expose control handlers for parent components
//   React.useImperativeHandle(
//     ref,
//     () => ({
//       handleControlHover,
//       handleControlLeave
//     }),
//     [handleControlHover, handleControlLeave]
//   )

//   // Hide for system namespaces regardless of global devMode
//   const ns = (formObject?.nameSpace || '').split('>>')[0]
//   const allowPanel = devMode === true && !(typeof ns === 'string' && ns.startsWith('S48.SYS'))
//   if (!allowPanel || focusedWindowId !== formObject?.obId) return null

//   return (
//     <>
//       {/* Fixed activation strip - takes its own space */}
//       <Box
//         sx={{
//           width: 20,
//           height: '100%',
//           backgroundColor: shouldPanelBeOpen ? 'rgba(0, 150, 255, 0.1)' : 'rgba(0, 150, 255, 0.05)',
//           borderLeft: '2px dashed rgba(0, 150, 255, 0.3)',
//           transition: 'background-color 0.2s ease',
//           cursor: 'pointer',
//           display: 'flex',
//           alignItems: 'center',
//           justifyContent: 'center',
//           fontSize: '10px',
//           color: 'rgba(0, 150, 255, 0.7)',
//           writingMode: 'vertical-rl',
//           textOrientation: 'mixed',
//           marginRight: '15px',
//           marginLeft: '-15px'
//         }}
//         onMouseEnter={() => !isDragging && setDevPanelState?.({ drawerOpen: true })}
//         onMouseLeave={() => {
//           if (!isDragging) setDevPanelState?.({ drawerOpen: false })
//         }}
//       >
//         Components
//       </Box>

//       {/* Sliding Dev Mode Panel - slides out over the activation strip */}
//       <Box
//         sx={{
//           position: 'absolute',
//           top: 0,
//           right: shouldPanelBeOpen ? 0 : -200,
//           width: 200,
//           height: '100%',
//           backgroundColor: 'rgba(255, 255, 255, 0.95)',
//           backdropFilter: 'blur(10px)',
//           border: '1px solid rgba(0, 150, 255, 0.3)',
//           //borderRadius: '8px 0 0 8px',
//           boxShadow: '-4px 0 20px rgba(0, 0, 0, 0.1)',
//           transition: 'right 0.3s ease-in-out',
//           zIndex: 1000,
//           overflow: 'auto'
//         }}
//         onMouseEnter={() => !isDragging && setDevPanelState?.({ drawerOpen: true })}
//         onMouseLeave={() => {
//           if (!isDragging) setDevPanelState?.({ drawerOpen: false })
//         }}
//       >
//         <PerfectScrollbar
//           style={{ height: '100%' }}
//           options={{
//             wheelPropagation: false,
//             suppressScrollX: true
//           }}
//         >
//           <Box sx={{ p: 2 }}>
//             {/* Draggable Toolbox Section */}
//             {!hoveredControl && (
//               <Paper elevation={0} sx={{ p: 2, backgroundColor: 'rgba(200, 200, 200, 0.1)', textAlign: 'center' }}>
//                 <Typography variant='caption' sx={{ color: 'text.secondary', fontSize: '0.65rem' }}>
//                   Drag items from toolbox to form
//                 </Typography>
//               </Paper>
//             )}

//             <Paper elevation={1} sx={{ mb: 2, backgroundColor: 'rgba(0, 150, 255, 0.05)' }}>
//               <Box sx={{ p: 1 }}>
//                 <List dense sx={{ py: 0 }}>
//                   {draggableItems.map(item => (
//                     <ListItem
//                       key={item.id}
//                       draggable
//                       onDragStart={e => handleDragStart(e, item)}
//                       onDragEnd={handleDragEnd}
//                       sx={{
//                         cursor: 'grab',
//                         borderRadius: 1,
//                         mb: 0.5,
//                         backgroundColor: 'rgba(255, 255, 255, 0.7)',
//                         border: '1px solid rgba(0, 150, 255, 0.2)',
//                         transition: 'all 0.2s ease',
//                         '&:hover': {
//                           backgroundColor: 'rgba(0, 150, 255, 0.1)',
//                           border: '1px solid rgba(0, 150, 255, 0.4)'
//                         },
//                         '&:active': {
//                           cursor: 'grabbing',
//                           opacity: 0.3,
//                           transform: 'scale(0.95)'
//                         },
//                         py: 0.5,
//                         px: 1
//                       }}
//                     >
//                       <ListItemIcon sx={{ minWidth: 24, fontSize: '12px' }}>
//                         {<Icon icon={item.icon} fontSize={18} />}
//                       </ListItemIcon>
//                       <ListItemText
//                         primary={item.label}
//                         secondary={
//                           <Chip
//                             label={item.category}
//                             size='small'
//                             variant='outlined'
//                             sx={{
//                               fontSize: '9px',
//                               height: 16,
//                               color: 'text.secondary',
//                               borderColor: 'rgba(0, 150, 255, 0.3)'
//                             }}
//                           />
//                         }
//                         primaryTypographyProps={{ fontSize: '11px', fontWeight: 'medium' }}
//                         secondaryTypographyProps={{ fontSize: '9px' }}
//                       />
//                     </ListItem>
//                   ))}
//                 </List>
//               </Box>
//             </Paper>

//             <Divider sx={{ my: 1 }} />

//             {/* Control Details Section */}
//             {/* {hoveredControl && (
//             <Paper elevation={0} sx={{ p: 1, backgroundColor: 'rgba(0, 150, 255, 0.1)' }}>
//               <Typography variant='subtitle2' sx={{ fontWeight: 'bold', mb: 1 }}>
//                 🔍 Control Details:
//               </Typography>
//               <Typography variant='body2' sx={{ mb: 0.5 }}>
//                 <strong>Key:</strong> {hoveredControl.key}
//               </Typography>
//               <Typography variant='body2' sx={{ mb: 0.5 }}>
//                 <strong>Type:</strong> {hoveredControl.type}
//               </Typography>
//               <Typography variant='body2' sx={{ mb: 0.5 }}>
//                 <strong>Label:</strong> {hoveredControl.label || 'N/A'}
//               </Typography>
//               {hoveredControl.required && (
//                 <Typography variant='body2' sx={{ mb: 0.5, color: 'warning.main' }}>
//                   <strong>Required:</strong> Yes
//                 </Typography>
//               )}
//               {hoveredControl.validation && (
//                 <Typography variant='body2' sx={{ mb: 0.5 }}>
//                   <strong>Validation:</strong> {JSON.stringify(hoveredControl.validation)}
//                 </Typography>
//               )}
//               <Typography variant='body2' sx={{ mt: 1, fontSize: '0.75rem', color: 'text.secondary' }}>
//                 Current Value: {JSON.stringify(formObject?.[hoveredControl.key]) || 'undefined'}
//               </Typography>
//             </Paper>
//           )} */}
//           </Box>
//         </PerfectScrollbar>
//       </Box>
//     </>
//   )
// })

// export default DevInspectorPanel
