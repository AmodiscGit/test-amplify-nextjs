import React from 'react'
import { SketchPicker } from 'react-color'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import inputBase from '../hocs/InputHOC'

class ColorPickerControl extends React.PureComponent {
  state = {
    displayPicker: false
  }

  togglePicker = () => {
    if (!this.props.isDisabled) {
      this.setState(prevState => ({ displayPicker: !prevState.displayPicker }))
    }
  }

  handleChangeComplete = color => {
    const { setProperty, prop } = this.props
    try {
      setProperty(prop.key, color.hex, prop)
    } catch (error) {
      console.error('Error handling color property', error.message)
    }
  }

  render() {
    const { label, value, isDisabled, sx } = this.props
    const { displayPicker } = this.state
    const currentColor = value || '#000000'

    return (
      <Box sx={sx}>
        <Box sx={{ display: 'flex', alignItems: 'center', marginTop: '20px' }}>
          {label && (
            <Typography variant='subtitle2' sx={{ marginRight: '8px' }}>
              {label}
            </Typography>
          )}
          <Box
            onClick={this.togglePicker}
            sx={{
              width: '36px',
              height: '20px',
              borderRadius: '4px',
              backgroundColor: currentColor,
              border: '1px solid #ccc',
              cursor: isDisabled ? 'not-allowed' : 'pointer'
            }}
          />
        </Box>
        {displayPicker && (
          <Box sx={{ position: 'absolute', zIndex: 2 }}>
            <Box
              sx={{
                position: 'fixed',
                top: 0,
                right: 0,
                bottom: 0,
                left: 0
              }}
              onClick={this.togglePicker}
            />
            <SketchPicker color={currentColor} onChangeComplete={this.handleChangeComplete} />
          </Box>
        )}
      </Box>
    )
  }
}

export default inputBase(ColorPickerControl)
