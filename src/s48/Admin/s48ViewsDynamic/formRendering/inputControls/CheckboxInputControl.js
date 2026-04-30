import React from 'react'
import Typography from '@mui/material/Typography'
import FormControlLabel from '@mui/material/FormControlLabel'
import Checkbox from '@mui/material/Checkbox'
import inputBase from '../hocs/InputHOC'

class CheckboxInputControl extends React.PureComponent {
  constructor(props) {
    super(props)
    this.state = {
      isChecked: this.getBooleanValue(props.value) ?? this.getBooleanValue(props?.prop?.defaultValue) ?? false,
      validationMessage: '',
      isHovered: false,
      anchorEl: null
    }

    this.enterTimer = null
  }

  componentDidMount() {
    this.validate()
  }

  componentDidUpdate(prevProps, prevState) {
    // Update validation if isChecked or validation rules change
    if (prevState.isChecked !== this.state.isChecked || prevProps.prop.validation !== this.props.prop.validation) {
      this.validate()
    }
    // Update isChecked if value prop changes
    if (prevProps.value !== this.props.value) {
      this.setState({
        isChecked:
          this.getBooleanValue(this.props.value) ?? this.getBooleanValue(this.props?.prop?.defaultValue) ?? false
      })
    }
  }

  componentWillUnmount() {
    if (this.enterTimer) {
      clearTimeout(this.enterTimer)
    }
  }

  getBooleanValue = value => {
    if (typeof value === 'boolean') return value
    if (typeof value === 'string') return value.toLowerCase() === 'true'
    return false
  }

  validate = () => {
    const { isChecked } = this.state
    const { prop } = this.props
    const mandatoryError = !isChecked && prop.validation?.mandatory
    if (mandatoryError) {
      this.setState({ validationMessage: prop.validation?.mandatory?.message })
    } else {
      this.setState({ validationMessage: '' })
    }
  }

  handleChange = evt => {
    const value = evt.target.checked
    this.setState({ isChecked: value }, () => {
      const { prop, setProperty } = this.props
      setProperty(prop.key, value.toString(), prop)
    })
  }

  handleMouseEnter = event => {
    if (this.enterTimer) {
      clearTimeout(this.enterTimer)
    }
    this.enterTimer = setTimeout(() => {
      if (!this.state.isHovered) {
        this.setState({ isHovered: true, anchorEl: event.currentTarget })
        // You can uncomment the emit functions if needed
        // emitFormFocusLocal(this.props.winId, this.props.prop)
      }
    }, 1000) // Delay of 1000ms
  }

  handleMouseLeave = () => {
    if (this.enterTimer) {
      clearTimeout(this.enterTimer)
    }
    if (this.state.isHovered) {
      this.setState({ isHovered: false, anchorEl: null })
      // emitFormUnFocusLocal(this.props.winId, this.props.prop)
    }
  }

  render() {
    const { label, prop, isDisabled, canUpdate, hasError, errorStyle, showLabel } = this.props
    const { isChecked, validationMessage } = this.state

    return (
      <div
        style={{ display: 'flex', flexDirection: 'column' }}
        onMouseEnter={this.handleMouseEnter}
        onMouseLeave={this.handleMouseLeave}
      >
        <FormControlLabel
          control={
            <Checkbox
              key={`chk-${prop.key}`}
              disabled={isDisabled}
              checked={isChecked}
              onChange={this.handleChange}
              inputProps={{
                readOnly: prop?.readonly || canUpdate === false
              }}
              style={errorStyle}
            />
          }
          label={
            showLabel !== false ? (
              <Typography variant='caption'>
                {label ?? prop.key} {canUpdate === false ? '(read only)' : ''}
              </Typography>
            ) : (
              ''
            )
          }
        />
        {/* Display the validation message or helper text */}
        <Typography variant='caption' color={validationMessage ? 'error' : 'textSecondary'}>
          {validationMessage || prop?.helpertext}
        </Typography>
      </div>
    )
  }
}

export default inputBase(CheckboxInputControl)
