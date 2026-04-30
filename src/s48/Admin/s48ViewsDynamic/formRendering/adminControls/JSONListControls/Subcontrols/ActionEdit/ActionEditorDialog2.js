// ** React Imports
import { useEffect, useState, forwardRef } from 'react'
import { cloneDeep } from 'lodash'

// ** MUI Imports
import { styled } from '@mui/material/styles'
import { useTheme } from '@mui/material/styles'
import {
  AccordionSummary,
  AccordionDetails,
  Box,
  Button,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  Tab,
  TextField,
  Typography,
  Accordion
} from '@mui/material'
import Grid from '@mui/material/Grid'
import IconButton from '@mui/material/IconButton'
import Fade from '@mui/material/Fade'
import Dialog from '@mui/material/Dialog'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import Checkbox from '@mui/material/Checkbox'
import FormGroup from '@mui/material/FormGroup'
import FormControlLabel from '@mui/material/FormControlLabel'

// ** Styles Import
import 'react-credit-cards/es/styles-compiled.css'

// ** Icon Imports
import Icon from 'src/@core/components/icon'

import ObjectEditor from '../ObjectEditor'
import JSONMiniEditor from '../JSONMiniEditor'
import WorkflowLookup from '../../../LookupControls/WorkflowLookup'

const Transition = forwardRef(function Transition(props, ref) {
  return <Fade ref={ref} {...props} />
})

