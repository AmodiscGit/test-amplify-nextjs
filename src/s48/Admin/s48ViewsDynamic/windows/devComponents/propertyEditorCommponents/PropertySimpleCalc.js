import { Stack, Checkbox, FormControlLabel, TextField, Box } from '@mui/material'

//import PropertyAutocomplete from './PropertyAutoComplete'

const PropertySimpleCalc = props => {
  const { propData, handleSimpleCalcChange } = props

  const updateSimpleCalcProps = (value, key) => {
    const parsedValue = key === 'decimalPlaces' ? parseInt(value, 10) || 0 : value // Parse decimalPlaces as a number

    const newCalculation = {
      ...propData?.calculation,
      [key]: parsedValue
    }
    console.log('updateSimpleCalcProps', newCalculation)
    handleSimpleCalcChange(newCalculation)
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <Stack direction={'row'}>
        <TextField
          label='Decimal places'
          name='decimalPlaces'
          type='number'
          value={propData?.calculation?.decimalPlaces || ''}
          variant='standard'
          fullWidth
          onChange={e => updateSimpleCalcProps(e.target.value, 'decimalPlaces')} // Pass the raw value
          sx={{ mt: 2 }}
        />
        <FormControlLabel
          control={
            <Checkbox
              checked={!!propData?.calculation?.formatThousands}
              onChange={() => updateSimpleCalcProps(!propData?.calculation?.formatThousands, 'formatThousands')}
            />
          }
          label={`Comma formatting`}
        />
      </Stack>

      <TextField
        label='Expression'
        name='expression'
        value={propData?.calculation?.expression || ''}
        variant='standard'
        fullWidth
        multiline
        rows={3}
        onChange={e => updateSimpleCalcProps(e.target.value, 'expression')}
        sx={{ mt: 2 }}
      />
    </Box>
  )
}

export default PropertySimpleCalc
