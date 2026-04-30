import { useEffect, useState } from 'react'
import { cloneDeep } from 'lodash'
import { Box, Typography, Grid } from '@mui/material'

import TabPanel from '@mui/lab/TabPanel'
import TabContext from '@mui/lab/TabContext'
import TextField from '@mui/material/TextField'

import TypeDropDown from './TypeDropDown'
import ColsizeDropDown from './ColsizeDropDown'
import TemplateEditTabList from './TemplateEditTabList'
import RawJSONEditor from './typePanels/RawJSONEdit'
import ValidationEditor from './typePanels/ValidationEdit'

export const TemplateDesignerDialog = props => {
  const { closeModal, isOpen, item, setItem, dialogUpdate, controlKey } = props
  const [editObject, setEditObject] = useState({})
  const [tabValue, setTabValue] = useState('VALIDATION')

  useEffect(() => {
    const editChunk = extractObjectByKey(JSON.parse(item), controlKey)
    console.log('editChunk', editChunk)
    setEditObject(editChunk)
  }, [item])

  const extractObjectByKey = (jsonArray, key) => {
    let result = null

    const findByKey = array => {
      for (const obj of array) {
        if (obj.key === key) {
          result = obj
          return true // Stop searching further
        }
        if (obj.controls && Array.isArray(obj.controls)) {
          if (findByKey(obj.controls)) return true
        }
      }
      return false
    }

    findByKey(jsonArray)
    return result
  }

  const handleTabChange = (event, newValue) => {
    setTabValue(newValue)
  }

  const handleChange = event => {
    const editable = cloneDeep(editObject) //going to need to be more sophisticated with nested properties

    editable[event.target.name] = event.target.value
    setEditObject(editable)
  }

  const onTypeSelect = type => {}

  const onTypeClose = () => {}

  const onColsizeSelect = type => {}

  const onColsizeClose = () => {}

  const onCompleteJSONUpdate = () => {}

  const reinsertObjectByKey = (jsonArray, editedObject) => {
    const key = editedObject.key

    const reinsert = array => {
      for (let i = 0; i < array.length; i++) {
        if (array[i].key === key) {
          array[i] = editedObject // Replace the object
          return true // Stop searching further
        }
        if (array[i].controls && Array.isArray(array[i].controls)) {
          if (reinsert(array[i].controls)) return true
        }
        return false
      }

      reinsert(jsonArray)
      return jsonArray
    }
  }

  return (
    <Box>
      <Typography>Editing control: {editObject?.label ?? controlKey}</Typography>
      <Grid container spacing={2} sx={{ mt: 2 }}>
        <Grid item xs={4}>
          <TextField
            fullWidth
            variant='standard'
            type='string'
            label='Property Key'
            name='key'
            value={editObject?.key ?? ''}
            onChange={handleChange}
            // errorStyle={errorStyle('currencyPrice')}
            // error={hasError('currencyPrice') === true}
          />{' '}
        </Grid>
        <Grid item xs={4}>
          <TextField
            fullWidth
            variant='standard'
            type='string'
            label='Label'
            name='label'
            value={editObject?.label ?? ''}
            onChange={handleChange}
            // errorStyle={errorStyle('currencyPrice')}
            // error={hasError('currencyPrice') === true}
          />{' '}
        </Grid>
        <Grid item xs={2}>
          <TypeDropDown value={editObject?.type} onSelect={onTypeSelect} onClose={onTypeClose} />
        </Grid>
        <Grid item xs={2}>
          <ColsizeDropDown value={editObject?.colsize ?? '12'} onSelect={onColsizeSelect} onClose={onColsizeClose} />
        </Grid>
      </Grid>
      <Box sx={{ mt: 3 }}>
        <TabContext value={tabValue}>
          <TemplateEditTabList controlType={editObject?.type} handleTabChange={handleTabChange} />
          <TabPanel value='JSON'>
            <RawJSONEditor value={editObject} label={'Complete JSON'} onApply={onCompleteJSONUpdate} />
          </TabPanel>
          <TabPanel value='VALIDATION' sx={{ padding: '0px' }}>
            <ValidationEditor value={editObject} />
          </TabPanel>
        </TabContext>
      </Box>
    </Box>
  )
}

export default TemplateDesignerDialog
