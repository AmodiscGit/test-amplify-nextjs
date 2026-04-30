import { useState, useEffect, useRef } from 'react'

import Button from '@mui/material/Button'
import Box from '@mui/material/Box'
import Grid from '@mui/material/Grid'

import FormControlLabel from '@mui/material/FormControlLabel'
import TextField from '@mui/material/TextField'
import Checkbox from '@mui/material/Checkbox'
import Tab from '@mui/material/Tab'
import TabList from '@mui/lab/TabList'
import TabPanel from '@mui/lab/TabPanel'
import TabContext from '@mui/lab/TabContext'
import ErrorBoundary from 'src/s48/Admin/s48ViewsDynamic/ErrorBoundary'
import JSONEditor from './JSONEditor'

export const ValidationEditor = props => {
  const { prop } = props
  const [editTab, setEditTab] = useState('EDITOR')

  const tabChange = (event, value) => {
    setEditTab(value)
  }

  const validationJSONString = () => {
    if (prop?.validation) {
      return JSON.stringify(prop.validation)
    }
    return '{}'
  }

  return (
    <Box sx={{ mb: 4, textAlign: 'center' }}>
      <TabContext value={editTab}>
        <TabList
          onChange={tabChange}
          variant='fullWidth'
          aria-label='validation tabs'
          sx={{
            '.MuiTabs-flexContainer': {
              width: '100%'
            },
            '.MuiTab-root': {
              // targeting the root of the Tab component
              flexGrow: 1,
              maxWidth: 'none' // this prevents the Tab from having a maximum width
            }
          }}
        >
          <Tab value='EDITOR' label='Editor' sx={{ flexGrow: 1 }} />
          <Tab value='JSON' label='JSON' sx={{ flexGrow: 1 }} />
        </TabList>
        <TabPanel value='EDITOR' sx={{ width: '100%' }}>
          <Grid container spacing={1} sx={{ width: '100%' }}>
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
                  label={`mandatory`}
                />
              </div>
            </Grid>
            <Grid item xs={8}>
              <TextField
                fullWidth
                sx={{ marginTop: '10px' }}
                //error={store?.formValidation?.propMessages?.[prop.key] !== undefined}
                label={`Mandatory message`}
                name={`input-proptype`}
                variant='standard'
                //key={`input-${prop.key}-infotext`}
                //data-key={`input-${prop.key}-infotext`}
                //defaultValue={prop?.infotext}
                //onChange={(e) => handleChange('infotext', e.target.value)}
                //onFocus={handleFocus}
              />
            </Grid>
          </Grid>
        </TabPanel>
        <TabPanel value='JSON' sx={{ width: '100%' }}>
          <Grid container spacing={0} sx={{ width: '100%' }}>
            <Grid item xs={12}>
              <JSONEditor json={validationJSONString()} />
            </Grid>
          </Grid>
        </TabPanel>
      </TabContext>
    </Box>
  )
}

export default ValidationEditor
