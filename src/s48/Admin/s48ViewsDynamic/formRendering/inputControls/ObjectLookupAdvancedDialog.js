import { useState, useEffect } from 'react'
import Grid from '@mui/material/Grid'
import Stack from '@mui/material/Stack'
import Tab, { tabClasses } from '@mui/material/Tab'

import Typography from '@mui/material/Typography'
import TabContext from '@mui/lab/TabContext'
import IconButton from '@mui/material/IconButton'

// ** Icon Imports
import Icon from 'src/@core/components/icon'
import TabList from '@mui/lab/TabList'

import { useLists, useWindowManager } from 'src/s48/Admin/s48Hooks/appHooks'
import PerfectScrollbar from 'react-perfect-scrollbar'
import 'react-perfect-scrollbar/dist/css/styles.css'
import { TextField } from '@mui/material'

const ObjectLookupAdvancedDialog = props => {
  //console.log('ObjectLookupAdvancedDialog props:', props)
  const [tab, setTab] = useState('0')

  const [searchString, setSearchString] = useState('')
  const [searchCount, setSearchCount] = useState(0)
  const { openWindow } = useWindowManager()
  const [selectedConfig, setSelectedConfig] = useState(props?.prop?.lookupAdvanced?.lookups?.[0])

  const lookupConfig = props?.prop?.lookupAdvanced?.lookups || []

  const lt = selectedConfig?.listType ?? props?.prop?.lookupAdvanced?.lookups?.[0]?.listType
  const pk = selectedConfig?.primaryKey ?? props?.prop?.lookupAdvanced?.lookups?.[0]?.primaryKey

  const tabListing = useLists({
    listType: lt,
    primaryKey: pk,
    debugLogs: false,
    // normalized mirrors where inferable
    parentId: lt === 'parentLists' || lt === 'parentListsNameSpace' ? pk : undefined,
    namespace: lt === 'nameSpaceLists' ? pk : lt === 'parentListsNameSpace' ? pk : undefined
  })

  const setTabHandler = (event, newValue) => {
    setTab(newValue)
    const config = lookupConfig[+newValue]
    //console.log(`setTabHandler newValue: ${newValue}, config:`, config)
    setSelectedConfig(lookupConfig[+newValue])
  }

  const onDoubleClickItem = item => {
    //console.log('onDoubleClickItem item:', item)
    onSelectItem(item)
  }

  const onSelectItem = item => {
    props.selectItem(item, selectedConfig)
    props.closeModal()
  }

  const LookupLine = item => {
    // console.log('LookupLine obj:', item.obj)

    const [hover, setHover] = useState(false)
    const searchable = item?.obj?.[selectedConfig?.listDisplayKey] || item?.obj?.objName
    if (searchable.toLowerCase().indexOf(searchString.toLowerCase()) === 0) {
      return (
        <>
          {selectedConfig ? (
            <Grid
              container
              alignItems='center'
              onMouseEnter={() => setHover(true)}
              onMouseLeave={() => setHover(false)}
              onClick={() => props.onSelect && props.onSelect(item.obj)}
              onDoubleClick={() => onDoubleClickItem(item.obj)}
              sx={{
                backgroundColor: hover ? 'action.hover' : 'transparent',
                cursor: 'pointer',
                borderRadius: 1,
                mb: 0.5,
                transition: 'background-color 0.2s'
              }}
            >
              <Grid item xs={1}>
                <IconButton onClick={() => openWindow(item.obj.obId)} size='small'>
                  <Icon icon='flowbite:window-outline' fontSize={18} />
                </IconButton>{' '}
                {hover ? (
                  <IconButton
                    size='small'
                    color='primary'
                    onClick={e => {
                      e.stopPropagation()
                      onSelectItem(item.obj)
                    }}
                  >
                    <Icon icon='mdi:check' fontSize={18} />
                  </IconButton>
                ) : null}
              </Grid>
              <Grid item xs={4}>
                <Typography
                  variant='body2'
                  onClick={e => {
                    e.stopPropagation()
                    onSelectItem(item.obj)
                  }}
                >
                  {item?.obj?.[selectedConfig?.listDisplayKey] ?? item?.obj?.objName}
                </Typography>{' '}
              </Grid>
              <Grid item xs={5}>
                <Typography variant='body2'>{item?.obj?.notes}</Typography>
              </Grid>
              <Grid item xs={2}>
                <Typography variant='caption'>{item?.obj?.creator}</Typography>
              </Grid>
            </Grid>
          ) : null}
        </>
      )
    }
    return null
  }

  return (
    <Grid container direction='column' sx={{ height: '100%', width: '100%', flex: 1, minHeight: 0 }}>
      <Grid item>
        <TabContext value={tab}>
          <TabList onChange={setTabHandler} aria-label='Object Lookup Advanced Tabs'>
            {lookupConfig.map((lookup, index) => (
              <Tab key={index} value={`${index}`} label={lookup.name} />
            ))}
          </TabList>
        </TabContext>
      </Grid>

      <Grid item sx={{ mt: 1 }}>
        <TextField
          label='Search'
          fullWidth
          variant='standard'
          value={searchString}
          onChange={e => setSearchString(e.target.value)}
        />
      </Grid>

      <Grid item>
        <Typography variant='caption'>
          {tabListing?.count} items. Click the tick or double click a row to select.
        </Typography>
      </Grid>

      <Grid item sx={{ flex: 1, minHeight: 0, mt: 1 }} style={{ height: 0 }}>
        <PerfectScrollbar style={{ maxHeight: '100%', height: '100%' }}>
          <div style={{ minHeight: 0 }}>
            {tabListing?.objects?.map((item, index) => (
              <LookupLine obj={item} key={item.obId} />
            ))}
          </div>
        </PerfectScrollbar>
      </Grid>
    </Grid>
  )
}

export default ObjectLookupAdvancedDialog
