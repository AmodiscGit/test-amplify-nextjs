import React, { useEffect, useState } from 'react'
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs'
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider'
import { DatePicker } from '@mui/x-date-pickers/DatePicker'
import dayjs from 'dayjs'
import 'dayjs/locale/de'
import 'dayjs/locale/en-gb'

export const DatePickerSimple = props => {
  const { value, onChange, excludeDates, keyName, minDate, maxDate } = props
  const [selectedDate, setSelectedDate] = useState(null)
  console.log('DatePickerSimple props', props)

  useEffect(() => {
    console.log('useEffect date value', value)
    if (value) {
      const dayvalue = dayjs(value)
      setSelectedDate(dayvalue)
    }
  }, [value])

  const onChangeDate = date => {
    console.log('Date change', { date: date }) //deal with all the formatting in the onChange in the calling component
    const dateObj = new Date(date)
    console.log('dateObj', dateObj)
    //onChange(date)
  }

  const shouldDisableDate = date => {
    // Disable specific dates
    if (excludeDates) {
      return excludeDates.some(disabledDate => dayjs(disabledDate).isSame(date, 'day'))
    }
    return false
  }

  return (
    <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale='en-gb'>
      <DatePicker
        label='Start date'
        minDate={minDate ?? dayjs()}
        onChange={onChangeDate}
        value={selectedDate}
        variant='standard'
        shouldDisableDate={shouldDisableDate}
        maxDate={maxDate || undefined}
      />
    </LocalizationProvider>
  )
}

export default DatePickerSimple
