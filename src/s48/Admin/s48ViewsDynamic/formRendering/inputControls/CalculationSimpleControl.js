import React from 'react'
import TextField from '@mui/material/TextField'
import inputBase from '../hocs/InputHOC'
import Box from '@mui/material/Box'
import Icon from 'src/@core/components/icon'
import { parseAndEvaluateExpression } from 'src/s48/Utilities/calcUtils'

class CalculationSimpleControl extends React.PureComponent {
  render() {
    //for example "${data.loads}*8" you can use normal mathmatical operations
    const { label, prop, formObject, sx } = this.props
    const { calculation } = prop

    //console.log(`>>>> CalculationSimpleControl render`, { label, calculation: prop?.calculation })

    if (prop?.calculation?.expression && typeof prop.calculation.expression === 'string') {
      // If the expression is a single word without a dot, treat it as data.foo
      const expr = prop.calculation.expression.trim()
      if (/^\$\{([^}]+)\}$/.test(expr)) {
        const inner = expr.slice(2, -1)
        if (!inner.includes('.')) {
          prop.calculation.expression = `\${data.${inner}}`
        }
      }
    }

    let calc = {}
    if (calculation?.expression) {
      calc = parseAndEvaluateExpression(calculation.expression, formObject)
    } else {
      calc.result = 'No expression'
    }

    // Formatting: preserve decimals if requested, and optionally add thousands separators
    try {
      const dp = Number.isInteger(calculation?.decimalPlaces) ? calculation.decimalPlaces : null
      const useThousands = calculation?.formatThousands !== false
      if (typeof calc.result === 'number') {
        if (useThousands || dp !== null) {
          const options = {}
          if (dp !== null) {
            options.minimumFractionDigits = dp
            options.maximumFractionDigits = dp
          }
          calc.result = new Intl.NumberFormat('en-US', options).format(calc.result)
        } else if (dp !== null) {
          calc.result = calc.result.toFixed(dp)
        }
      }
    } catch (e) {
      console.error('Error formatting the result:', e)
    }

    return (
      <TextField
        label={label}
        value={calc?.result ?? '...'}
        name={prop.key}
        key={`calcsimple-${prop.key}`}
        variant='standard'
        fullWidth
        autoComplete='off'
        inputProps={{ readOnly: true, style: { textAlign: calculation?.alignLeft ? 'left' : 'right' } }}
        sx={sx}
        InputProps={{
          ...(prop.icon && {
            startAdornment: (
              <Box sx={{ marginRight: '5px', marginTop: '5px' }}>
                <Icon icon={prop.icon} fontSize={17} />
              </Box>
            )
          })
        }}
      />
    )
  }
}

export default inputBase(CalculationSimpleControl)
