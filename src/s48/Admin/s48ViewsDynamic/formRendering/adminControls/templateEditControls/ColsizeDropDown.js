import React, { useState, useRef } from 'react'
import { TextField, MenuItem, Popper, Paper, MenuList } from '@mui/material'

const controlOptions = [
  { label: '1', value: '1' },
  { label: '2', value: '2' },
  { label: '3 (25%)', value: '3' },
  { label: '4', value: '4' },
  { label: '5', value: '5' },
  { label: '6 (50%)', value: '6' },
  { label: '7', value: '7' },
  { label: '8', value: '8' },
  { label: '9', value: '9' },
  { label: '10 (75%)', value: '10' },
  { label: '11', value: '11' },
  { label: '12', value: '12' }
]

const DEFAULT_MENU_ZINDEX = 2000000

const ColsizeDropDown = ({ value = '', onSelect }) => {
  const [selectedColSize, setSelectedColSize] = useState(value)
  const [anchorEl, setAnchorEl] = useState(null)
  const selectRef = useRef(null)

  const handleClick = event => {
    setAnchorEl(anchorEl ? null : event.currentTarget)
  }

  const handleClose = () => {
    setAnchorEl(null)
  }

  const handleSelect = value => {
    setSelectedColSize(value)
    onSelect?.(value)
    handleClose()
  }

  const open = Boolean(anchorEl)

  return (
    <>
      <TextField
        ref={selectRef}
        label='Column size'
        value={selectedColSize}
        variant='standard'
        onClick={handleClick}
        fullWidth
        InputProps={{ readOnly: true }}
      />
      <Popper
        open={open}
        anchorEl={anchorEl}
        placement='bottom-start'
        style={{ zIndex: DEFAULT_MENU_ZINDEX }}
        disablePortal
      >
        <Paper>
          <MenuList>
            {controlOptions.map(option => (
              <MenuItem key={option.value} value={option.value} onClick={() => handleSelect(option.value)}>
                {option.label}
              </MenuItem>
            ))}
          </MenuList>
        </Paper>
      </Popper>
    </>
  )
}

export default ColsizeDropDown
