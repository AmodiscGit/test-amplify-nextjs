// useWindowStyles.js
import { useMemo } from 'react'
import { alpha, useTheme } from '@mui/material/styles'
import { height } from '@mui/system'

/**
 * Custom hook to generate memoized styles for the window component.
 *
 * @param {Object} params - Parameters for generating styles.
 * @param {boolean} params.isMinimized - Determines if the window is minimized.
 * @param {number} params.defaultWidth - The default width of the window.
 * @param {number} params.defaultHeight - The default height of the window.
 * @param {string} params.barColor - The background color of the window header.
 * * @param {string} params.infoColor - The background color of the window header.
 * @param {number} [params.localZIndex=0] - The base z-index for the resize handle.
 * @returns {Object} - An object containing memoized style objects.
 */

const useWindowStyles = ({
  isPanelMode,
  isFocused,
  isMinimized,
  barColor,
  localZIndex = 0 // Default value if not provided
}) => {
  const theme = useTheme() // moved inside the hook
  const bgcolor = useMemo(() => alpha(theme.palette.primary.light, 0.2), [theme])

  const windowWrapperStyle = useMemo(
    () => ({
      position: 'absolute',
      display: isMinimized ? 'none' : 'block',
      zIndex: localZIndex ?? 0,
      border: '1px solid #ccc',
      background: '#fff',
      boxShadow: isPanelMode ? 'none' : isFocused ? '0 18px 18px rgba(0,0,0,0.5)' : '0 5px 5px rgba(0,0,0,0.3)',
      display: 'flex',
      flexDirection: 'column'
    }),
    [isMinimized, localZIndex, isFocused, isPanelMode]
  )

  const windowHeaderStyle = useMemo(
    () => ({
      backgroundColor: barColor ?? 'black'
    }),
    [barColor]
  )

  const windowButtonAreaStyle = useMemo(
    () => ({
      //backgroundColor: bgcolor,
      height: '38px',
      padding: '3px 10px 3px 3px',
      //cursor: 'move',
      display: 'flex',
      justifyContent: 'flex-end',
      alignItems: 'center',
      flexShrink: 0
      //transition: 'background-color 0.3s ease' // Optional: Smooth transition
    }),
    []
  )

  const windowMessageAreaStyle = useMemo(
    () => ({
      backgroundColor: bgcolor,
      height: '45px',
      padding: '0px'
      //transition: 'background-color 0.3s ease' // Optional: Smooth transition
    }),
    []
  )

  const windowDebugStyle = useMemo(
    () => ({
      backgroundColor: 'red',
      height: '30px',
      padding: '3px 3px 3px 30px'
      //transition: 'background-color 0.3s ease' // Optional: Smooth transition
    }),
    []
  )

  const windowInfoStyle = useMemo(
    () => ({
      display: 'flex',
      alignItems: 'left',
      justifyContent: 'left',
      color: 'white',
      height: '38px',
      padding: '4px 3px 3px 10px',
      transition: 'background-color 2s ease' // Optional: Smooth transition
    }),
    []
  )

  const windowWorkflowInfoStyle = useMemo(
    () => ({
      backgroundColor: bgcolor,
      height: '30px',
      padding: '3px 3px 3px 5px',
      transition: 'background-color 2s ease' // Optional: Smooth transition
    }),
    []
  )

  const windowContentStyle = useMemo(
    () => ({
      height: '100%',
      width: '100%',
      // overflow: 'hidden',
      flexGrow: 1,
      //backgroundColor: 'blue',
      padding: '5px 5px 5px 5px',
      backgroundColor: bgcolor // Ensure content background is fully opaque
    }),
    []
  )

  const resizeHandleStyle = useMemo(
    () => ({
      position: 'absolute',
      width: '16px',
      height: '16px',
      bottom: '0',
      right: '0',
      background: '#ccc',
      cursor: 'se-resize',
      zIndex: localZIndex + 1 // Ensure resize handle is always in front
    }),
    [localZIndex]
  )

  const overlayStyles = {
    position: 'absolute', // Changed from 'fixed' to 'absolute'
    top: '5px',
    left: 0,
    width: '100%',
    height: '100%',
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    zIndex: 1000, // Adjust as needed relative to content within the window
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'flex-start',
    transition: 'all 1s ease' // Added CSS transition with ease timing
  }

  const resizeHandleStyles = {
    se: {
      position: 'absolute',

      bottom: 0,
      right: 0,
      width: '10px',
      height: '10px',
      cursor: 'nwse-resize',
      zIndex: 100
    },
    e: {
      position: 'absolute',

      top: 0,
      right: 0,
      width: '10px',
      height: '100%',
      cursor: 'ew-resize',
      zIndex: 100
    },
    s: {
      position: 'absolute',
      bottom: 0,
      left: 0,
      width: '100%',
      height: '10px',
      cursor: 'ns-resize',
      zIndex: 100
    },
    w: {
      position: 'absolute',
      top: 0,
      left: 0,
      width: '10px',
      height: '100%',
      cursor: 'ew-resize',
      zIndex: 100,
      right: 'auto' // Add this line
    },
    sw: {
      position: 'absolute',
      bottom: 0,
      left: 0,
      width: '10px',
      height: '10px',
      cursor: 'sw-resize',
      zIndex: 100
    }
  }

  return {
    windowWrapperStyle,
    windowHeaderStyle,
    windowButtonAreaStyle,
    windowMessageAreaStyle,
    windowInfoStyle,
    windowWorkflowInfoStyle,
    windowDebugStyle,
    windowContentStyle,
    resizeHandleStyle,
    resizeHandleStyles,
    overlayStyles
  }
}

export default useWindowStyles
