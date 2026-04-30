import { useState } from 'react'
import { Button, Stack, Grid, Typography, Checkbox, FormControlLabel, TextField, Box } from '@mui/material'
import TabContext from '@mui/lab/TabContext'
import TabPanel from '@mui/lab/TabPanel'

const PropertyValidations = props => {
  const { propData, handleValidationChange } = props
  const [tab, setTab] = useState('MANDATORY')

  const tabChange = (event, newValue) => {
    setTab(newValue)
  }

  const toggleValidation = validationType => {
    const newValidation = { ...(propData?.validation ?? { validation: {} }) }

    if (newValidation.hasOwnProperty(validationType)) {
      newValidation[`${validationType}X`] = newValidation[validationType]
      delete newValidation[validationType]
    } else {
      if (newValidation.hasOwnProperty(`${validationType}X`)) {
        newValidation[validationType] = newValidation[`${validationType}X`]
        delete newValidation[`${validationType}X`]
      } else {
        newValidation[validationType] = {
          message: `${validationType.charAt(0).toUpperCase() + validationType.slice(1)}`
        }
      }
    }

    handleValidationChange(newValidation)
  }

  const updateValidationProps = (validationType, key, value) => {
    const newValidation = {
      ...propData.validation,
      [validationType]: {
        ...propData.validation[validationType],
        [key]: value
      }
    }
    handleValidationChange(newValidation)
  }

  return (
    <TabContext value={tab}>
      <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
        <Grid container>
          <Grid item xs={2} sx={{ marginTop: 4 }}>
            <Stack direction='column' spacing={2} sx={{ mb: 2 }}>
              <Button
                size='small'
                variant={tab === 'MANDATORY' ? 'contained' : 'outlined'}
                onClick={() => setTab('MANDATORY')}
              >
                Mandatory
              </Button>
              <Button size='small' variant={tab === 'REGEX' ? 'contained' : 'outlined'} onClick={() => setTab('REGEX')}>
                Regex
              </Button>
              <Button size='small' variant={tab === 'RANGE' ? 'contained' : 'outlined'} onClick={() => setTab('RANGE')}>
                Range
              </Button>
              <Button
                size='small'
                variant={tab === 'CONDITION' ? 'contained' : 'outlined'}
                onClick={() => setTab('CONDITION')}
              >
                Condition
              </Button>
            </Stack>
          </Grid>
          <Grid item xs={10}>
            <TabPanel value='MANDATORY' sx={{ padding: '10px' }}>
              <FormControlLabel
                control={
                  <Checkbox
                    checked={!!propData?.validation?.mandatory}
                    onChange={() => toggleValidation('mandatory')}
                  />
                }
                label={`Enabled`}
              />
              {propData?.validation?.mandatory && (
                <>
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={!!propData.validation.mandatory.disableSave}
                        onChange={() =>
                          updateValidationProps('mandatory', 'disableSave', !propData.validation.mandatory.disableSave)
                        }
                      />
                    }
                    label={`Disable Save on Invalid data`}
                  />
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={!!propData.validation.mandatory.warnSave}
                        onChange={() =>
                          updateValidationProps('mandatory', 'warnSave', !propData.validation.mandatory.warnSave)
                        }
                      />
                    }
                    label={`Save Warn on Invalid data`}
                  />
                  <TextField
                    label='Message'
                    value={propData.validation.mandatory.message || ''}
                    variant='standard'
                    fullWidth
                    multiline
                    rows={3}
                    onChange={e => updateValidationProps('mandatory', 'message', e.target.value)}
                    sx={{ mt: 2 }}
                  />
                </>
              )}
            </TabPanel>
            <TabPanel value='REGEX' sx={{ padding: '10px' }}>
              <FormControlLabel
                control={
                  <Checkbox checked={!!propData?.validation?.regex} onChange={() => toggleValidation('regex')} />
                }
                label={`Enabled`}
              />
              {propData?.validation?.regex && (
                <>
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={!!propData.validation.regex.allowEmpty}
                        onChange={() =>
                          updateValidationProps('regex', 'allowEmpty', !propData.validation.regex.allowEmpty)
                        }
                      />
                    }
                    label={`Allow empty`}
                  />
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={!!propData.validation.regex.disableSave}
                        onChange={() =>
                          updateValidationProps('regex', 'disableSave', !propData.validation.regex.disableSave)
                        }
                      />
                    }
                    label={`Disable Save on Invalid data`}
                  />
                  <TextField
                    label='Expression'
                    value={propData.validation.regex.pattern || ''}
                    variant='standard'
                    fullWidth
                    onChange={e => updateValidationProps('regex', 'pattern', e.target.value)}
                    sx={{ mt: 2 }}
                  />
                  <TextField
                    label='Message'
                    value={propData.validation.regex.message || ''}
                    variant='standard'
                    fullWidth
                    multiline
                    rows={3}
                    onChange={e => updateValidationProps('regex', 'message', e.target.value)}
                    sx={{ mt: 2 }}
                  />
                </>
              )}
            </TabPanel>
            <TabPanel value='CONDITION' sx={{ padding: '10px' }}>
              <FormControlLabel
                control={
                  <Checkbox
                    checked={!!propData?.validation?.condition}
                    onChange={() => toggleValidation('condition')}
                  />
                }
                label={`Enabled`}
              />
              {propData?.validation?.condition && (
                <>
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={!!propData.validation.condition.disableSave}
                        onChange={() =>
                          updateValidationProps('condition', 'disableSave', !propData.validation.condition.disableSave)
                        }
                      />
                    }
                    label={`Disable Save on Invalid data`}
                  />
                  <TextField
                    label='Message'
                    value={propData.validation.condition.message || ''}
                    variant='standard'
                    fullWidth
                    multiline
                    rows={2}
                    onChange={e => updateValidationProps('condition', 'message', e.target.value)}
                    sx={{ mt: 2 }}
                  />
                  <TextField
                    label='Condition Expression'
                    value={propData.validation.condition.expression || ''}
                    variant='standard'
                    fullWidth
                    multiline
                    rows={10}
                    onChange={e => updateValidationProps('condition', 'expression', e.target.value)}
                    sx={{ mt: 2 }}
                  />
                </>
              )}
            </TabPanel>
          </Grid>
        </Grid>
      </Box>
    </TabContext>
  )
}

export default PropertyValidations
