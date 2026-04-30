import React, { useState } from 'react'
import { Popper, Box, Fade, Typography, Tooltip, Badge, Stack } from '@mui/material'
import IconButton from '@mui/material/IconButton'
import Icon from 'src/@core/components/icon'

import { useMetaData, useWindowManager } from 'src/s48/Admin/s48Hooks/appHooks'
import WindowManagerTaskItem from './WindowManagerTaskItem'

const taskbarItemStyle = {
  display: 'flex',
  alignItems: 'center',
  borderRadius: '2px',
  padding: '5px 10px',
  margin: '0 5px',
  cursor: 'pointer',
  color: '#fff',
  fontSize: '14px',
  position: 'relative'
}

const activeTaskbarItemStyle = {
  ...taskbarItemStyle,
  backgroundColor: '#666' // Different background for active windows
}

const taskbarCloseButtonStyle = {
  color: '#fff',
  background: 'transparent',
  border: 'none',
  cursor: 'pointer',
  padding: '0',
  display: 'flex',
  alignItems: 'center'
}

const taskbarButtonStyle = {
  background: 'none',
  border: 'none',
  color: '#fff',
  cursor: 'pointer',
  padding: '0',
  marginRight: '10px',
  fontSize: '14px',
  textAlign: 'left',
  flex: '1' // Allow the button to take up remaining space
}

const toolTipModifier = {
  modifiers: [
    {
      name: 'offset',
      options: {
        offset: [0, -8] // [skidding, distance]
      }
    },
    {
      name: 'preventOverflow',
      options: {
        boundary: 'window'
      }
    }
  ]
}

const WindowManagerTaskGroup = props => {
  const [anchorEl, setAnchorEl] = useState(null) // Anchor for the Popper
  const [buttonHelpText, setButtonHelpText] = useState('Group') // Tooltip text for the button

  const metaData = useMetaData(props.group.nameSpace)
  const { globalZIndex, minimizeGroupWindows, closeGroupWindows } = useWindowManager()

  const getGroupName = () => {
    return `${metaData?.taskBarTip ?? ''}`
  }

  const handleMouseEnter = event => {
    setAnchorEl(event.currentTarget) // Set the anchor element for the Popper
  }

  const handleMouseLeave = () => {
    setAnchorEl(null) // Hide the Popper
  }

  const handleMinimizeGroup = () => {
    console.log('handleMinimizeGroup clicked', props.group?.items)
    minimizeGroupWindows(props.group?.items)
  }

  const handleOpenGroup = () => {
    console.log('handleOpenGroup clicked', props.group?.items)
  }

  const handleCloseGroup = () => {
    console.log('handleCloseGroup clicked', props.group?.items)
    closeGroupWindows(props.group?.items)
  }

  const isOpen = Boolean(anchorEl)

  // Helper to reset help text
  const resetHelpText = () => setButtonHelpText('Group')

  return (
    <div
      style={activeTaskbarItemStyle}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={() => {
        handleMouseLeave()
        resetHelpText()
      }}
    >
      <Badge
        badgeContent={props.group?.items?.length.toString() ?? '0'}
        color={'primary'}
        sx={{ marginLeft: '10px', marginRight: '15px' }}
      />
      {metaData?.icon ? <Icon fontSize={15} icon={metaData.icon} style={{ marginRight: '6px' }} /> : null}
      <button
        style={taskbarButtonStyle}
        onClick={e => {
          e.stopPropagation()
        }}
      >
        {getGroupName()}
      </button>
      {/* Popper for Task Items */}
      <Popper
        open={isOpen}
        anchorEl={anchorEl}
        placement='top'
        transition
        style={{ zIndex: 900000000 }}
        modifiers={[
          {
            name: 'offset',
            options: {
              offset: [0, -3]
            }
          }
        ]}
      >
        {({ TransitionProps }) => (
          <Fade {...TransitionProps} timeout={200}>
            <Box
              sx={{
                zIndex: globalZIndex + 1000000,
                background: 'rgba(255, 255, 255, 0.8)',
                color: '#fff',
                borderRadius: '2px',
                minWidth: '180px',
                padding: '5px',
                maxHeight: '300px',
                overflowY: 'auto',
                boxShadow: '0px 0px 10px rgba(0, 0, 0, 0.5)',
                display: 'flex',
                flexDirection: 'column',
                gap: '5px',
                transform: 'translateY(-10px)',
                transition: 'transform 0.2s ease-out'
              }}
            >
              <Box sx={{ height: '20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Typography variant='caption' sx={{ marginLeft: '5px', textAlign: 'left', flex: 1 }}>
                  {buttonHelpText}
                </Typography>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: '2px' }}>
                  <IconButton
                    size='small'
                    onClick={handleOpenGroup}
                    onMouseEnter={() => setButtonHelpText('Open all')}
                    onMouseLeave={resetHelpText}
                  >
                    <Icon icon='bx:windows' fontSize={15} />
                  </IconButton>
                  <IconButton
                    size='small'
                    onClick={handleMinimizeGroup}
                    onMouseEnter={() => setButtonHelpText('Minimize all')}
                    onMouseLeave={resetHelpText}
                  >
                    <Icon icon='tabler:window-minimize' fontSize={15} />
                  </IconButton>
                  <IconButton
                    size='small'
                    onClick={handleCloseGroup}
                    onMouseEnter={() => setButtonHelpText('Close all')}
                    onMouseLeave={resetHelpText}
                  >
                    <Icon icon='codicon:close-all' fontSize={18} />
                  </IconButton>
                </Box>
              </Box>
              {props.group.items.map(win => (
                <WindowManagerTaskItem key={win.id} win={win} disableToolTip={true} />
              ))}
            </Box>
          </Fade>
        )}
      </Popper>
    </div>
  )
}

export default WindowManagerTaskGroup
