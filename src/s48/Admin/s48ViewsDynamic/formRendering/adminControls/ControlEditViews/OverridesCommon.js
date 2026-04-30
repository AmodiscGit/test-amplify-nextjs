import { useState, useEffect } from 'react'
import IconButton from '@mui/material/IconButton'
import TextField from '@mui/material/TextField'
import InputLabel from '@mui/material/InputLabel'
import FormControl from '@mui/material/FormControl'
import FormControlLabel from '@mui/material/FormControlLabel'
import Checkbox from '@mui/material/Checkbox'
import Select from '@mui/material/Select'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'
import Box from '@mui/material/Box'
import Grid from '@mui/material/Grid'
import Link from 'next/link'
import Button from '@mui/material/Button'
import { gridColumnVisibilityModelSelector } from '@mui/x-data-grid'

//for editing teh common properties of a prop.....
export const OverridesCommon = (props) => {
  console.log(`OriginalPropertyCommon props:`, props)
  const { store } = props
  const origProp = store?.propEditing?.editProp
  const prop = store?.propEditing?.editPropOverride
  const propKey = store?.propEditing?.editPropOverrideKey ?? 'NA'

  const handleChange = (key, value) => {
    console.log(`handleChange key, value`, key, value)
    setProperty(key, value)
  }

  return (
    <Grid container spacing={4} sx={{ marginTop: '-50px' }}>
      <Grid item xs={12}>
        <Typography variant='caption' sx={{ textAlign: 'left' }}>These are the override settings for the property.
          The settings are specific to this workflow node and will overrule any settings in the property as defined in the template.</Typography>
      </Grid>
      <Grid item xs={12}>
        <TextField
          fullWidth
          //error={store?.formValidation?.propMessages?.[prop.key] !== undefined}
          label={`property label`}
          name={`input-proplabel`}
          variant="standard"
          key={`input-${propKey}-label`}
          data-key={`input-${propKey}-label`}
          defaultValue={prop?.label}
          value={prop?.label}
          onChange={(e) => handleChange('label', e.target.value)}
          //onFocus={handleFocus}
          helperText={`original: ${origProp?.label}`} />
      </Grid>

      <Grid item xs={4}>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <FormControlLabel
            sx={{ marginTop: "20px" }}
            control={
              <Checkbox
                checked={prop?.readonly === true}
                onChange={(e) => handleChange('readonly', e.target.checked)}
              />
            }
            label={`is read only`}
          />
        </div>
      </Grid>
      <Grid item xs={4}>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <FormControlLabel
            sx={{ marginTop: "20px" }}
            control={
              <Checkbox
                checked={prop?.hidden?.value === true}
                onChange={(e) => handleChange('hidden', e.target.checked)}
              />
            }
            label={`is hidden`}
          />
        </div>
      </Grid>
      <Grid item xs={4}>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <FormControlLabel
            sx={{ marginTop: "20px" }}
            control={
              <Checkbox
                checked={prop?.visible?.value === true}
                onChange={(e) => handleChange('visible', e.target.checked)}
              />
            }
            label={`is visible`}
          />
        </div>
      </Grid>
      <Grid item xs={12}>
        <TextField
          fullWidth
          sx={{ marginTop: "20px" }}
          //error={store?.formValidation?.propMessages?.[prop.key] !== undefined}
          label={`info text`}
          name={`input-infotext`}
          variant="standard"
          key={`input-${propKey}-infotext`}
          data-key={`input-${propKey}-infotext`}
          defaultValue={prop?.infotext}
          value={prop?.infotext}
          onChange={(e) => handleChange('infotext', e.target.value)}
          helperText={`original: ${origProp?.infotext ?? `---`}`}        //onFocus={handleFocus}
        />
      </Grid>
      <Grid item xs={12}>
        <TextField
          fullWidth
          sx={{ marginTop: "20px" }}
          //error={store?.formValidation?.propMessages?.[prop.key] !== undefined}
          label={`tooltip`}
          name={`input-tooltip`}
          variant="standard"
          key={`input-${propKey}-tooltip`}
          data-key={`input-${propKey}-tooltip`}
          defaultValue={prop?.tooltip}
          value={prop?.tooltip}
          onChange={(e) => handleChange('tooltip', e.target.value)}
        //onFocus={handleFocus}
        />
      </Grid>
      <Grid item xs={6}>
        <FormControl variant='standard' fullWidth style={{ position: 'relative' }} sx={{ marginTop: "20px" }}>
          <InputLabel htmlFor={`selecttype-${propKey}`}>type</InputLabel>
          <Select
            native
            id={`selecttype-${propKey}`}
            fullWidth
            label={`type`}
            defaultValue={prop?.type ?? `NA`}
            onChange={(e) => handleChange('type', e.target.value)}
            helperText={`original: ${origProp?.type ?? `STR`}`}
          // helperText={`The type of edit field`}// Make space for the IconButton
          >
            <option value="NA">Not overridden</option>
            <option value="STR">String</option>
            <option value="NUM">Numeric</option>
            <option value="BOOL">Boolean</option>
            <option value="CALC">Calculated</option>
            <option value="CALCTEXT">Calculated text</option>
            <option value="OBJLOOKUP">Object lookup</option>
            <option value="LOOKUP">Basic lookup</option>
            <option value="DATEPICK">Date picker</option>
            <option value="DATEDISP">Date display</option>
            <option value="URLDISP">Url display</option>
            <option value="JSON">JSON</option>
            <option value="FILE">File Manager</option>
          </Select>
        </FormControl>
      </Grid>
      <Grid item xs={6}>
        <FormControl variant='standard' fullWidth style={{ position: 'relative' }} sx={{ marginTop: "20px" }} helperText={`original: ${origProp?.colsize}`}>
          <InputLabel htmlFor={`selectcolsize-${propKey}`}>property column size 1 to 12</InputLabel>
          <Select
            native
            id={`selectcolsize-${propKey}`}

            fullWidth
            label={`property column size 1 to 12`}
            defaultValue={prop?.colsize ?? 'NA'}
            value={prop?.colsize}
            onChange={(e) => handleChange('colsize', parseInt(e.target.value))}
            helperText={`original: ${origProp?.colsize}`}
          >
            <option value="NA" label="Not overriden">Not overridden</option>
            <option value="12" label="12">12</option>
            <option value="11" label="11">11</option>
            <option value="10" label="10">10</option>
            <option value="9" label="9">9</option>
            <option value="8" label="8">8</option>
            <option value="7" label="7">7</option>
            <option value="6" label="6">6</option>
            <option value="5" label="5">5</option>
            <option value="4" label="4">4</option>
            <option value="3" label="3">3</option>
            <option value="2" label="2">2</option>
            <option value="1" label="1">1</option>


          </Select>
        </FormControl>

      </Grid>
    </Grid>
  )
}

export default OverridesCommon
