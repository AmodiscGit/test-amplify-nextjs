import React from 'react'
import FormControl from '@mui/material/FormControl'
import DatePicker from 'react-datepicker'
import TextField from '@mui/material/TextField'
import Popper from '@mui/material/Popper'
import Paper from '@mui/material/Paper'
import { formatDateTemplate } from 'src/s48/Core/s48Utilities/timeUtils'
import CustomInput from './PickersCustomInput'
import DatePickerWrapper from 'src/@core/styles/libs/react-datepicker'
import inputBase from '../hocs/InputHOC'

// Define a reasonable default zIndex value
const DEFAULT_CALENDAR_ZINDEX = 2000000 // Adjust as needed

class DatePickerInputControl extends React.Component {
  constructor(props) {
    super(props)
    this.inputRef = React.createRef()
    this.state = {
      anchorEl: null,
      isOpen: false
    }
  }

  componentDidMount() {
    document.addEventListener('mousedown', this.handleClickOutside)
  }

  componentWillUnmount() {
    document.removeEventListener('mousedown', this.handleClickOutside)
  }

  handleClick = event => {
    if (this.inputRef.current && !this.props.isDisabled) {
      this.setState({
        anchorEl: this.inputRef.current,
        isOpen: true
      })
    }
  }

  handleClose = () => {
    this.setState({
      anchorEl: null,
      isOpen: false
    })
  }

  handleClickOutside = event => {
    if (
      this.inputRef.current &&
      !this.inputRef.current.contains(event.target) &&
      this.popperRef &&
      !this.popperRef.contains(event.target)
    ) {
      this.handleClose()
    }
  }
  getValueAsDate = () => {
    const { value } = this.props
    if (!value) return null // Return null if value is falsy

    const date = new Date(value)
    // Check if date is Invalid Date
    return isNaN(date) ? null : date
  }

  setSelectedDate = date => {
    const { prop, setProperty } = this.props
    // Assuming setProperty is a function provided via props to update the date
    setProperty(prop.key, date, prop)
    this.handleClose() // Close the calendar after a date is selected
  }

  render() {
    const { label, prop, isDisabled, hasError, errorStyle, canUpdate } = this.props
    const { anchorEl, isOpen } = this.state

    const selectedDate = this.getValueAsDate()

    if (canUpdate !== true) {
      return (
        <TextField
          fullWidth
          label={label}
          name={prop.key}
          variant='standard'
          inputProps={{ readOnly: true }}
          key={`dp-${prop.key}`}
          value={selectedDate ? formatDateTemplate(selectedDate, 'dd - DD mm YY') : ''}
          helperText={prop?.helpertext}
        />
      )
    } else {
      return (
        <>
          <TextField
            ref={this.inputRef}
            fullWidth
            label={label}
            name={prop.key}
            variant='standard'
            error={hasError() === true}
            onClick={this.handleClick}
            value={selectedDate ? formatDateTemplate(selectedDate, 'dd - DD mm YY') : ''}
            helperText={prop?.helpertext}
            inputProps={{ readOnly: true }}
            style={hasError() ? { backgroundColor: '#FDC9C9', paddingLeft: '4px', paddingRight: '4px' } : {}}
          />
          <Popper
            open={isOpen}
            anchorEl={anchorEl}
            placement='bottom-start'
            style={{ zIndex: DEFAULT_CALENDAR_ZINDEX }}
            ref={node => {
              this.popperRef = node
            }}
          >
            <Paper>
              <DatePickerWrapper>
                <DatePicker
                  autoComplete='off'
                  inline
                  selected={selectedDate}
                  filterDate={this.isWeekday}
                  onChange={this.setSelectedDate}
                  dateFormat='dd/MM/yyyy'
                />
              </DatePickerWrapper>
            </Paper>
          </Popper>
        </>
      )
    }
  }
}

export default inputBase(DatePickerInputControl)
