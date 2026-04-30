import React from 'react'
import TextField from '@mui/material/TextField'
import Box from '@mui/material/Box'
import Icon from 'src/@core/components/icon'
import inputBase from '../hocs/InputHOC'

class EmailInputControl extends React.PureComponent {
  render() {
    const {
      label,
      value,
      prop,
      winId,
      setProperty,
      isDisabled,
      hasError,
      errorStyle,
      canUpdate,
      sx,
      getPropValidationState
    } = this.props

    const handleChange = evt => {
      try {
        setProperty(prop.key, evt.target.value, prop)
      } catch (error) {
        console.error('Error handling setting property', error.message)
      }
    }

    return (
      <TextField
        label={label}
        value={value || ''}
        name={prop.key}
        key={`emailinput-${prop.key}`}
        disabled={isDisabled}
        variant={'standard'}
        onChange={handleChange}
        fullWidth
        autoComplete='off'
        inputProps={{ readOnly: canUpdate === false }}
        error={hasError() === true}
        style={errorStyle}
        multiline={!!prop?.rows && prop?.rows > 1}
        rows={prop?.rows ?? 1}
        sx={sx}
        InputProps={{
          ...(prop.icon && {
            startAdornment: (
              <Box sx={{ marginRight: '5px', marginTop: '5px' }}>
                <Icon icon={prop.icon} fontSize={17} />
              </Box>
            )
          }),
          // Use hook-provided validation
          endAdornment: value && (
            <Box sx={{ marginRight: '5px' }}>
              <Icon icon={'ic:round-email'} color={'green'} fontSize={17} />
            </Box>
          )
        }}
      />
    )
  }
}

// Apply both HOCs - first inputControlHOC to add hook functionality, then inputBase
export default inputBase(EmailInputControl)
