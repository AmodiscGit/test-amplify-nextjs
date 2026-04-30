// DoubleClickableArea.js
import React from 'react'

import PropTypes from 'prop-types'
import { Box, Tooltip } from '@mui/material' // Using Material-UI for styling (optional)
import { useWindowManager } from 'src/s48/Admin/s48Hooks/appHooks'

const DoubleClickableArea = ({}) => {
  const { minimizeAllWindows } = useWindowManager()

  const handleDoubleClick = () => {
    console.log('doub click area')
    minimizeAllWindows()
  }

  return (
    <Box
      sx={{
        width: '100%',
        height: '100%',
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
        // Optional: Visual feedback
        // '&:hover': {
        //   backgroundColor: '#f9f9f9'
        // }
      }}
    >
      {/* Optional: Add an icon or message */}
    </Box>
  )
}

DoubleClickableArea.propTypes = {
  onDoubleClick: PropTypes.func
}

DoubleClickableArea.defaultProps = {
  onDoubleClick: () => {
    alert('Double-click detected!')
  }
}

export default DoubleClickableArea
