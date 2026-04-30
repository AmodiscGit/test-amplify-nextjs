import { useEffect, useState, useRef } from 'react'
import {
  Button,
  Stack,
  Typography,
  MenuItem,
  Chip,
  Box,
  TextField,
  Checkbox,
  RadioGroup,
  Radio,
  FormControl,
  FormControlLabel,
  FormLabel,
  Slider,
  Select,
  InputLabel
} from '@mui/material'
import Tab from '@mui/material/Tab'
import TabList from '@mui/lab/TabList'
import TabPanel from '@mui/lab/TabPanel'
import TabContext from '@mui/lab/TabContext'
import Popper from '@mui/material/Popper'
import Paper from '@mui/material/Paper'
import Alert from '@mui/material/Alert'
import IconButton from '@mui/material/IconButton'
import Icon from 'src/@core/components/icon'

import ErrorBoundary from 'src/s48/Admin/s48ViewsDynamic/ErrorBoundary'
import { useObject, useBgColor } from 'src/s48/Admin/s48Hooks/appHooks'
import PropertyStyles from './propertyEditorCommponents/PropertyStyles'
import PropertyValidations from './propertyEditorCommponents/PropertyValidations'
import PropertySimpleCalc from './propertyEditorCommponents/PropertySimpleCalc'
import PropertyConditions from './propertyEditorCommponents/PropertyConditions'
import JSONEditor from './JSONEditor'

// Define a reasonable default zIndex value
const DEFAULT_MENU_ZINDEX = 2000000 // Adjust as needed

