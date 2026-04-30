// Add this component to your WindowFrame.js or create a new file
import { useState, useEffect } from 'react'
import Box from '@mui/material/Box'

const WindowThumbnail = ({
  children,
  scale = 0.6,
  maxWidth = 1100,
  maxHeight = 500,
  onClick,
  allowInteraction,
  shadow
}) => {
  const [containerWidth, setContainerWidth] = useState(maxWidth) // Start with small width
  const [containerHeight, setContainerHeight] = useState(maxHeight) // Start with small height
  const [opacity, setOpacity] = useState(0.6) // Start semi-transparent

  // Trigger animation on mount
  useEffect(() => {
    // Small delay before starting animation
    const timer = setTimeout(() => {
      setContainerWidth(maxWidth) // Animate to full width
      setContainerHeight(maxHeight) // Animate to full height
      setOpacity(1) // Fade in to full opacity
    }, 50)

    return () => clearTimeout(timer)
  }, [maxWidth, maxHeight])

  return (
    <Box
      sx={{
        overflow: 'hidden',
        //border: '1px solid rgba(0,0,0,0.1)',
        borderRadius: '0px',
        cursor: allowInteraction ? 'auto' : 'pointer',
        width: `${containerWidth}px`,
        height: `${containerHeight}px`,
        position: 'relative',
        opacity: opacity,
        backgroundColor: 'primary.main',
        transition:
          'width 0.1s cubic-bezier(0.25, 0.46, 0.45, 0.94), height 0.1s cubic-bezier(0.25, 0.46, 0.45, 0.94), opacity 0.1s ease',

        '&:hover': {
          // Only show shadow on top, left, and right (not bottom)
          ...(shadow !== false && {
            boxShadow:
              '0 -8px 8px -8px rgba(0,0,0,0.4), 8px 0 8px -8px rgba(0,0,0,0.4), -8px 0 8px -8px rgba(0,0,0,0.4)'
          })
        }
      }}
      tabIndex={allowInteraction ? 0 : -1}
      // onClick={onClick}
    >
      <Box
        sx={{
          transform: `scale(${scale})`,
          transformOrigin: 'top left',
          width: `${100 / scale}%`,
          height: `${100 / scale}%`,
          pointerEvents: allowInteraction ? 'all' : 'none'
        }}
      >
        {children}
      </Box>
    </Box>
  )
}

export default WindowThumbnail
