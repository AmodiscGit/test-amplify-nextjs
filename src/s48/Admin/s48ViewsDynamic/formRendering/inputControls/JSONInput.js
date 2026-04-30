import { useState, useEffect } from 'react'

import Button from '@mui/material/Button'
import Box from '@mui/material/Box'
import Grid from '@mui/material/Grid'
import Typography from '@mui/material/Typography'
import TextField from '@mui/material/TextField'
import Tab from '@mui/material/Tab'
import TabList from '@mui/lab/TabList'
import TabPanel from '@mui/lab/TabPanel'
import TabContext from '@mui/lab/TabContext'

import dynamic from 'next/dynamic'
const ReactJson = dynamic(() => import('react-json-view'), { ssr: false })

const jsonEdit = (key, value, setProperty, prop) => {
  //console.log("jsonEdit. value", value)
  try {
    const newJSON = JSON.stringify(value.updated_src)
    setProperty(key, newJSON, prop)
  } catch (error) {
    console.error(`Failed to stringify JSON for property. ${key}`)
  }
}

export const JSONInput = (props) => {
  const { prop, setProperty, formObject, designMode } = props
  let JSONData = {}
  let JSONError = false
  try {

    const objectJSON = formObject[prop.key]
    if (objectJSON) {
      JSONData = JSON.parse(formObject[prop.key])
    }
  } catch (error) {
    JSONError = true
    console.log(`Could not parse JSON property ${prop.key}`)
  }

  //console.log("JSON Data", JSONData)

  const [tabValue, setTabValue] = useState('JSON')
  const [textValue, _setTextValue] = useState('')

  const setTextValue = (value) => {
    _setTextValue(value)
    try {
      const json = JSON.parse(value)
      //console.log("textValue. valid JSON", value)
      setIsValidJSON(true)
    } catch (error) {
      //console.log("textValue. INVALID JSON", value)
      setIsValidJSON(false)
    }
  }
  const [isValidJSON, setIsValidJSON] = useState(true)

  const handleChange = (event, newValue) => {
    setTabValue(newValue)
  }

  const applyJSON = () => {
    if (isValidJSON === true) {
      setProperty(prop.key, textValue, prop)
      setTabValue("JSON")
    }
  }
  return (
    <TabContext value={tabValue}>
      <Grid container spacing={2}>
        <Grid item xs={12}>
          <Typography>X{prop?.label ?? prop.key}</Typography>
          {JSONError === true ? (<Typography>COULD NOT PARSE JSON</Typography>) : null}
        </Grid>
        <Grid item xs={12}>
          <Box sx={{ display: 'flex', width: '100%' }}>
            <TabList orientation='vertical' onChange={handleChange} aria-label='vertical tabs example'>
              <Tab value='JSON' label='JSON' />
              <Tab value='TEXT' label='TEXT' />
            </TabList>
            <TabPanel value='JSON' sx={{ width: '100%' }}>
              <ReactJson
                src={JSONData}
                theme="monokai"
                key={`json-${prop.key}-${formObject.vid}`}
                name={false}
                indentWidth={2}
                onEdit={(edit) => jsonEdit(prop.key, edit, setProperty, prop)}
                onAdd={(add) => jsonEdit(prop.key, add, setProperty, prop)}
                onDelete={(del) => jsonEdit(prop.key, del, setProperty, prop)}
              />
            </TabPanel>
            <TabPanel value='TEXT' sx={{ width: '100%' }}>
              <TextField
                fullWidth
                variant="standard"
                label={`${prop?.label ?? prop.key} (${prop.type})`}
                key={`input-${prop.key}`}
                defaultValue={formObject[prop.key] || 'NO DATA'}
                multiline
                maxRows={20}
                onChange={(evt) => setTextValue(evt.target.value)}
              />
              {isValidJSON === true ? (<Button onClick={() => applyJSON()}>Done</Button>) : (<Typography variant="body2" color="error">Invalid JSON</Typography>)}
            </TabPanel>
          </Box>
        </Grid>
      </Grid>
    </TabContext>
  )
}

export default JSONInput
