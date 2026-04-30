import { useState, useEffect } from 'react'
import { useDispatch } from 'react-redux'
import Button from '@mui/material/Button'
import Grid from '@mui/material/Grid'
import Divider from '@mui/material/Divider'
import Typography from '@mui/material/Typography'
import Tab from '@mui/material/Tab'
import TabList from '@mui/lab/TabList'
import TabPanel from '@mui/lab/TabPanel'
import TabContext from '@mui/lab/TabContext'
import Icon from 'src/@core/components/icon'

import { setProperty } from 'src/s48/Store/slices/objects'
import WindowConfirmDialog from 'src/s48/Admin/s48ViewsDynamic/windows/WindowConfirmDialog'

const JSONScheduleArrayHOC = props => {
  const dispatch = useDispatch()
  const { formObject } = props
  //console.log('JSONScheduleArrayHOC = props', props)

  const {
    fieldKey,
    buttonText,
    deleteConfirmationText,
    HeaderComponent,
    DataGridComponent,
    EditDialogComponent,
    dialogHeight,
    dialogWidth,
    processorFunction,
    tabFilter,
    defaultTab,
    allowAllEdit
  } = props

  const [amendsData, setAmendsData] = useState([])
  const [selectedTab, setSelectedTab] = useState(defaultTab ?? 'FUTURE')
  const [currentItem, setCurrentItem] = useState(null)
  const [futureItems, setFutureItems] = useState([])
  const [pastItems, setPastItems] = useState([])
  const [allItems, setAllItems] = useState([])
  const [excludeDates, setExcludeDates] = useState([])

  useEffect(() => {
    if (formObject) {
      try {
        const dataArray = JSON.parse(formObject?.[fieldKey])
        setAmendsData(dataArray)
      } catch (error) {
        console.error(`Error parsing the ${fieldKey} data`)
      }
    }
  }, [formObject])

  useEffect(() => {
    if (amendsData) {
      try {
        const processedData = processorFunction(amendsData)
        setCurrentItem(processedData?.current)
        setFutureItems(processedData?.future)
        setPastItems(processedData?.past)
        setAllItems(processedData?.combined)
        setExcludeDates(processedData?.dates)
      } catch (error) {
        console.error(`>> AA Error processing the amends data`, error.message)
      }
    }
  }, [amendsData])

  const handleTabChange = (event, value) => {
    setSelectedTab(value)
  }

  const handleAddAmend = () => {
    openDialog(null)
  }

  const handleEditAmend = item => {
    openDialog(item)
  }

  const openDialog = item => {
    const key = `${item?.id ?? 'new'}-${Date.now()}`
    setTimeout(() => {
      props.openModal({
        component: (
          <EditDialogComponent
            key={key}
            editItem={item}
            saveEdit={saveEdit}
            closeModal={props.closeModal}
            excludeDates={excludeDates}
            formObject={formObject}
          />
        ),
        width: dialogWidth ?? 90,
        height: dialogHeight ?? 90
      })
    }, 0)
  }

  const handleDeleteAmend = item => {
    const confirmText =
      deleteConfirmationText || 'Are you sure you want to delete this schedule amendment? This cannot be undone.'
    const key = `confirm-${item?.id ?? 'new'}-${Date.now()}`
    setTimeout(() => {
      props.openModal({
        component: (
          <WindowConfirmDialog
            key={key}
            confirmText={confirmText}
            handleConfirm={handleDeleteConfirm}
            returnValue={item?.id}
            closeModal={props.closeModal}
          />
        ),
        width: 40,
        height: 22
      })
    }, 0)
  }

  const saveEdit = item => {
    if (item) {
      delete item.isNew
      delete item.to
      delete item.absoluteChange
      delete item.percentageChange
      delete item.flag
      const array = [...amendsData]
      // Prevent duplicate week entries (allow if updating the same id)
      if (item?.week) {
        const dup = array.find(x => x.week === item.week && x.id !== item.id)
        if (dup) {
          console.warn('Duplicate week prevented:', item.week)
          return
        }
      }
      const index = array.findIndex(price => price.id === item.id)
      if (index !== -1) {
        array[index] = item
      } else {
        array.push(item)
      }

      // Sort by ISO-like week string YYYY-WW
      array.sort((a, b) => (a?.week || '').localeCompare(b?.week || ''))
      dispatch(setProperty({ obId: formObject.obId, key: fieldKey, value: JSON.stringify(array) }))
      setAmendsData(array)
    }
  }

  const handleDeleteConfirm = (result, value) => {
    if (result === true) {
      deleteItem(value)
    }
  }

  const deleteItem = id => {
    try {
      if (id) {
        const array = [...amendsData]
        const filteredArray = array.filter(item => item.id !== id)
        dispatch(setProperty({ obId: formObject.obId, key: fieldKey, value: JSON.stringify(filteredArray) }))
        setAmendsData(filteredArray)
      } else {
        console.error(`Must pass an id into deleteItem`)
      }
    } catch (error) {
      console.error(`Error in deleteItem`, error.message)
    }
  }

  const TabItems = () => {
    if (!tabFilter) {
      return (
        <>
          <Tab value='FUTURE' label={`Future (${futureItems?.length ?? 0})`} />
          <Tab value='PAST' label={`Past (${pastItems?.length ?? 0})`} />
          <Tab value='ALL' label={`All (${allItems?.length ?? 0})`} />
        </>
      )
    } else {
      return (
        <>
          {tabFilter.indexOf('future') > -1 ? (
            <Tab value='FUTURE' label={`Future (${futureItems?.length ?? 0})`} />
          ) : null}
          {tabFilter.indexOf('past') > -1 ? <Tab value='PAST' label={`Past (${pastItems?.length ?? 0})`} /> : null}
          {tabFilter.indexOf('all') > -1 ? <Tab value='ALL' label={`All (${allItems?.length ?? 0})`} /> : null}
        </>
      )
    }
  }

  return (
    <>
      {HeaderComponent ? (
        <>
          <HeaderComponent currentItem={currentItem} />
        </>
      ) : null}

      <Grid container>
        <Grid item sx={{ marginLeft: 'auto', marginTop: '10px', marginBottom: '-35px', zIndex: '3000' }}>
          <Button
            onClick={handleAddAmend}
            startIcon={<Icon icon='material-symbols:add' />}
            variant='outlined'
            size='small'
          >
            {buttonText ?? 'Define button Text!'}
          </Button>
        </Grid>
      </Grid>

      <TabContext value={selectedTab}>
        <TabList value={selectedTab} onChange={handleTabChange}>
          {(!tabFilter || tabFilter.includes('future')) && (
            <Tab value='FUTURE' label={`Future (${futureItems?.length ?? 0})`} />
          )}
          {(!tabFilter || tabFilter.includes('past')) && (
            <Tab value='PAST' label={`Past (${pastItems?.length ?? 0})`} />
          )}
          {(!tabFilter || tabFilter.includes('all')) && <Tab value='ALL' label={`All (${allItems?.length ?? 0})`} />}
        </TabList>
        <TabPanel value='FUTURE' sx={{ padding: '0px' }}>
          {DataGridComponent ? (
            <DataGridComponent
              data={futureItems}
              formObject={formObject}
              showEdit={true}
              editAmend={handleEditAmend}
              deleteAmend={handleDeleteAmend}
            />
          ) : (
            <Typography>'Data grid is not defined'</Typography>
          )}
        </TabPanel>
        <TabPanel value='PAST' sx={{ padding: '0px' }}>
          {DataGridComponent ? (
            <DataGridComponent data={pastItems} formObject={formObject} />
          ) : (
            <Typography>'Data grid is not defined'</Typography>
          )}
        </TabPanel>
        <TabPanel value='ALL' sx={{ padding: '0px' }}>
          {DataGridComponent ? (
            <DataGridComponent
              data={allItems}
              formObject={formObject}
              showEdit={allowAllEdit ?? false}
              editAmend={handleEditAmend}
              deleteAmend={handleDeleteAmend}
            />
          ) : (
            <Typography>'Data grid is not defined'</Typography>
          )}
        </TabPanel>
      </TabContext>
    </>
  )
}

export default JSONScheduleArrayHOC
