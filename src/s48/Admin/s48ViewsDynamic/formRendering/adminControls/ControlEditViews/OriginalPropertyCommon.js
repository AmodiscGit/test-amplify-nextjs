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
export const OriginalPropertyCommon = (props) => {
  console.log(`OriginalPropertyCommon props:`, props)
  const { prop, setProperty } = props

  const handleChange = (key, value) => {
    console.log(`handleChange key, value`, key, value)
    setProperty(key, value)
  }

  return (

    <Grid container spacing={4} sx={{ marginTop: '-50px' }}>
      <Grid item xs={12}>
        <Typography variant='caption' sx={{ textAlign: 'left' }}>These are the native common settings for the property.
          These will be the properties applied unless the node overrides them. You can see the overrides in the the override tab.
          If there is an override an icon will appear next to the property here.</Typography>
      </Grid>
      <Grid item xs={6}>
        <TextField
          fullWidth
          //error={store?.formValidation?.propMessages?.[prop.key] !== undefined}
          label={`property label`}
          name={`input-proplabel`}
          variant="standard"
          key={`input-${prop.key}-label`}
          data-key={`input-${prop.key}-label`}
          defaultValue={prop.label}
          value={prop?.label}
          onChange={(e) => handleChange('label', e.target.value)}
          //onFocus={handleFocus}
          helperText={'The Label that will appear for the property'} />
      </Grid>
      <Grid item xs={6}>
        <TextField
          fullWidth
          //error={store?.formValidation?.propMessages?.[prop.key] !== undefined}
          label={`property key`}
          name={`input-propkey`}
          variant="standard"
          key={`input-key-${prop.key}`}
          data-key={`input-key-${prop.key}`}
          defaultValue={prop.key}
          value={prop?.key}
          inputProps={{ readOnly: true }}
          //onChange={handleChange}
          //onFocus={handleFocus}
          helperText={'The unique key of the property'} />
      </Grid>

      <Grid item xs={6}>
        <FormControl variant='standard' fullWidth style={{ position: 'relative' }} sx={{ marginTop: "20px" }}>
          <InputLabel htmlFor={`selecttype-${prop.key}`}>type</InputLabel>
          <Select
            native
            id={`selecttype-${prop.key}`}
            fullWidth
            label={`type`}
            defaultValue={prop?.type ?? `STR`}
            onChange={(e) => handleChange('type', e.target.value)}
          // helperText={`The type of edit field`}// Make space for the IconButton
          >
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
        <FormControl variant='standard' fullWidth style={{ position: 'relative' }} sx={{ marginTop: "20px" }}>
          <InputLabel htmlFor={`selectcolsize-${prop.key}`}>property column size 1 to 12</InputLabel>
          <Select
            native
            id={`selectcolsize-${prop.key}`}

            fullWidth
            label={`property column size 1 to 12`}
            defaultValue={prop?.colsize}
            value={prop?.colsize}
            onChange={(e) => handleChange('colsize', parseInt(e.target.value))}
            helperText={`A value of 1 to 12`}// Make space for the IconButton
          >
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
          key={`input-${prop.key}-infotext`}
          data-key={`input-${prop.key}-infotext`}
          defaultValue={prop?.infotext}
          value={prop?.infotext}
          onChange={(e) => handleChange('infotext', e.target.value)}
        //onFocus={handleFocus}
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
          key={`input-${prop.key}-tooltip`}
          data-key={`input-${prop.key}-tooltip`}
          defaultValue={prop?.tooltip}
          value={prop?.tooltip}
          onChange={(e) => handleChange('tooltip', e.target.value)}
        //onFocus={handleFocus}
        />
      </Grid>
    </Grid>
  )
}

export default OriginalPropertyCommon
