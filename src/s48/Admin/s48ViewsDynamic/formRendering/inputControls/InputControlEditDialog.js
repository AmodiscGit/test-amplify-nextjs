import { useState, useEffect, forwardRef } from 'react'
import IconButton from '@mui/material/IconButton'
import TextField from '@mui/material/TextField'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'
import Box from '@mui/material/Box'
import Grid from '@mui/material/Grid'
import Button from '@mui/material/Button'
import Fade from '@mui/material/Fade'
import Dialog from '@mui/material/Dialog'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'

import Tab from '@mui/material/Tab'
import TabList from '@mui/lab/TabList'
import TabPanel from '@mui/lab/TabPanel'
import TabContext from '@mui/lab/TabContext'

import { cloneDeep } from 'lodash'

import FormControlLabel from '@mui/material/FormControlLabel'
import Checkbox from '@mui/material/Checkbox'
import Icon from 'src/@core/components/icon'

const Transition = forwardRef(function Transition(props, ref) {
  return <Fade ref={ref} {...props} />
})

const arrayToObject = arr => {
  try {
    const obj = {}
    arr.forEach(item => {
      obj[item.key] = item
    })
    return obj
  } catch (error) {
    console.error(`Error converting array to object in Input control Edit Dialog`)
    return []
  }
}

const objectToArray = obj => {
  return Object.values(obj)
}

export const InputControlEditDialog = props => {
  const { prop, showEditDialog, setShowEditDialog, template } = props
  const [editTab, setEditTab] = useState('STANDARD')
  const [templateEdits, setTemplateEdits] = useState(arrayToObject(template.properties))

  useEffect(() => {
    console.log('Template Edits', templateEdits)
  }, [templateEdits])

  const handleChange = (propName, value) => {
    console.log(`handleChange property`, propName)
    console.log(`handleChange value`, value)
    const templateObject = cloneDeep(templateEdits)
    //console.log(`templateObject`, templateObject)
    //console.log(`property to edit`, templateObject[prop.key][propName])
    templateObject[prop.key][propName] = value
    setTemplateEdits(templateObject)
  }

  const handleDialogClose = () => {
    setShowEditDialog(false)
  }

  const tabChange = () => {}

  return (
    <Dialog
      fullWidth
      open={showEditDialog}
      maxWidth='lg'
      scroll='body'
      onClose={handleDialogClose}
      onBackdropClick={handleDialogClose}
      TransitionComponent={Transition}
      PaperProps={{
        style: {
          position: 'absolute',
          top: 0,
          right: 150,
          overflowY: 'visible',
          width: '800px'
        }
      }}
    >
      <DialogContent
        sx={{
          position: 'relative',
          pb: theme => `${theme.spacing(4)} !important`,
          px: theme => [`${theme.spacing(5)} !important`, `${theme.spacing(5)} !important`],
          pt: theme => [`${theme.spacing(4)} !important`, `${theme.spacing(5.5)} !important`],
          overflow: 'visible',
          zIndex: 100000
        }}
      >
        <IconButton size='small' onClick={handleDialogClose} sx={{ position: 'absolute', right: '1rem', top: '1rem' }}>
          <Icon icon='tabler:x' />
        </IconButton>
        <Box sx={{ mb: 4, textAlign: 'center' }}>
          <Typography variant='h5' sx={{ mb: 3 }}>
            Property Edits
          </Typography>
          <TabContext value={editTab}>
            <TabList onChange={tabChange} aria-label='simple tabs example'>
              <Tab value='STANDARD' label='General' />
              <Tab value='VALIDATION' label='Validation' />
              <Tab value='PERMS' label='Permissions' />
            </TabList>
            <TabPanel value='STANDARD'>
              <Grid container spacing={4}>
                <Grid item xs={6}>
                  <TextField
                    fullWidth
                    //error={store?.formValidation?.propMessages?.[prop.key] !== undefined}
                    label={`property key`}
                    name={`input-propkey`}
                    variant='standard'
                    key={`input-${prop.key}`}
                    data-key={`input-${prop.key}`}
                    defaultValue={prop.key}
                    inputProps={{ readOnly: true }}
                    //onChange={handleChange}
                    //onFocus={handleFocus}
                    helperText={'The unique key of the property'}
                  />
                </Grid>
                <Grid item xs={6}>
                  <TextField
                    fullWidth
                    //error={store?.formValidation?.propMessages?.[prop.key] !== undefined}
                    label={`property label`}
                    name={`input-proplabbel`}
                    variant='standard'
                    key={`input-${prop.key}-label`}
                    data-key={`input-${prop.key}-label`}
                    defaultValue={prop.label}
                    onChange={e => handleChange('label', e.target.value)}
                    //onFocus={handleFocus}
                    helperText={'The Label that will appear for the property'}
                  />
                </Grid>
                <Grid item xs={4}>
                  <TextField
                    fullWidth
                    sx={{ marginTop: '20px' }}
                    //error={store?.formValidation?.propMessages?.[prop.key] !== undefined}
                    label={`property type`}
                    name={`input-proptype`}
                    variant='standard'
                    key={`input-${prop.key}-type`}
                    data-key={`input-${prop.key}-type`}
                    defaultValue={prop.type}
                    onChange={e => handleChange('type', e.target.value)}
                    //onFocus={handleFocus}
                  />
                </Grid>
                <Grid item xs={4}>
                  <TextField
                    fullWidth
                    sx={{ marginTop: '20px' }}
                    type='number'
                    //error={store?.formValidation?.propMessages?.[prop.key] !== undefined}
                    label={`property column size 1 to 12`}
                    name={`input-propcolsize`}
                    variant='standard'
                    key={`input-${prop.key}-colsize`}
                    data-key={`input-${prop.key}-colsize`}
                    defaultValue={prop?.colsize}
                    onChange={e => handleChange('colsize', e.target.value)}
                    //onFocus={handleFocus}
                  />
                </Grid>
                <Grid item xs={4}>
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <FormControlLabel
                      sx={{ marginTop: '20px' }}
                      control={
                        <Checkbox
                          checked={false}
                          //onChange={handleChange}
                        />
                      }
                      label={`is read only`}
                    />
                  </div>
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    sx={{ marginTop: '20px' }}
                    //error={store?.formValidation?.propMessages?.[prop.key] !== undefined}
                    label={`info text`}
                    name={`input-proptype`}
                    variant='standard'
                    key={`input-${prop.key}-infotext`}
                    data-key={`input-${prop.key}-infotext`}
                    defaultValue={prop?.infotext}
                    onChange={e => handleChange('infotext', e.target.value)}
                    //onFocus={handleFocus}
                  />
                </Grid>
              </Grid>
            </TabPanel>
          </TabContext>
        </Box>
      </DialogContent>
      <DialogActions
        sx={{
          justifyContent: 'center',
          px: theme => [`${theme.spacing(5)} !important`, `${theme.spacing(15)} !important`],
          pb: theme => [`${theme.spacing(8)} !important`, `${theme.spacing(12.5)} !important`]
        }}
      ></DialogActions>
    </Dialog>
  )
}

export default InputControlEditDialog
