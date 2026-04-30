import React from 'react'
import FormControl from '@mui/material/FormControl'
import InputLabel from '@mui/material/InputLabel'
import Select from '@mui/material/Select'
import MenuItem from '@mui/material/MenuItem'
import Popper from '@mui/material/Popper'
import Paper from '@mui/material/Paper'
import inputBase from '../hocs/InputHOC' // Assuming you have an Input Higher-Order Component

// Define a reasonable default zIndex value
const DEFAULT_MENU_ZINDEX = 2000000 // Adjust as needed

class LookupWeekControl extends React.PureComponent {
  constructor(props) {
    super(props)
    this.selectRef = React.createRef()
    this.state = {
      anchorEl: null,
      selectWidth: null,
      weeks: [] // State to hold the list of weeks
    }
  }

  componentDidMount() {
    document.addEventListener('mousedown', this.handleClickOutside)
    const weeks = this.generateWeeks()
    this.setState({ weeks })
  }

  componentWillUnmount() {
    document.removeEventListener('mousedown', this.handleClickOutside)
  }

  handleClick = event => {
    if (this.selectRef.current) {
      const { width } = this.selectRef.current.getBoundingClientRect()
      this.setState({ anchorEl: event.currentTarget, selectWidth: width })
    }
  }

  handleClose = () => {
    this.setState({ anchorEl: null })
  }

  handleClickOutside = event => {
    if (
      this.selectRef.current &&
      !this.selectRef.current.contains(event.target) &&
      this.popperRef &&
      !this.popperRef.contains(event.target)
    ) {
      this.handleClose()
    }
  }

  handleChange = evt => {
    try {
      const selectedValue = evt.target.value
      const { prop, setProperty } = this.props
      setProperty(prop.key, selectedValue, prop)
      this.handleClose()
    } catch (error) {
      console.error('Error handling setting property', error.message)
    }
  }

  // Function to get ISO week number
  getWeekNumber = d => {
    const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))
    const dayNum = date.getUTCDay() || 7
    date.setUTCDate(date.getUTCDate() + 4 - dayNum)
    const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1))
    const weekNo = Math.ceil(((date - yearStart) / 86400000 + 1) / 7)
    return [date.getUTCFullYear(), weekNo]
  }

  // Function to generate weeks starting from last week for 2 years
  generateWeeks = () => {
    const weeks = []
    const today = new Date()
    const lastWeekDate = new Date(today)
    lastWeekDate.setDate(today.getDate() - 7)
    const currentDate = new Date(lastWeekDate)
    const numberOfWeeks = 104 // 2 years

    for (let i = 0; i < numberOfWeeks; i++) {
      const [year, week] = this.getWeekNumber(currentDate)
      const weekStr = String(week).padStart(2, '0')
      const weekLabel = `${year}-${weekStr}`
      weeks.push({ value: weekLabel, label: weekLabel })

      // Add one week
      currentDate.setDate(currentDate.getDate() + 7)
    }
    return weeks
  }

  render() {
    const { formObject, prop, isDisabled, hasError, errorStyle, canUpdate, label } = this.props
    const { anchorEl, selectWidth, weeks } = this.state
    const open = Boolean(anchorEl)

    return weeks.length > 0 ? (
      <FormControl fullWidth>
        <InputLabel id={`selectlbl${prop.key}`} sx={{ marginLeft: '-10px' }}>
          {`> `} {label ?? prop.label ?? prop.key}
        </InputLabel>
        <Select
          labelId={`selectlbl${prop.key}`}
          name={prop.key}
          ref={this.selectRef}
          error={hasError() === true}
          variant='standard'
          value={formObject[prop.key] ?? ''}
          onClick={this.handleClick}
          onChange={this.handleChange}
          open={open}
        >
          {weeks.map((option, index) => (
            <MenuItem key={index} value={option.value}>
              {option.label}
            </MenuItem>
          ))}
        </Select>
        <Popper
          open={open}
          anchorEl={anchorEl}
          placement='bottom-start'
          style={{ zIndex: DEFAULT_MENU_ZINDEX }}
          ref={node => {
            this.popperRef = node
          }}
        >
          <Paper
            style={{
              minWidth: selectWidth || 'auto'
            }}
          >
            {weeks.map((option, index) => (
              <MenuItem
                key={index}
                value={option.value}
                onClick={() => this.handleChange({ target: { value: option.value } })}
              >
                {option.label}
              </MenuItem>
            ))}
          </Paper>
        </Popper>
      </FormControl>
    ) : null
  }
}

export default inputBase(LookupWeekControl)
