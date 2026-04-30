import { useState, useEffect } from 'react'
import { useDispatch } from 'react-redux'
import Accordion from '@mui/material/Accordion'
import AccordionSummary from '@mui/material/AccordionSummary'
import AccordionDetails from '@mui/material/AccordionDetails'
import Typography from '@mui/material/Typography'
import Stack from '@mui/material/Stack'
import Item from '@mui/material/Stack'
import Grid from '@mui/material/Grid'

import Card from '@mui/material/Card'
import Tooltip from '@mui/material/Tooltip'
import Collapse from '@mui/material/Collapse'
import IconButton from '@mui/material/IconButton'
import CardHeader from '@mui/material/CardHeader'
import CardContent from '@mui/material/CardContent'
import TextField from '@mui/material/TextField'
import Divider from '@mui/material/Divider'
import FormControlLabel from '@mui/material/FormControlLabel'
import Checkbox from '@mui/material/Checkbox'
import { validationBizLogic } from './validationBizLogic'
import Alert from '@mui/material/Alert'

import { updateProperty } from 'src/s48/Store/slices/common'

import Icon from 'src/@core/components/icon'

//for editing validation in the default property values
export const ValidationCommon = props => {
  const { store, prop, overrides } = props
  const dispatch = useDispatch()
  console.log(`ValidationCommon props`, props)

  const toggleMandatory = value => {
    // Assuming `prop` is intended to be the property definition and `store.stateName` is correct
    const bizLogic = new validationBizLogic({ propertyDef: prop, dispatchFunc: dispatch, stateName: store.stateName })
    bizLogic.toggleMandatory(value)
  }

  const alterTextPropInValidation = (value, validationType, key) => {
    // Assuming `prop` is intended to be the property definition and `store.stateName` is correct
    const bizLogic = new validationBizLogic({ propertyDef: prop, dispatchFunc: dispatch, stateName: store.stateName })
    bizLogic.alterTextPropInValidation(value, validationType, key)
  }

  const toggleRegex = value => {
    // Assuming `prop` is intended to be the property definition and `store.stateName` is correct
    const bizLogic = new validationBizLogic({ propertyDef: prop, dispatchFunc: dispatch, stateName: store.stateName })
    bizLogic.toggleRegex(value)
  }

  const toggleGreaterThan = value => {
    const bizLogic = new validationBizLogic({ propertyDef: prop, dispatchFunc: dispatch, stateName: store.stateName })
    bizLogic.toggleGreaterThan(value)
  }

  const toggleLessThan = value => {
    const bizLogic = new validationBizLogic({ propertyDef: prop, dispatchFunc: dispatch, stateName: store.stateName })
    bizLogic.toggleLessThan(value)
  }

  const containerStyle = { alignItems: 'flex-start', textAlign: 'left', marginBottom: '10px' }
  const inputGridStyle = { marginBottom: '15px' }
  return (
    <Stack spacing={5}>
      {prop.readonly === true ? (
        <Alert color='warning'>The property is marked as readonly by default so no validation will be done.</Alert>
      ) : null}
      <Grid container sx={containerStyle}>
        <Grid item xs={3}>
          <FormControlLabel
            control={
              <Checkbox
                key={`chk-is-mandatory`}
                //disabled={canUpdate === false}
                checked={prop?.validation?.mandatory !== undefined}
                onChange={e => toggleMandatory(e.target.checked)}
              />
            }
            label={`mandatory`}
          />
        </Grid>
        <Grid item xs={9} sx={inputGridStyle}>
          <TextField
            fullWidth
            //error={store?.formValidation?.propMessages?.[prop.key] !== undefined}
            label={`message`}
            name={`input-mandatory-message`}
            variant='standard'
            value={prop?.validation?.mandatory?.message ?? ''}
            disabled={prop?.validation?.mandatory === null}
            key={`input-mandatory-message`}
            onChange={e => alterTextPropInValidation(e.target.value, 'mandatory', 'message')}
          />
        </Grid>
      </Grid>
      <Divider />
      {prop.type === 'STR' ? (
        <Grid container sx={containerStyle}>
          <Grid item xs={3}>
            <FormControlLabel
              control={
                <Checkbox
                  key={`chk-regex`}
                  //disabled={canUpdate === false}
                  checked={prop?.validation?.regex !== undefined}
                  onChange={e => toggleRegex(e.target.checked)}
                />
              }
              label={`regex`}
            />
          </Grid>
          <Grid xs={9}>
            <Grid container sx={{ marginTop: '-20px' }}>
              <Grid item xs={12} sx={inputGridStyle}>
                <TextField
                  fullWidth
                  //error={store?.formValidation?.propMessages?.[prop.key] !== undefined}
                  label={`regex pattern`}
                  name={`input-regex-pattern`}
                  variant='standard'
                  //value={prop?.regex?.mandatory?.message ?? ''}
                  disabled={prop?.validation?.regex === null}
                  value={prop?.validation?.regex?.pattern ?? ''}
                  key={`input-regex-pattern`}
                  onChange={e => alterTextPropInValidation(e.target.value, 'regex', 'pattern')}
                />
              </Grid>
              <Grid item xs={12} sx={inputGridStyle}>
                <TextField
                  fullWidth
                  //error={store?.formValidation?.propMessages?.[prop.key] !== undefined}
                  label={`message`}
                  name={`input-regex-message`}
                  variant='standard'
                  //value={prop?.regex?.mandatory?.message ?? ''}
                  disabled={prop?.validation?.regex === null}
                  key={`input-regex-message`}
                  value={prop?.validation?.regex?.message ?? ''}
                  onChange={e => alterTextPropInValidation(e.target.value, 'regex', 'message')}
                />
              </Grid>
            </Grid>
          </Grid>
        </Grid>
      ) : null}
      {prop.type === 'NUM' ? (
        <>
          <Grid container sx={containerStyle}>
            <Grid item xs={3}>
              <FormControlLabel
                control={
                  <Checkbox
                    key={`chk-greaterthan`}
                    //disabled={canUpdate === false}
                    checked={prop?.validation?.greaterthan !== undefined}
                    onChange={e => toggleGreaterThan(e.target.checked)}
                  />
                }
                label={`greater than`}
              />
            </Grid>
            <Grid xs={9}>
              <Grid container sx={{ marginTop: '-20px' }}>
                <Grid item xs={12} sx={inputGridStyle}>
                  <TextField
                    fullWidth
                    //error={store?.formValidation?.propMessages?.[prop.key] !== undefined}
                    label={`greater than value`}
                    name={`input-greater-value`}
                    variant='standard'
                    //value={prop?.regex?.mandatory?.message ?? ''}
                    disabled={prop?.validation?.greaterthan === undefined}
                    value={prop?.validation?.greaterthan?.value ?? ''}
                    key={`input-greater-pattern`}
                    onChange={e => alterTextPropInValidation(e.target.value, 'greaterthan', 'value')}
                  />
                </Grid>
                <Grid item xs={12} sx={inputGridStyle}>
                  <TextField
                    fullWidth
                    //error={store?.formValidation?.propMessages?.[prop.key] !== undefined}
                    label={`message`}
                    name={`input-gt-message`}
                    variant='standard'
                    //value={prop?.regex?.mandatory?.message ?? ''}
                    disabled={prop?.validation?.greaterthan === undefined}
                    key={`input-gt-message`}
                    value={prop?.validation?.greaterthan?.message ?? ''}
                    onChange={e => alterTextPropInValidation(e.target.value, 'greaterthan', 'message')}
                  />
                </Grid>
              </Grid>
            </Grid>
          </Grid>
          <Grid container sx={containerStyle}>
            <Grid item xs={3}>
              <FormControlLabel
                control={
                  <Checkbox
                    key={`chk-lessthan`}
                    //disabled={canUpdate === false}
                    checked={prop?.validation?.lessthan !== undefined}
                    onChange={e => toggleLessThan(e.target.checked)}
                  />
                }
                label={`less than`}
              />
            </Grid>
            <Grid xs={9}>
              <Grid container sx={{ marginTop: '-20px' }}>
                <Grid item xs={12} sx={inputGridStyle}>
                  <TextField
                    fullWidth
                    //error={store?.formValidation?.propMessages?.[prop.key] !== undefined}
                    label={`less than value`}
                    name={`input-less-value`}
                    key={`input-less-value`}
                    variant='standard'
                    //value={prop?.regex?.mandatory?.message ?? ''}
                    disabled={prop?.validation?.lessthan === undefined}
                    value={prop?.validation?.lessthan?.value ?? ''}
                    onChange={e => alterTextPropInValidation(e.target.value, 'lessthan', 'value')}
                  />
                </Grid>
                <Grid item xs={12} sx={inputGridStyle}>
                  <TextField
                    fullWidth
                    label={`message`}
                    name={`input-lt-message`}
                    variant='standard'
                    disabled={prop?.validation?.lessthan === undefined}
                    key={`input-lt-message`}
                    value={prop?.validation?.lessthan?.message ?? ''}
                    onChange={e => alterTextPropInValidation(e.target.value, 'lessthan', 'message')}
                  />
                </Grid>
              </Grid>
            </Grid>
          </Grid>
        </>
      ) : null}
    </Stack>
  )
}

export default ValidationCommon
