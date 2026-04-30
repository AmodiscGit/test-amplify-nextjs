import React, { useEffect, useState } from 'react'
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs'
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider'
import FormControl from '@mui/material/FormControl'
import DatePicker from 'react-datepicker'
import TextField from '@mui/material/TextField'
import DatePickerWrapper from 'src/@core/styles/libs/react-datepicker'
import dayjs from 'dayjs'
import 'dayjs/locale/de'
import 'dayjs/locale/en-gb'

import CustomInput from './PickersCustomInput'
import { formatDateTemplate } from 'src/s48/Core/s48Utilities/timeUtils'

export const DatePickerSimple = props => {
  const { label, value, onChange, excludeDates, keyName, minDate, maxDate } = props
  const [selectedDate, setSelectedDate] = useState(null)
  const [dateRange, setDateRange] = useState({ min: null, max: null })
  const [excludeDatesFilter, setExcludeDatesFilter] = useState([])
  console.log('DatePickerSimple props', props)

  useEffect(() => {
    console.log('useEffect date value', value)
    if (value) {
      setSelectedDate(new Date(value))
    } else {
      setSelectedDate(null)
    }
  }, [value])

  useEffect(() => {
    let min = null
    let max = null
    try {
      min = new Date(minDate)
    } catch (error) {}
    try {
      max = new Date(maxDate)
    } catch (error) {}
    const range = { min, max }
    setDateRange(range)
  }, [minDate, maxDate])

  useEffect(() => {
    if (excludeDates) {
      const dates = excludeDates.map(d => new Date(d))
      setExcludeDatesFilter(dates)
    }
  }, [excludeDates])

  const onChangeDate = date => {
    console.log('Date change', { date: date }) //deal with all the formatting in the onChange in the calling component
    //const formatted = new Date(date).toLocaleDateString('en-GB')
    const formatted = new Date(date).toISOString().slice(0, 10)
    console.log('formatted', formatted)
    onChange(formatted)
  }

  const shouldDisableDate = date => {
    // Disable specific dates
    if (excludeDates) {
      return excludeDates.some(disabledDate => dayjs(disabledDate).isSame(date, 'day'))
    }
    return false
  }

  const hasError = () => {
    return false
  }

  return (
    <DatePickerWrapper
      style={hasError() ? { backgroundColor: '#FDC9C9 ', paddingLeft: '4px', paddingRight: '4px' } : {}}
    >
      <FormControl variant='standard'>
        <DatePicker
          autoComplete='off'
          variant='standard'
          selected={selectedDate}
          //filterDate={this.isWeekday} // Ensure you have isWeekday method defined or adjust accordingly
          onChange={onChangeDate}
          customInput={<CustomInput label={label} />}
          dateFormat='dd/MM/yyyy'
          minDate={dateRange?.min ?? dayjs()}
          maxDate={dateRange?.max || undefined}
          excludeDates={excludeDatesFilter}
        />
      </FormControl>
    </DatePickerWrapper>

    // <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale='en-gb'>
    //   <DatePicker
    //     label='Start date'
    //     minDate={minDate ?? dayjs()}
    //     onChange={onChangeDate}
    //     value={selectedDate}
    //     variant='standard'
    //     shouldDisableDate={shouldDisableDate}
    //     maxDate={maxDate || undefined}
    //   />
    // </LocalizationProvider>
  )
}

export default DatePickerSimple
