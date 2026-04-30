// ** React Imports
import { useEffect, useState, forwardRef, useCallback } from 'react'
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
import Checkbox from '@mui/material/Checkbox'
import FormGroup from '@mui/material/FormGroup'
import FormControlLabel from '@mui/material/FormControlLabel'
import Grid from '@mui/material/Grid'
import IconButton from '@mui/material/IconButton'
import Fade from '@mui/material/Fade'

// ** Styles Import
import 'react-credit-cards/es/styles-compiled.css'

// ** Icon Imports
import Icon from 'src/@core/components/icon'

import SubNavActionList from './SubNavActionList'
import JSONMiniEditor from '../JSONMiniEditor'
import SideBarNavItem from './SideBarNavItem'
import TabContext from '@mui/lab/TabContext'
import TabList from '@mui/lab/TabList'
import TabPanel from '@mui/lab/TabPanel'
import Editor from '@monaco-editor/react'

const Transition = forwardRef(function Transition(props, ref) {
  return <Fade ref={ref} {...props} />
})

const SubNavEditorDialog = props => {
  const { formObject, closeModal, dialogUpdate } = props
  //console.log(`SubNavEditorDialog formObject`, formObject)

  // ** States
  const [editItem, setEditItem] = useState()
  const [editJSON, setEditJSON] = useState()
  const [activeTab, setActiveTab] = useState('props')
  const [jsonError, setJsonError] = useState(null)

  const theme = useTheme()
  const { direction } = theme
  const popperPlacement = direction === 'ltr' ? 'bottom-start' : 'bottom-end'

  useEffect(() => {
    //a null is passed in for anew object
    //console.log(`ActionDialog item`, props?.item)
    if (props.item) {
      const clone = cloneDeep(props.item)
      // console.log("clone of item", clone)
      setEditItem(clone)
    } else {
      setEditItem(newItemTemplate)
    }
  }, [props.item])

  useEffect(() => {
    // sync structure object -> raw json when properties change (avoid loop if tab is JSON and user typing)
    if (activeTab !== 'json') {
      try {
        setEditJSON(JSON.stringify(editItem, null, 2))
      } catch (e) {
        // ignore
      }
    }
  }, [editItem, activeTab])

  useEffect(() => {
    // console.log(`editJSON`, editJSON)
  }, [editJSON])

  const handleChange = event => {
    //console.log(`handleChange`, event)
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

  const handleActionChange = props => {
    //console.log('Selected actions changed', props)
    //console.log(`handleCheckChange name, value `, name, checked)
    setEditItem(prevState => ({
      ...prevState,
      ['actions']: props
    }))
  }

  const handleBlur = () => console.log(`handleBlur`)

  const handleSubmit = () => {
    if (activeTab === 'json') {
      // attempt parse first
      try {
        const parsed = JSON.parse(editJSON)
        setEditItem(parsed)
        dialogUpdate(parsed)
        closeModal()
      } catch (e) {
        setJsonError(e.message)
        return
      }
    } else {
      dialogUpdate(editItem)
      closeModal()
    }
  }

  const handleClose = () => {
    closeModal()
  }

  const updateObject = value => {
    setEditItem(prevState => ({
      ...prevState,
      object: value
    }))
  }

  const tableColOptions = () => {
    //console.log(`tableColOptions`, formObject?.modulecolumns);

    if (formObject?.modulecolumns) {
      let modColumns = null
      try {
        modColumns = JSON.parse(formObject.modulecolumns)
      } catch (error) {
        console.error(`Error parsing modulecolumns:`, error, formObject.modulecolumns)
        return [] // Return an empty array to ensure React doesn't crash
      }

      if (modColumns) {
        return Object.keys(modColumns).map(name => (
          <MenuItem key={name} value={name}>
            {name}
          </MenuItem>
        ))
      }
    }
    return [] // Ensure you always return a valid React element or null
  }

  const handleTabChange = (e, value) => {
    setActiveTab(value)
    if (value === 'json') {
      // ensure latest props reflected
      try {
        setEditJSON(JSON.stringify(editItem, null, 2))
      } catch {}
    } else if (value === 'props') {
      // if coming back from json attempt parse to keep edits
      try {
        if (editJSON) setEditItem(JSON.parse(editJSON))
        setJsonError(null)
      } catch (e) {
        setJsonError(e.message)
      }
    }
  }

  const handleJsonChange = useCallback(value => {
    setEditJSON(value)
    // optimistic parse to show errors live
    try {
      JSON.parse(value)
      setJsonError(null)
    } catch (e) {
      setJsonError(e.message)
    }
  }, [])

  return (
    <>
      {/* <IconButton size='small' onClick={handleClose} sx={{ position: 'absolute', right: '1rem', top: '1rem' }}>
        <Icon icon='tabler:x' />
      </IconButton> */}
      <Box sx={{ mb: 4, textAlign: 'center' }}>
        <Typography variant='h5' sx={{ mb: 3 }}>
          Module Sub Nav Details
        </Typography>
        <TabContext value={activeTab}>
          <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 2 }}>
            <TabList onChange={handleTabChange} aria-label='Subnav edit tabs' variant='scrollable'>
              <Tab label='Properties' value='props' />
              <Tab label='JSON' value='json' />
            </TabList>
          </Box>
          <TabPanel value='props' sx={{ p: 0 }}>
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
                      <Grid item xs={6}>
                        <TextField
                          fullWidth
                          variant='standard'
                          margin='normal'
                          label='Name'
                          name='name'
                          defaultValue={props?.item?.name}
                          onChange={handleChange}
                        />
                      </Grid>
                      <Grid item xs={6}>
                        <TextField
                          fullWidth
                          variant='standard'
                          margin='normal'
                          label='Icon'
                          name='icon'
                          defaultValue={props?.item?.icon}
                          onChange={handleChange}
                        />
                      </Grid>
                      <Grid item xs={4} sx={{ marginTop: '16px' }}>
                        <FormControl fullWidth>
                          <InputLabel sx={{ marginLeft: '-14px' }} id='action-label'>
                            Content area type
                          </InputLabel>
                          <Select
                            labelId='action-label'
                            defaultValue={props?.item?.contentArea || 'table'}
                            variant='standard'
                            label='Content area type'
                            onChange={handleChange}
                            name='contentArea'
                          >
                            <MenuItem value=''>select</MenuItem>
                            <MenuItem value='table'>table</MenuItem>
                            <MenuItem value='tree'>tree</MenuItem>
                            <MenuItem value='custom'>custom</MenuItem>
                          </Select>
                        </FormControl>
                      </Grid>
                      <Grid item xs={4} sx={{ marginTop: '16px' }}>
                        <FormControl fullWidth>
                          <InputLabel sx={{ marginLeft: '-14px' }} id='column-definition-label'>
                            Column definition
                          </InputLabel>
                          <Select
                            labelId='column-definition-label'
                            defaultValue={props?.item?.tableColumns || 'module default'}
                            variant='standard'
                            label='Column definitions'
                            onChange={handleChange}
                            name='tableColumns'
                          >
                            <MenuItem value=''>select</MenuItem>
                            {tableColOptions()}
                          </Select>
                        </FormControl>
                      </Grid>
                      <Grid item xs={4} sx={{ marginTop: '28px' }}>
                        <FormGroup row sx={{ marginLeft: '20px' }}>
                          <FormControlLabel
                            label='Show count'
                            fontSize='small'
                            control={
                              <Checkbox
                                name='showCount'
                                checked={editItem?.showCount === true}
                                onChange={handleCheckChange}
                              />
                            }
                          />
                        </FormGroup>
                      </Grid>
                      {props?.item?.contentArea === 'custom' ? (
                        <Grid item xs={12} sx={{ marginTop: '0px' }}>
                          <TextField
                            fullWidth
                            variant='standard'
                            margin='normal'
                            label='Custom control'
                            name='customControl'
                            defaultValue={props?.item?.customControl}
                            onChange={handleChange}
                          />
                        </Grid>
                      ) : null}

                      <Grid item xs={4} sx={{ marginTop: '28px' }}>
                        <FormGroup row sx={{ marginLeft: '20px' }}>
                          <FormControlLabel
                            label='Hide search bar'
                            fontSize='small'
                            control={
                              <Checkbox
                                name='hideSearch'
                                checked={editItem?.hideSearch === true}
                                onChange={handleCheckChange}
                              />
                            }
                          />
                        </FormGroup>
                      </Grid>
                      <Grid item xs={4} sx={{ marginTop: '28px' }}>
                        <FormGroup row sx={{ marginLeft: '20px' }}>
                          <FormControlLabel
                            label='Hide path bar'
                            fontSize='small'
                            control={
                              <Checkbox
                                name='hidePath'
                                checked={editItem?.hidePath === true}
                                onChange={handleCheckChange}
                              />
                            }
                          />
                        </FormGroup>
                      </Grid>
                      <Grid item xs={4} sx={{ marginTop: '28px' }}>
                        <FormGroup row sx={{ marginLeft: '20px' }}>
                          <FormControlLabel
                            label='Hide if none'
                            fontSize='small'
                            control={
                              <Checkbox
                                name='hideIfNone'
                                checked={editItem?.hideIfNone === true}
                                onChange={handleCheckChange}
                              />
                            }
                          />
                        </FormGroup>
                      </Grid>
                    </Grid>
                  </AccordionDetails>
                </Accordion>
                <Accordion sx={{ padding: '10px' }} expanded={true}>
                  <AccordionSummary
                    id={`searchAccordion`}
                    sx={{ height: '30px' }}
                    aria-controls={`searchAccordion`}
                    title='Search parameters'
                    expandIcon={<Icon fontSize='1rem' icon='tabler:chevron-down' />}
                  >
                    <Typography>Search parameters</Typography>
                  </AccordionSummary>
                  <AccordionDetails>
                    <Grid container spacing={2}>
                      <Grid item xs={6} sx={{ marginTop: '16px' }}>
                        <FormControl fullWidth>
                          <InputLabel id='action-label' sx={{ marginLeft: '-14px' }}>
                            Type
                          </InputLabel>
                          <Select
                            labelId='action-label'
                            defaultValue={props?.item?.type || 'nameSpace'}
                            variant='standard'
                            label='Type'
                            onChange={handleChange}
                            name='type'
                          >
                            <MenuItem value=''>select</MenuItem>
                            <MenuItem value='nameSpace'>nameSpace</MenuItem>
                            <MenuItem value='parentId'>parentId</MenuItem>
                            <MenuItem value='silo'>silo</MenuItem>
                            <MenuItem value='workflow'>workflow</MenuItem>
                            <MenuItem value='node'>workflow node</MenuItem>
                            <MenuItem value='assigned'>assigned to me</MenuItem>
                          </Select>
                        </FormControl>
                      </Grid>
                      <Grid item xs={6}>
                        <TextField
                          fullWidth
                          variant='standard'
                          margin='normal'
                          label='Type Filter'
                          name='typeFilter'
                          defaultValue={props?.item?.typeFilter}
                          onChange={handleChange}
                        />
                      </Grid>
                    </Grid>
                  </AccordionDetails>
                </Accordion>
                <Accordion sx={{ padding: '10px' }} expanded={true}>
                  <AccordionSummary
                    id={`actionsAccordion`}
                    sx={{ height: '30px' }}
                    aria-controls={`actionsAccordion`}
                    title='Actions'
                    expandIcon={<Icon fontSize='1rem' icon='tabler:chevron-down' />}
                  >
                    <Typography>Actions</Typography>
                  </AccordionSummary>
                  <AccordionDetails>
                    <Grid item xs={12}>
                      <SubNavActionList {...props} handleActionChange={handleActionChange} />
                    </Grid>
                  </AccordionDetails>
                </Accordion>
              </Grid>

              <Grid item xs={4} sx={{ padding: '5px' }}>
                <Accordion sx={{ padding: '10px' }} expanded={true}>
                  <Typography variant='caption'>Preview: </Typography>
                  <JSONMiniEditor editJSON={editJSON} setEditJSON={setEditJSON} />
                </Accordion>
              </Grid>
            </Grid>
          </TabPanel>
          <TabPanel value='json' sx={{ p: 0 }}>
            <Box sx={{ textAlign: 'left' }}>
              <Typography variant='caption' sx={{ mb: 1, display: 'block' }}>
                Raw JSON (direct edit). Changes here will overwrite property fields when you switch back or apply.
              </Typography>
              <Box sx={{ border: theme => `1px solid ${theme.palette.divider}`, borderRadius: 1, overflow: 'hidden' }}>
                <Editor
                  height='400px'
                  defaultLanguage='json'
                  value={editJSON}
                  onChange={handleJsonChange}
                  theme='vs-dark'
                  options={{
                    minimap: { enabled: false },
                    scrollBeyondLastLine: false,
                    wordWrap: 'on',
                    fontSize: 13,
                    automaticLayout: true
                  }}
                />
              </Box>
              {jsonError ? (
                <Typography color='error' variant='caption' sx={{ mt: 1, display: 'block' }}>
                  JSON Parse Error: {jsonError}
                </Typography>
              ) : null}
            </Box>
          </TabPanel>
        </TabContext>
        <Grid
          item
          xs={12}
          sx={{
            justifyContent: 'center',
            px: theme => [`${theme.spacing(5)} !important`, `${theme.spacing(15)} !important`],
            pb: theme => [`${theme.spacing(8)} !important`, `${theme.spacing(12.5)} !important`]
          }}
        >
          <Button
            variant='contained'
            sx={{ mr: 1 }}
            onClick={handleSubmit}
            disabled={activeTab === 'json' && !!jsonError}
          >
            Apply changes
          </Button>
          <Button variant='outlined' color='secondary' onClick={handleClose}>
            Cancel
          </Button>
        </Grid>
      </Box>
    </>
  )
}

export default SubNavEditorDialog
