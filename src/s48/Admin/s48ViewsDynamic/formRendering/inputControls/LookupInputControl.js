import React from 'react'
import TextField from '@mui/material/TextField'
import MenuItem from '@mui/material/MenuItem'
import inputBase from '../hocs/InputHOC'
import InputLabel from '@mui/material/InputLabel'
import FormControl from '@mui/material/FormControl'
import Select from '@mui/material/Select'
import Popper from '@mui/material/Popper'
import Paper from '@mui/material/Paper'

// Define a reasonable default zIndex value
const DEFAULT_MENU_ZINDEX = 2000000 // Adjust as needed

class LookupInputControl extends React.PureComponent {
  constructor(props) {
    super(props)
    this.selectRef = React.createRef()
    this.state = {
      anchorEl: null,
      selectWidth: null // State to hold the width of the Select component
    }
  }

  componentDidMount() {
    document.addEventListener('mousedown', this.handleClickOutside)
  }

  componentWillUnmount() {
    document.removeEventListener('mousedown', this.handleClickOutside)
  }

  handleClick = event => {
    if (this.selectRef.current) {
      const { width } = this.selectRef.current.getBoundingClientRect()
      this.setState({ anchorEl: event.currentTarget, selectWidth: width }) // Set the anchor element and select width
    }
  }

  handleClose = () => {
    this.setState({ anchorEl: null }) // Reset anchor to close dropdown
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

  render() {
    const { formObject, label, value, prop, setProperty, isDisabled, hasError, errorStyle, canUpdate } = this.props

    const { anchorEl, selectWidth } = this.state
    const open = Boolean(anchorEl)

    const handleChange = evt => {
      try {
        console.log('handleChange', evt)
        const selectedValue = evt.target.value
        // Find the selected option for context
        const selectedOption = (prop?.lookup?.options || []).find(o => o.value === selectedValue)

        const ctx = {
          __transformContext: { option: selectedOption, selected: selectedOption, label: selectedOption?.label }
        }
        setProperty(prop.key, selectedValue, { ...prop, ...ctx })
        this.handleClose() // Close the dropdown after a selection is made
      } catch (error) {
        console.error('Error handling setting property', error.message)
      }
    }

    return prop?.lookup?.options ? (
      <FormControl fullWidth>
        <InputLabel id={`selectlbl${prop.key}`} sx={{ marginLeft: '-10px', marginTop: '8px' }}>
          {label ?? prop.key}
        </InputLabel>
        <Select
          labelId={`selectlbl${prop.key}`}
          name={prop.key}
          ref={this.selectRef} // Attach the ref to the Select component
          error={hasError() === true}
          variant='standard'
          value={formObject[prop.key] ?? ''}
          onClick={this.handleClick} // Handle click to determine anchor element
          onChange={handleChange}
          open={open}
        >
          {prop?.lookup?.options.map((option, index) => (
            <MenuItem key={index} value={option.value}>
              {option.label}
            </MenuItem>
          ))}
        </Select>
        <Popper
          open={open}
          anchorEl={anchorEl}
          placement='bottom-start'
          style={{ zIndex: DEFAULT_MENU_ZINDEX }} // Ensure it's above other elements
          ref={node => {
            this.popperRef = node
          }} // Capture reference to the Popper component
        >
          <Paper
            style={{
              minWidth: selectWidth || 'auto', // Set the minWidth to match the Select width
              maxHeight: '200px', // Limit the height of the dropdown
              overflowY: 'auto' // Enable scrolling for long lists
            }}
          >
            {prop?.lookup?.options.map((option, index) => (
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
}

export default inputBase(LookupInputControl)