const PropertyGenericEditorModal = props => {
  //console.log('PropertyEditorModal props', props)
  const { nameSpace, closeModal, prop, formObject, isNewProp } = props
  const { key } = prop
  let ns = nameSpace
  if (ns.indexOf('>>') > -1) {
    ns = ns.split('>>')[0].trim()
  }

  const wfNode = formObject?.nodeId ? useObject(formObject?.nodeId) : null
  const metaObject = useObject(`METADATA||${ns}`)
  const bgcolors = useBgColor()

  const [propData, setPropData] = useState(null)
  const [modeTabValue, setModeTabValue] = useState('META')
  const [JSONMaximized, setJSONMaximized] = useState(true)

  const setModeTab = (event, newValue) => {
    setModeTabValue(newValue)
  }
  const [tab, setTab] = useState('JSON')
  const [selectAnchorEl, setSelectAnchorEl] = useState(null)
  const [selectWidth, setSelectWidth] = useState(null)
  const selectRef = useRef(null)

  useEffect(() => {
    if (metaObject) {
      //console.log('##### PropertyEditorModal useEffect', metaObject?.properties)
      try {
        const metaProps = JSON.parse(metaObject?.properties)

        const findKey = (items, key) => {
          for (let item of items) {
            if (item.key === key) return item
            if (Array.isArray(item.controls)) {
              const found = findKey(item.controls, key)
              if (found) return found
            }
          }
          return null
        }
        const data = findKey(metaProps, key)
        //console.log('found property definition', data)
        setPropData(prevState => ({
          ...prevState,
          ...data
        }))
      } catch (error) {
        console.error('Error parsing metaProps in METADATA', error.message)
      }
    }
  }, [metaObject])

  // useEffect(() => {
  //   console.log('propData useEffect ', propData)
  // }, [propData])

  const setTabValue = (event, newValue) => {
    console.log('setTabValue', newValue)
    setTab(newValue)
  }

  const onChange = event => {
    console.log('onChange', event)
    const { name, value } = event.target
    setPropData(prevState => ({
      ...prevState,
      [name]: value
    }))
  }

  const handleColSizeChange = (_e, newValue) => {
    setPropData(prevState => ({
      ...prevState,
      ['colsize']: newValue
    }))
  }

  const handleStyleChange = event => {
    const { name, value } = event.target
    setPropData(prevState => ({
      ...prevState,
      style: {
        ...prevState.style,
        [name]: value
      }
    }))
  }

  const handleObjLookupChange = event => {
    const { name, value } = event.target
    setPropData(prevState => ({
      ...prevState,
      lookup: {
        ...prevState.lookup,
        [name]: value
      }
    }))
  }

  const handleValidationChange = value => {
    console.log(`handleValidationChange`, value)
    setPropData(prevState => ({
      ...prevState,
      validation: value
    }))
  }

  const handleSimpleCalcChange = value => {
    console.log(`handleSimpleCalcChange`, value)
    setPropData(prevState => ({
      ...prevState,
      calculation: value
    }))
  }

  const saveChanges = () => {
    let metaProps = metaObject?.properties
    //console.log('saveChanges', metaProps)
    try {
      metaProps = JSON.parse(metaProps)
    } catch (error) {
      //swallow error
      console.warn('Error parsing metaProps', error.message)
    }
    const newProps = replacePropByKey(metaProps, prop.key, propData)
    //console.log('newProps', newProps)
    metaObject.properties = JSON.stringify(newProps)
    // console.log(`updated metadata`, metaObject)
    metaObject.save()
    closeModal()
  }

  const replacePropByKey = (arr, key, updated) =>
    arr.map(o =>
      o.key === key ? updated : o.controls ? { ...o, controls: replacePropByKey(o.controls, key, updated) } : o
    )

  const handleSelectClick = event => {
    if (selectRef.current) {
      const { width } = selectRef.current.getBoundingClientRect()
      setSelectAnchorEl(event.currentTarget)
      setSelectWidth(width)
    }
  }

  const handleSelectClose = () => {
    setSelectAnchorEl(null)
  }

  const handleSelectChange = event => {
    const { name, value } = event.target
    setPropData(prevState => ({
      ...prevState,
      [name]: value
    }))
    handleSelectClose()
  }

  const applyFullJSONChange = value => {
    console.log('applyFullJSONChange', value)
    try {
      const parsed = JSON.parse(value)
      setPropData(prevState => ({
        ...prevState,
        ...parsed
      }))
    } catch (error) {
      console.error('applyFullJSONChange Error parsing JSON', error.message)
    }
  }

  const applyConditionsChanges = value => {
    console.log('applyConditionsChanges', value)
    try {
      const parsed = JSON.parse(value)
      setPropData(prevState => ({
        ...prevState,
        conditions: parsed
      }))
    } catch (error) {
      console.error('applyConditionsChangesError parsing JSON', error.message)
    }
  }

  const selectOpen = Boolean(selectAnchorEl)

  const NotchSlider = ({ value, onChange }) => {
    const marks = Array.from({ length: 12 }, (_, i) => ({
      value: i + 1,
      label: String(i + 1)
    }))
    return (
      <Box sx={{ width: '60%' }}>
        <Typography variant='caption' sx={{ marginBottom: '-20px' }}>
          Column width
        </Typography>
        <Slider value={value} onChange={onChange} min={1} max={12} step={1} marks={marks} valueLabelDisplay='auto' />
      </Box>
    )
  }

  return (
    <Box
      sx={{
        p: 2,
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        bgcolor: modeTabValue === 'WF' ? bgcolors.warningLight : null
      }}
    >
      <Box sx={{ flexGrow: 1, overflow: 'auto', minHeight: 0 }}>
        {JSONMaximized !== true ? (
          <>
            <Box sx={{ marginBottom: '15px' }}>
              <TabContext value={modeTabValue}>
                <TabList onChange={setModeTab}>
                  <Tab label='Metadata' value='META' />
                  {formObject?.nodeId ? <Tab label='Workflow node overrides' value='WF' /> : null}
                </TabList>
              </TabContext>
              {modeTabValue === 'WF' && wfNode ? (
                <Alert severity='warning' sx={{ marginBottom: 2 }}>
                  Editing workflow node overrides. Node name: <b>{wfNode.objName}</b>
                </Alert>
              ) : (
                <Alert severity='info' sx={{ marginBottom: 2 }}>
                  Editing meta data for {formObject.nameSpace}
                </Alert>
              )}
            </Box>
            <Stack direction={'row'} spacing={5}>
              <TextField variant='standard' label='Property Key' value={prop.key} fullWidth disabled />
              <TextField
                name='label'
                variant='standard'
                label='Label'
                value={propData?.label ?? ''}
                fullWidth
                onChange={onChange}
              />
              <FormControl fullWidth>
                <InputLabel id='type-select-label'>Type</InputLabel>
                <Select
                  labelId='type-select-label'
                  name='type'
                  ref={selectRef}
                  variant='standard'
                  value={propData?.type ?? 'STR'}
                  onClick={handleSelectClick}
                  onChange={handleSelectChange}
                  open={selectOpen}
                >
                  {['STR', 'NUM', 'BOOL', 'JSON', 'LOOKUP', 'CALCSIMPLE', 'OBJREF', 'OBJLOOKUP'].map(option => (
                    <MenuItem key={option} value={option}>
                      {option}
                    </MenuItem>
                  ))}
                </Select>
                <Popper
                  open={selectOpen}
                  anchorEl={selectAnchorEl}
                  placement='bottom-start'
                  style={{ zIndex: DEFAULT_MENU_ZINDEX }}
                >
                  <Paper
                    style={{
                      minWidth: selectWidth || 'auto'
                    }}
                  >
                    {['STR', 'NUM', 'BOOL', 'JSON', 'LOOKUP', 'CALCSIMPLE', 'OBJLOOKUP', 'OBJREF'].map(option => (
                      <MenuItem
                        key={option}
                        value={option}
                        onClick={() => handleSelectChange({ target: { name: 'type', value: option } })}
                      >
                        {option}
                      </MenuItem>
                    ))}
                  </Paper>
                </Popper>
              </FormControl>
              {propData?.type === 'STR' || propData?.type === 'TXT' ? (
                <TextField
                  name='rows'
                  type='number'
                  variant='standard'
                  label='Rows'
                  value={propData?.rows ?? 1}
                  onChange={onChange}
                />
              ) : null}
            </Stack>
            <Stack direction={'row'} spacing={5}>
              <FormControlLabel
                control={
                  <Checkbox
                    name='readonly'
                    checked={propData?.readonly ?? false}
                    onChange={event => {
                      setPropData(prevState => ({
                        ...prevState,
                        readonly: event.target.checked
                      }))
                    }}
                  />
                }
                label='read only'
              />
              <FormControlLabel
                control={
                  <Checkbox
                    name='visible'
                    checked={propData?.visible === false}
                    onChange={event => {
                      setPropData(prevState => ({
                        ...prevState,
                        visible: !event.target.checked
                      }))
                    }}
                  />
                }
                label='hidden'
              />{' '}
              <NotchSlider value={propData?.colsize ?? 12} onChange={handleColSizeChange} />
            </Stack>
          </>
        ) : null}
        {/* Tabs and IconButton aligned horizontally */}
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
          <TabContext value={tab}>
            <TabList onChange={setTabValue} sx={{ flexGrow: 1 }}>
              <Tab label='JSON' value='JSON' />
              <Tab label='Style' value='STYLE' />
              <Tab label='Permissions' value='PERMS' />
              <Tab label='Conditions' value='CONDITIONS' />
              {propData?.controls ? <Tab label='Controls' value='CONTROLS' /> : null}
            </TabList>
            {/* IconButton aligned right */}
          </TabContext>
          <Box sx={{ ml: 'auto' }}>
            <IconButton color='primary' onClick={() => setJSONMaximized(!JSONMaximized)}>
              {/* Replace with your desired icon, e.g. <FullscreenIcon /> */}
              <Icon icon={JSONMaximized ? 'mdi:fullscreen-exit' : 'mdi:fullscreen'} />
            </IconButton>
          </Box>
        </Box>
        <TabContext value={tab}>
          <TabPanel value='STYLE' sx={{ padding: 0 }}>
            <PropertyStyles handleStyleChange={handleStyleChange} onChange={onChange} propData={propData} />
          </TabPanel>
          <TabPanel value='CONDITIONS' sx={{ padding: 0 }}>
            <ErrorBoundary>
              <>
                {tab === 'CONDITIONS' ? (
                  <PropertyConditions propData={propData} applyJSONChanges={applyConditionsChanges} />
                ) : null}
              </>
            </ErrorBoundary>
          </TabPanel>
          <TabPanel value='JSON' sx={{ padding: 0 }}>
            <ErrorBoundary>
              <>{tab === 'JSON' ? <JSONEditor data={propData} applyJSONChanges={applyFullJSONChange} /> : null}</>
            </ErrorBoundary>
          </TabPanel>
        </TabContext>
      </Box>
      <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 2 }}>
        <Button variant='outlined' onClick={() => closeModal()}>
          Cancel
        </Button>{' '}
        <Button variant='contained' onClick={saveChanges} sx={{ ml: 2 }}>
          Save Changes
        </Button>
      </Box>
    </Box>
  )
}

export default PropertyGenericEditorModal
