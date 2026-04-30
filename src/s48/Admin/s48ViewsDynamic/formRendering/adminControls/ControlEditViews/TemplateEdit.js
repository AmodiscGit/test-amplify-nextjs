import { useState, useEffect } from 'react'
import { useDispatch } from 'react-redux'
import Typography from '@mui/material/Typography'
import Box from '@mui/material/Box'
import Grid from '@mui/material/Grid'
import Tab from '@mui/material/Tab'
import TabList from '@mui/lab/TabList'
import TabPanel from '@mui/lab/TabPanel'
import TabContext from '@mui/lab/TabContext'

import JSONEditor from './JSONEditor'

export const TemplateEdit = props => {
  const { store } = props
  const dispatch = useDispatch()
  const [propertyTab, setPropertyTab] = useState('EDITED')

  const setEditTemplate = value => {
    console.log(`setEditTemplate`, value)
    //dispatch(storeFuncs.updateTemplate({ prop: value, stateName: store.stateName }))
  }

  const tabChange = (event, value) => {
    setPropertyTab(value)
  }

  return (
    <Box sx={{ display: 'flex' }}>
      <TabContext value={propertyTab}>
        <Box sx={{}}>
          <TabList
            orientation='vertical'
            onChange={tabChange}
            sx={{
              '.MuiTabs-flexContainer': {
                flexDirection: 'column'
              },
              marginLeft: '-10px',
              width: '100%' // Adjust the width as needed
            }}
          >
            <Tab value='EDITED' label='Edited' />
            <Tab value='ORIGINAL' label='Original' />
          </TabList>
        </Box>
        <TabPanel value='ORIGINAL' sx={{ width: '100%' }}>
          {store?.propEditing?.originalTemplate ? (
            <JSONEditor object={store.propEditing.originalTemplate} returnObject={null} />
          ) : null}
        </TabPanel>
        <TabPanel value='EDITED' sx={{ width: '100%', maxHeight: 'calc(100vh - 300px)', overflow: 'auto' }}>
          {store?.propEditing?.editTemplate ? (
            <JSONEditor object={store.propEditing.editTemplate} returnObject={setEditTemplate} />
          ) : null}
        </TabPanel>
      </TabContext>
    </Box>
  )
}

export default TemplateEdit
