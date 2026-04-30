import React, { useEffect, useState, useRef } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import TextField from '@mui/material/TextField'
import { alpha, useTheme } from '@mui/material/styles'
import MenuItem from '@mui/material/MenuItem'
import InputLabel from '@mui/material/InputLabel'
import FormControl from '@mui/material/FormControl'
import Select from '@mui/material/Select'
import Popper from '@mui/material/Popper'
import Paper from '@mui/material/Paper'
import { set } from 'lodash'

const DEFAULT_MENU_ZINDEX = 2000000

export const CurrencyLookup = props => {
  const { value, name, onChange } = props
  const globalState = useSelector(state => state.global)
  const theme = useTheme()
  const [localZIndex, setLocalZIndex] = useState(theme.zIndex.modal)
  const [anchorEl, setAnchorEl] = useState(null)
  const [selectWidth, setSelectWidth] = useState(null)
  const [open, setOpen] = useState(false)

  const selectRef = useRef(null)

  useEffect(() => {
    if (globalState.windowsZIndex) {
      setLocalZIndex(globalState.windowsZIndex + 5)
    }
  }, [globalState.windowsZIndex])

  const options = [
    { label: 'EUR', value: 'EUR' },
    { label: 'GBP', value: 'GBP' },
    { label: 'CHF', value: 'CHF' },
    { label: 'NOK', value: 'NOK' },
    { label: 'SEK', value: 'SEK' },
    { label: 'DKK', value: 'DKK' },
    { label: 'PLN', value: 'PLN' },
    { label: 'CZK', value: 'CZK' },
    { label: 'HUF', value: 'HUF' },
    { label: 'RON', value: 'RON' },
    { label: 'BGN', value: 'BGN' },
    { label: 'RSD', value: 'RSD' }
  ]

  const handleChange = evt => {
    try {
      const selectedValue = evt.target.value
      onChange(evt)
      handleClose()
    } catch (error) {
      console.error('Error handling setting property', error.message)
    }
  }

  const handleClick = event => {
    if (selectRef.current) {
      const { width } = selectRef.current.getBoundingClientRect()
      setAnchorEl(event.currentTarget)
      setSelectWidth(width)
      setOpen(true)
    }
  }

  const handleClose = () => {
    setAnchorEl(null) // Reset anchor to close dropdown
    setOpen(false)
  }

  return options ? (
    <FormControl fullWidth>
      <InputLabel id={`curselect${name}`} sx={{ marginLeft: '-10px' }}>
        {`> `} {'Currency'}
      </InputLabel>
      <Select
        labelId={`selectlbl${name}`}
        name={name}
        ref={selectRef}
        variant='standard'
        value={value ?? 'GBP'}
        onClick={handleClick}
        onChange={handleChange}
        open={open}
      >
        {options.map((option, index) => (
          <MenuItem key={index} value={option.value}>
            {option.label}
          </MenuItem>
        ))}
      </Select>
      <Popper open={open} anchorEl={anchorEl} placement='bottom-start' style={{ zIndex: DEFAULT_MENU_ZINDEX }}>
        <Paper style={{ minWidth: selectWidth || 'auto' }}>
          {options.map((option, index) => (
            <MenuItem
              key={index}
              value={option.value}
              onClick={() => handleChange({ target: { value: option.value } })}
            >
              {option.label}
            </MenuItem>
          ))}
        </Paper>
      </Popper>
    </FormControl>
  ) : null
}

export default CurrencyLookup