const ActionEditorDialog = props => {
  const { show, setShow, dialogUpdate, controlVariant } = props
  console.log(`ActionEditorDialog controlVariant`, controlVariant)

  // ** States
  const [editItem, setEditItem] = useState()
  const [editJSON, setEditJSON] = useState()
  const [workflowIdValue, setWorkflowIdValue] = useState(null)

  const theme = useTheme()
  const { direction } = theme
  const popperPlacement = direction === 'ltr' ? 'bottom-start' : 'bottom-end'

  useEffect(() => {
    //a null is passed in for anew object
    console.log(`ActionDialog item`, props?.item)
    if (props.item) {
      const clone = cloneDeep(props.item)
      console.log('clone of item', clone)
      setEditItem(clone)
    }
  }, [])

  useEffect(() => {
    console.log(`editItem`, editItem)
    setEditJSON(JSON.stringify(editItem))
  }, [editItem])

  useEffect(() => {
    console.log(`editJSON`, editJSON)
  }, [editJSON])

  useEffect(() => {
    console.log(`Action type changed`)
  }, [props?.item?.action])

  useEffect(() => {
    if (workflowIdValue) {
      setEditItem(prevState => ({
        ...prevState,
        ['wfId']: workflowIdValue
      }))
    }
  }, [workflowIdValue])

  const handleChange = event => {
    const { name, value } = event.target
    setEditItem(prevState => ({
      ...prevState,
      [name]: value
    }))
  }

  const handleCheckChange = event => {
    // console.log(`handleCheckChange event`, event)
    const { name, checked } = event.target
    //console.log(`handleCheckChange name, value `, name, checked)
    setEditItem(prevState => ({
      ...prevState,
      [name]: checked
    }))
  }

  const handleBlur = () => console.log(`handleBlur`)

  const handleSubmit = () => {
    console.log(`handleSubmit dialog`, editItem)
    dialogUpdate(editItem)
    setShow(false)
  }

  const handleClose = () => {
    setShow(false)
  }

  const updateObject = value => {
    setEditItem(prevState => ({
      ...prevState,
      object: value
    }))
  }

  return (
    <Dialog
      fullWidth
      open={show}
      maxWidth='lg'
      scroll='body'
      onClose={handleClose}
      onBackdropClick={handleClose}
      TransitionComponent={Transition}
      PaperProps={{
        style: {
          background: 'linear-gradient(to bottom, #ffffff, #f7f7f7)',
          position: 'absolute',
          top: -20,
          right: -20, // Aligns the modal to the right
          height: 'calc(100vh - 30px)', // Makes the modal take the full height of the window
          width: '975px', // Adjust width as needed
          overflow: 'hidden'
        }
      }}
    >
      <DialogContent
      // sx={{
      //   position: 'relative',
      //   pb: theme => `${theme.spacing(8)} !important`,
      //   px: theme => [`${theme.spacing(5)} !important`, `${theme.spacing(15)} !important`],
      //   pt: theme => [`${theme.spacing(8)} !important`, `${theme.spacing(12.5)} !important`],
      //   overflow: 'visible'
      // }}
      >
        <IconButton size='small' onClick={handleClose} sx={{ position: 'absolute', right: '1rem', top: '1rem' }}>
          <Icon icon='tabler:x' />
        </IconButton>
        <Box sx={{ mb: 4, textAlign: 'center' }}>
          <Typography variant='h5' sx={{ mb: 3 }}>
            Action Button Details
          </Typography>

          <Grid container spacing={2}>
            <Grid item xs={8}>
              <Accordion sx={{ padding: '10px' }} expanded={true}>
                <AccordionSummary
                  id={`propsAccordion`}
                  sx={{ height: '30px' }}
                  aria-controls={`propsAccordion`}
                  title='Settings'
                  expandIcon={<Icon fontSize='1rem' icon='tabler:chevron-down' />}
                >
                  <Typography>Settings</Typography>
                </AccordionSummary>
                <AccordionDetails>
                  <Grid container spacing={2}>
                    <Grid item xs={12}>
                      {' '}
                      <TextField
                        fullWidth
                        variant='standard'
                        margin='normal'
                        label='Button Text'
                        name='text'
                        defaultValue={props?.item?.text}
                        onChange={handleChange}
                      />
                    </Grid>

                    <Grid item xs={4}>
                      <FormControl fullWidth>
                        <InputLabel id='action-label'>Action</InputLabel>
                        <Select
                          labelId='action-label'
                          defaultValue={props?.item?.action}
                          variant='standard'
                          label='Action'
                          onChange={handleChange}
                          name='action'
                        >
                          {controlVariant === 'nameSpace' ? (
                            <MenuItem value='createChild'>Create child</MenuItem>
                          ) : null}
                          {controlVariant === 'nameSpace' ? <MenuItem value='transform'>Transform</MenuItem> : null}
                          {controlVariant === 'nameSpace' ? <MenuItem value='archive'>Archive</MenuItem> : null}
                          {controlVariant !== 'nameSpace' ? <MenuItem value='create'>Create</MenuItem> : null}
                          <MenuItem value='invoke'>Invoke</MenuItem>
                          <MenuItem value='invokeWorkflow'>Workflow</MenuItem>
                        </Select>
                      </FormControl>
                    </Grid>
                    <Grid item xs={4}>
                      {' '}
                      <FormControl fullWidth>
                        <InputLabel id='color-label'>Color</InputLabel>
                        <Select
                          labelId='color-label'
                          defaultValue={props?.item?.color}
                          variant='standard'
                          label='Color'
                          onChange={handleChange}
                          name='color'
                        >
                          <MenuItem value='primary'>Primary</MenuItem>
                          <MenuItem value='secondary'>Secondary</MenuItem>
                          <MenuItem value='error'>Error</MenuItem>
                          <MenuItem value='info'>Info</MenuItem>
                          <MenuItem value='success'>Success</MenuItem>
                          <MenuItem value='warning'>Warning</MenuItem>
                        </Select>
                      </FormControl>
                    </Grid>
                    <Grid item xs={4}>
                      <FormControl fullWidth>
                        <InputLabel id='variant-label'>Variant</InputLabel>
                        <Select
                          labelId='variant-label'
                          defaultValue={props?.item?.variant}
                          variant='standard'
                          label='Variant'
                          onChange={handleChange}
                          name='variant'
                        >
                          <MenuItem value='contained'>Contained</MenuItem>
                          <MenuItem value='outlined'>Outlined</MenuItem>
                          <MenuItem value='text'>Text</MenuItem>
                        </Select>
                      </FormControl>
                    </Grid>
                    {controlVariant === 'nameSpace' ? (
                      <>
                        <Grid item xs={4}>
                          {' '}
                          <FormGroup row sx={{ marginLeft: '20px', marginTop: '20px' }}>
                            <FormControlLabel
                              label='Show Non edit'
                              fontSize='small'
                              control={
                                <Checkbox
                                  name='showOnNonEdit'
                                  checked={editItem?.showOnNonEdit !== false}
                                  onChange={handleCheckChange}
                                />
                              }
                            />
                          </FormGroup>
                        </Grid>
                        <Grid item xs={4}>
                          <FormGroup row sx={{ marginLeft: '20px', marginTop: '20px' }}>
                            <FormControlLabel
                              label='Show on edit'
                              fontSize='small'
                              control={
                                <Checkbox
                                  name='showOnEdit'
                                  checked={editItem?.showOnEdit === true}
                                  onChange={handleCheckChange}
                                />
                              }
                            />
                          </FormGroup>
                        </Grid>
                        <Grid item xs={4}>
                          <FormGroup row sx={{ marginLeft: '20px', marginTop: '20px' }}>
                            <FormControlLabel
                              label='On new'
                              fontSize='small'
                              control={
                                <Checkbox
                                  name='showOnNew'
                                  checked={editItem?.showOnNew === true}
                                  onChange={handleCheckChange}
                                />
                              }
                            />
                          </FormGroup>
                        </Grid>
                      </>
                    ) : null}
                  </Grid>
                </AccordionDetails>
              </Accordion>
              {editItem?.action === 'invokeWorkflow' ? (
                <Accordion sx={{ padding: '10px' }} expanded={true}>
                  <AccordionSummary
                    id={`workflowAccordion`}
                    sx={{ height: '30px' }}
                    aria-controls={`workflowAccordion`}
                    title='Workflow'
                    expandIcon={<Icon fontSize='1rem' icon='tabler:chevron-down' />}
                  >
                    <Typography>Workflow selection</Typography>
                  </AccordionSummary>
                  <AccordionDetails>
                    <WorkflowLookup sx={{ marginTop: '10px' }} value={editItem?.wfId} setValue={setWorkflowIdValue} />
                  </AccordionDetails>
                </Accordion>
              ) : null}
              <Accordion sx={{ padding: '10px' }} expanded={true}>
                <AccordionSummary
                  id={`objectsAccordion`}
                  sx={{ height: '30px' }}
                  aria-controls={`objectsAccordion`}
                  title='Properties'
                  expandIcon={<Icon fontSize='1rem' icon='tabler:chevron-down' />}
                >
                  <Typography>Properties</Typography>
                </AccordionSummary>
                <AccordionDetails>
                  <ObjectEditor object={props?.item?.object} updateObject={updateObject} />
                </AccordionDetails>
              </Accordion>
            </Grid>

            <Grid item xs={4} sx={{ padding: '5px' }}>
              <Accordion sx={{ padding: '10px' }} expanded={true}>
                <Typography variant='caption'>Preview: </Typography>
                <Button
                  size='small'
                  color={editItem?.color ?? 'primary'}
                  variant={editItem?.variant ?? 'contained'}
                  startIcon={<Icon icon={editItem?.icon} fontSize='small' />}
                >
                  {editItem?.text ?? 'ADD BUTTON TEXT!'}
                </Button>
                <JSONMiniEditor editJSON={editJSON} setEditJSON={setEditJSON} />
              </Accordion>
            </Grid>
          </Grid>
        </Box>
      </DialogContent>
      <DialogActions
        sx={{
          justifyContent: 'center',
          px: theme => [`${theme.spacing(5)} !important`, `${theme.spacing(15)} !important`],
          pb: theme => [`${theme.spacing(8)} !important`, `${theme.spacing(12.5)} !important`]
        }}
      >
        <Button variant='contained' sx={{ mr: 1 }} onClick={handleSubmit} disabled={false}>
          Apply changes
        </Button>
        <Button variant='outlined' color='secondary' onClick={handleClose}>
          Cancel
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export default ActionEditorDialog
