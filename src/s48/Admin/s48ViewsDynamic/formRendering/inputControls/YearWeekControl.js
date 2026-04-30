import React, { useEffect, useState } from 'react'
import TextField from '@mui/material/TextField'
import MenuItem from '@mui/material/MenuItem'

export const YearWeekPicker = props => {
  const { value, name, onChange } = props
  const [options, setOptions] = useState([])

  useEffect(() => {
    const generateYearWeekOptions = () => {
      const currentDate = new Date()
      const currentYear = currentDate.getFullYear()
      const futureYears = 2
      let yearWeekOptions = []

      for (let year = currentYear; year <= currentYear + futureYears; year++) {
        for (let week = 1; week <= 52; week++) {
          const weekString = week < 10 ? `0${week}` : `${week}`
          yearWeekOptions.push({ label: `${year}-${weekString}`, value: `${year}-${weekString}` })
        }
      }
      return yearWeekOptions
    }

    setOptions(generateYearWeekOptions())
  }, [])

  return options ? (
    <TextField
      name={name}
      fullWidth
      select={true}
      variant='standard'
      label={'Year-Week'}
      value={value ?? ''}
      onChange={onChange}
      helperText='Enter or select a Year-Week (YYYY-WW)'
      InputProps={{
        inputProps: { pattern: '\\d{4}-\\d{2}' }
      }}
    >
      <MenuItem value='' disabled>
        {''}
      </MenuItem>
      {options &&
        options.map((option, index) => (
          <MenuItem key={index} value={option.value}>
            {option.label}
          </MenuItem>
        ))}
    </TextField>
  ) : null
}

export default YearWeekPicker
