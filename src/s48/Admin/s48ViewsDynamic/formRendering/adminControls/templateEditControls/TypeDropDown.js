import React, { useState, useRef, useEffect } from 'react'
import { TextField, MenuItem, Popper, Paper, MenuList } from '@mui/material'

const controlOptions = [
  { label: 'String Input', value: 'STR' },
  { label: 'Number Input', value: 'NUM' },
  { label: 'Lookup Input', value: 'LOOKUP' },
  { label: 'Checkbox Input', value: 'BOOL' },
  { label: 'Date Picker', value: 'DATEPICK' },
  { label: 'JSON Input', value: 'JSON' },
  { label: 'Tabs', value: 'TABS' },
  { label: 'Row', value: 'ROW' },
  { label: 'Card', value: 'CARD' },
  { label: 'Accordion', value: 'ACCORDION' },
  { label: 'Alert', value: 'ALERT' },
  { label: 'Divider', value: 'DIVIDER' },
  { label: 'Typography', value: 'TYPO' },
  { label: 'Space', value: 'SPACE' },
  { label: 'URL Display', value: 'URLDISP' },
  { label: 'Calculation Simple', value: 'CALCSIMPLE' },
  { label: 'Custom Template', value: 'CUSTOM' }
]

const DEFAULT_MENU_ZINDEX = 2000000

const TypeDropDown = ({ value = '', onSelect }) => {
  const [selectedType, setSelectedType] = useState(value)
  const [anchorEl, setAnchorEl] = useState(null)
  const selectRef = useRef(null)

  useEffect(() => {
    setSelectedType(value)
  }, [value])

  const handleClick = event => {
    setAnchorEl(anchorEl ? null : event.currentTarget)
  }

  const handleClose = () => {
    setAnchorEl(null)
  }

  const handleSelect = value => {
    setSelectedType(value)
    onSelect(value)
    handleClose()
  }

  const open = Boolean(anchorEl)

  return (
    <>
      <TextField
        ref={selectRef}
        label='Control Type'
        value={selectedType}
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

export default TypeDropDown
