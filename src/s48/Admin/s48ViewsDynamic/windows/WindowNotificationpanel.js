// SlidingPanel.jsx

import React from 'react'
import { Slide, Box } from '@mui/material'

const WindowNotificationPanel = ({ isVisible, height = 300, children, color = 'rgba(0, 0, 0, 0.5)' }) => {
  const bounceEasing = 'cubic-bezier(0.68, -0.55, 0.27, 1.55)'
  return (
    <Slide
      direction='up'
      in={isVisible}
      mountOnEnter
      unmountOnExit
      timeout={{ enter: 600, exit: 300 }} // Adjust timeouts as needed
      easing={{
        enter: bounceEasing,
        exit: 'cubic-bezier(0.4, 0, 0.2, 1)' // Default exit easing
      }}
    >
      <Box
        sx={{
          position: 'absolute', // Change from 'fixed' to 'absolute'
          bottom: 0,
          left: 0,
          width: '100%',
          height,
          backgroundColor: color, // Semi-opaque background
          overflowY: 'auto',
          zIndex: 1000 // Adjust as needed, but should be less than the draggable window's z-index
        }}
      >
        {children}
      </Box>
    </Slide>
  )
}

export default WindowNotificationPanel
