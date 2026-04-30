import React, { useEffect, useState, useRef } from 'react'
import { useSelector } from 'react-redux'
import { useTheme } from '@mui/material/styles'
import MenuItem from '@mui/material/MenuItem'
import InputLabel from '@mui/material/InputLabel'
import FormControl from '@mui/material/FormControl'
import Select from '@mui/material/Select'
import Popper from '@mui/material/Popper'
import Paper from '@mui/material/Paper'

const DEFAULT_MENU_ZINDEX = 2000000

export const YearWeekPicker = props => {
  const { value, name, onChange, disabledValues } = props
  console.log('YearWeekPicker props', props)
  const globalState = useSelector(state => state.global)
  const theme = useTheme()
  const [localZIndex, setLocalZIndex] = useState(theme.zIndex.modal)
  const [anchorEl, setAnchorEl] = useState(null)
  const [selectWidth, setSelectWidth] = useState(null)
  const [open, setOpen] = useState(false)
  const [weeks, setWeeks] = useState([])

  const selectRef = useRef(null)

  useEffect(() => {
    if (globalState.windowsZIndex) {
      setLocalZIndex(globalState.windowsZIndex + 5)
    }
  }, [globalState.windowsZIndex])

  // Generate weeks on component mount
  useEffect(() => {
    const generatedWeeks = generateWeeks()
    setWeeks(generatedWeeks)
  }, [])

  const handleChange = evt => {
    try {
      console.log('YearWeekPicker handleChange', evt)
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

  // Function to get ISO week number and first day of the week
  const getWeekNumberAndStartDate = d => {
    // Clone date to avoid mutating the original
    const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))
    // ISO week date weeks start on Monday
    // so correct the day number
    const dayNum = date.getUTCDay() || 7
    // Set the date to the Monday of the current week
    date.setUTCDate(date.getUTCDate() + 1 - dayNum)
    const weekStartDate = new Date(date)
    // Get week number
    date.setUTCDate(date.getUTCDate() + 3) // Move to Thursday
    const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1))
    const weekNo = Math.floor(((date - yearStart) / 86400000 + 1) / 7) + 1
    return [date.getUTCFullYear(), weekNo, weekStartDate]
  }

  // Function to generate weeks starting from last week for 2 years
  const generateWeeks = () => {
    const weeks = []
    const today = new Date()
    const lastWeekDate = new Date(today)
    lastWeekDate.setDate(today.getDate() - 7)
    const currentDate = new Date(lastWeekDate)
    const numberOfWeeks = 208 // 4 years

    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

    for (let i = 0; i < numberOfWeeks; i++) {
      const [year, week, weekStartDate] = getWeekNumberAndStartDate(currentDate)
      const weekStr = String(week).padStart(2, '0')
      const weekLabel = `${year}-${weekStr}`
      const day = String(weekStartDate.getUTCDate()).padStart(2, '0')
      const month = monthNames[weekStartDate.getUTCMonth()] // Get month name
      const dateLabel = `${day}/${month}`
      const label = `${weekLabel} (${dateLabel})`

      weeks.push({ value: weekLabel, label })

      // Add one week
      currentDate.setDate(currentDate.getDate() + 7)
    }
    return weeks
  }

  // Limit the height of the Popper and enable scrolling
  const ITEM_HEIGHT = 48
  const MAX_ITEMS_DISPLAYED = 6 // Adjust this number as needed
  const popperHeight = ITEM_HEIGHT * MAX_ITEMS_DISPLAYED

  return weeks.length > 0 ? (
    <FormControl fullWidth>
      <InputLabel id={`weekselect${name}`} sx={{ marginLeft: '-10px' }}>
        {`> `} {'Select Week'}
      </InputLabel>
      <Select
        labelId={`selectlbl${name}`}
        name={name}
        ref={selectRef}
        variant='standard'
        value={value ?? ''}
        onClick={handleClick}
        onChange={handleChange}
        open={open}
        MenuProps={{ style: { display: 'none' } }} // Hide the default menu
        renderValue={selected => {
          const selectedOption = weeks.find(option => option.value === selected)
          return selectedOption ? selectedOption.label : 'Select Week'
        }}
      >
        {/* Empty MenuItems to satisfy Select component */}
        {weeks.map((option, index) => (
          <MenuItem
            key={index}
            value={option.value}
            disabled={Array.isArray(disabledValues) && disabledValues.includes(option.value)}
          />
        ))}
      </Select>
      <Popper open={open} anchorEl={anchorEl} placement='bottom-start' style={{ zIndex: localZIndex }}>
        <Paper
          style={{
            minWidth: selectWidth || 'auto',
            maxHeight: popperHeight,
            overflowY: 'auto'
          }}
        >
          {weeks.map((option, index) => {
            const isDisabled = Array.isArray(disabledValues) && disabledValues.includes(option.value)
            return (
              <MenuItem
                key={index}
                value={option.value}
                disabled={isDisabled}
                onClick={() => !isDisabled && handleChange({ target: { name, value: option.value } })}
              >
                {option.label}
              </MenuItem>
            )
          })}
        </Paper>
      </Popper>
    </FormControl>
  ) : null
}

export default YearWeekPicker
