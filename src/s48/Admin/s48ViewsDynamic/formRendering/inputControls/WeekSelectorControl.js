import { useState, useEffect, useRef } from 'react'
import { Select, MenuItem } from '@mui/material'

const WeekSelectorControl = props => {
  const { setWeek } = props // Prop to set the selected week
  const [weekSelectValue, setWeekSelectValue] = useState(props?.defaultWeek ?? 0) // Default to "This Week"
  const [backwardCount, setBackwardCount] = useState(2) // Number of past weeks to show
  const [forwardCount, setForwardCount] = useState(2) // Number of future weeks to show
  const isFirstLoad = useRef(true) // Track if it's the first load

  // Set the default week on first load
  useEffect(() => {
    if (isFirstLoad.current) {
      isFirstLoad.current = false
      const defaultWeek = getWeek(weekSelectValue).split(' ')[0]
      setWeek(defaultWeek) // Call `setWeek` only on the first load
    }
  }, []) // Empty dependency array ensures this runs only once

  // Handle week selection changes
  const handleWeekChange = event => {
    const value = event.target.value
    if (value === 'more') {
      setForwardCount(prev => prev + 4) // Show 4 more future weeks
      return
    }
    if (value === 'less') {
      setBackwardCount(prev => prev + 4) // Show 4 more past weeks
      return
    }
    if (weekSelectValue !== value) {
      setWeekSelectValue(value) // Set the selected week
      const selectedWeek = getWeek(value).split(' ')[0] // Extract the "YYYY-WW" format
      setWeek(selectedWeek) // Call the setWeek prop with the selected week
    }
  }

  // Get the ISO week number for a given date
  const getISOWeek = date => {
    const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()))
    const dayNum = d.getUTCDay() || 7
    d.setUTCDate(d.getUTCDate() + 4 - dayNum)
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1))
    const weekNo = Math.ceil(((d - yearStart) / 86400000 + 1) / 7)
    return weekNo < 10 ? `0${weekNo}` : weekNo
  }

  // Get the start date of the week in DD/MM format
  const getWeekStartDate = weekOffset => {
    const date = new Date()
    date.setDate(date.getDate() + weekOffset * 7)
    const dayNum = date.getDay() || 7 // Get the day of the week (1 = Monday, 7 = Sunday)
    date.setDate(date.getDate() - (dayNum - 1)) // Adjust to the Monday of the week
    const day = date.getDate().toString().padStart(2, '0')
    const month = (date.getMonth() + 1).toString().padStart(2, '0')
    return `${day}/${month}`
  }

  // Get the year-week string with the start date for a given week offset
  const getWeek = weekOffset => {
    const date = new Date()
    date.setDate(date.getDate() + weekOffset * 7)
    const year = date.getFullYear()
    const week = getISOWeek(date)
    const startDate = getWeekStartDate(weekOffset)
    return `${year}-${week} (${startDate})`
  }

  // Generate options for past weeks (-backwardCount through -1)
  const negativeOptions = Array.from({ length: backwardCount }, (_, index) => {
    const offset = -(backwardCount - index)
    return (
      <MenuItem
        key={`neg-${offset}`}
        value={offset}
        sx={{ backgroundColor: 'grey.200' }} // Grey background for past weeks
      >
        {getWeek(offset)}
      </MenuItem>
    )
  })

  // Generate options for future weeks starting from week offset 2 up to forwardCount + 1
  const forwardOptions = Array.from({ length: forwardCount }, (_, index) => {
    const weekOffset = index + 2
    return (
      <MenuItem
        key={`pos-${weekOffset}`}
        value={weekOffset}
        sx={{ backgroundColor: 'lightblue' }} // Light blue background for future weeks
      >
        {getWeek(weekOffset)}
      </MenuItem>
    )
  })

  return (
    <Select
      sx={{ marginLeft: '30px', marginTop: '5px', width: '180px' }}
      value={weekSelectValue}
      variant='standard'
      onChange={handleWeekChange}
      MenuProps={{
        PaperProps: {
          style: {
            maxHeight: 300 // Limit the height of the dropdown menu
          }
        }
      }}
    >
      <MenuItem
        sx={{ backgroundColor: 'grey.300' }}
        value='less'
        onClick={event => {
          event.stopPropagation() // Prevent the menu from closing
          setBackwardCount(prev => prev + 4) // Show 4 more past weeks
        }}
      >
        Show more...
      </MenuItem>
      {negativeOptions}
      <MenuItem value={0}>This Week</MenuItem>
      <MenuItem value={1}>Next Week</MenuItem>
      {forwardOptions}
      <MenuItem
        sx={{ backgroundColor: 'grey.300' }}
        value='more'
        onClick={event => {
          event.stopPropagation() // Prevent the menu from closing
          setForwardCount(prev => prev + 4) // Show 4 more future weeks
        }}
      >
        Show more...
      </MenuItem>
    </Select>
  )
}

export default WeekSelectorControl
