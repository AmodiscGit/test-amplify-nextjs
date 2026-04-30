import React from 'react'
import TextField from '@mui/material/TextField'
import Box from '@mui/material/Box'
import Icon from 'src/@core/components/icon'
import inputBase from '../hocs/InputHOC'
class NumberInputControl extends React.Component {
  render() {
    const { label, value, prop, setProperty, isDisabled, hasError, errorStyle, canUpdate, sx } = this.props

    // Format value with thousands separators for display
    // Note: Preserve in-progress inputs like '-', '.', '-.', and trailing decimal '1.'
    // Also: format only the integer part and keep the typed decimal part as-is
    const formatNumber = val => {
      if (val === null || val === undefined || val === '') return ''
      const str = String(val)

      // If user is mid-typing these states, return as-is to avoid fighting input
      if (str === '-' || str === '.' || str === '-.' || str.endsWith('.')) return str

      // Split on decimal to keep fractional part exactly as typed
      const [rawIntPart, rawDecPart] = str.split('.')

      // Preserve cases like '.5' and '-.5' exactly as typed
      if (rawIntPart === '' && rawDecPart !== undefined) return `.${rawDecPart}`
      if (rawIntPart === '-' && rawDecPart !== undefined) return `-.${rawDecPart}`

      // Clean commas from integer part, detect sign
      const intClean = rawIntPart.replace(/,/g, '')
      const sign = intClean.startsWith('-') ? '-' : ''
      const intDigits = sign ? intClean.slice(1) : intClean

      // If integer part contains non-digits (unexpected), just return raw string
      if (!/^\d*$/.test(intDigits)) return str

      // Format integer part with locale separators
      const intNum = intDigits === '' ? 0 : Number(intDigits)
      const formattedInt = `${sign}${intNum.toLocaleString('en-US')}`

      // If there's a decimal part, append exactly as typed
      if (rawDecPart !== undefined) return `${formattedInt}.${rawDecPart}`

      return formattedInt
    }

    // Remove all non-numeric characters except minus and dot (keep user's decimal input)
    const parseNumber = val => {
      if (val === null || val === undefined) return ''
      const cleaned = String(val).replace(/,/g, '')
      return cleaned
    }

    // Override handleChange to strip formatting before storing
    const handleChange = evt => {
      try {
        const rawValue = evt.target.value
        const numericValue = parseNumber(rawValue)
        setProperty(prop.key, numericValue, prop)
      } catch (error) {
        console.error('Error handling setting property', error.message)
      }
    }

    // Use formatted value for display
    const displayValue = formatNumber(value)

    const numSx = {
      '& input[type=number]': {
        '-moz-appearance': 'textfield',
        '&::-webkit-outer-spin-button': {
          '-webkit-appearance': 'none',
          margin: 0
        },
        '&::-webkit-inner-spin-button': {
          '-webkit-appearance': 'none',
          margin: 0
        }
      }
    }

    return (
      <TextField
        type='text'
        label={label}
        value={displayValue}
        name={prop.key}
        key={`num-${prop.key}`}
        disabled={isDisabled}
        variant={'standard'}
        onChange={handleChange}
        fullWidth
        autoComplete='off'
        sx={{
          ...numSx,
          ...sx
        }}
        inputProps={{
          readOnly: canUpdate === false,
          style: {
            fontWeight: prop?.style?.bold ? 'bold' : 'normal',
            textAlign: 'right'
          },
          inputMode: 'decimal',
          pattern: '[0-9,.\\-]*'
        }}
        error={hasError() === true}
        style={errorStyle}
        InputProps={{
          ...(prop.icon && {
            startAdornment: (
              <Box sx={{ marginRight: '5px' }}>
                <Icon icon={prop.icon} fontSize={16} />
              </Box>
            )
          })
        }}
      />
    )
  }
}

export default inputBase(NumberInputControl)
