import { useState, useEffect, useRef } from 'react'
import { useDispatch } from 'react-redux'
import Button from '@mui/material/Button'
import Grid from '@mui/material/Grid'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Tab from '@mui/material/Tab'
import TabList from '@mui/lab/TabList'
import TabPanel from '@mui/lab/TabPanel'
import TabContext from '@mui/lab/TabContext'

import Icon from 'src/@core/components/icon'

import { useCurrency } from 'src/s48/Store/slices/hooks/CurrencyHook'
import { setProperty } from 'src/s48/Store/slices/objects'
import { isoToLocalDate } from 'src/s48/Core/s48Utilities/timeUtils'

//uses the field key top get the data...
const JSONPriceScheduleArrayHOC = props => {
  const dispatch = useDispatch()
  const currencyInstance = useCurrency()
  //console.log('JSONScheduleArrayHOC = props', props)

  //ADD OPTION TO PASS IN DATA....

  const {
    idKey,
    formObject,
    additionKey, //optional property key in item that will add the amount to the price
    percentageKey, //optional property key in item that will add the percentage to the price (before the additionKey)
    periodUnits,

    minDateKey,
    maxDateKey,
    fieldKey,
    unitsKey,
    unitsMultiple,
    unitsMultipleKey,
    unitsDividerKey,
    unitType,
    weekLength,
    buttonText,
    deleteConfirmationText,
    HeaderComponent,
    DataGridComponent,
    GridConfig,
    EditDialogComponent,
    dialogHeight,
    dialogWidth,
    processorFunction,
    tabFilter,
    defaultTab,
    allowAllEdit
  } = props

  const [amendsData, setAmendsData] = useState(null)
  const amendsDataRef = useRef(null)
  const [selectedTab, setSelectedTab] = useState(defaultTab ?? 'ALL')
  const [displayData, setDisplayData] = useState(null)
  const [combinedItems, setCombinedItems] = useState(null)
  const [futureItems, setFutureItems] = useState(null)
  const [pastItems, setPastItems] = useState(null)
  const [excludeDates, setExcludeDates] = useState([])
  const [minDate, _setMinDate] = useState(null)

  const setMinDate = date => {
    if (date) {
      const newDate = new Date(date)
      newDate.setDate(newDate.getDate() - 1)
      _setMinDate(newDate.toISOString().split('T')[0])
    } else {
      _setMinDate(null)
    }
  }
  const [earliestDate, setEarliestDate] = useState(null)
  //const [gridColumns, setGridColumns] = useState([])

  useEffect(() => {
    if (formObject) {
      if (formObject?.[minDateKey] !== minDate) {
        setMinDate(formObject?.[minDateKey])
      }
    }
  }, [formObject])

  useEffect(() => {
    // console.log('useEffect JSONPriceScheduleArrayHOC [formObject, fieldKey]')
    if (formObject) {
      try {
        let rawJSON = formObject?.[fieldKey]
        //console.log(`useEffect JSONPriceScheduleArrayHOC [formObject, fieldKey] - rawJSON`, rawJSON)
        // Check if rawJSON is empty or not a string`)
        if (!rawJSON || typeof rawJSON !== 'string' || rawJSON.trim() === '{}') {
          // If the field is empty or not a string, initialize it as an empty array
          rawJSON = '[]'
        }

        let dataArray = JSON.parse(rawJSON)

        if (Array.isArray(dataArray)) {
          dataArray.sort((a, b) => new Date(a.from) - new Date(b.from))
        }

        if (dataArray[0]) {
          setEarliestDate(dataArray[0].from)
        }

        if (JSON.stringify(dataArray) !== JSON.stringify(amendsDataRef.current)) {
          setAmendsData(dataArray)
          amendsDataRef.current = dataArray // <-- Update the ref
        }
      } catch (error) {
        console.log('JSONPriceScheduleArrayHOC warn', error.message)
        console.warn(`Error parsing the ${fieldKey} data - probably ok as it may already be an object`)
      }
    }
  }, [formObject, fieldKey])

  useEffect(() => {
    //console.log('useEffect JSONPriceScheduleArrayHOC [amendsData, currencyInstance]', { amendsData, currencyInstance })
    if (amendsData && currencyInstance) {
      if (!amendsData?.length) {
        console.warn(`JSONPriceScheduleArrayHOC - amendsData is empty`)
        setCombinedItems([])
        setFutureItems([])
        setPastItems([])
        setExcludeDates([])
        return
      }

      //console.log('>>>> JSONPriceScheduleArrayHOC amendsData', amendsData)
      const unitMultiple = formObject[unitsMultipleKey] ?? unitsMultiple //if the cost is per tonne
      const unitDivider = formObject[unitsDividerKey] //i the cost is per load

      //here I need to iterate the amendsData... if percentageKey is not null and the line in the item in amendsData exists we need to apply the percentage to the price
      //same needs to be done for surcharge which as added after the percentage
      let amendsDataWithCalculatedFields = amendsData
      try {
        if (percentageKey || additionKey) {
          amendsDataWithCalculatedFields = amendsData.map(item => {
            const newItem = { ...item }
            newItem['preCalCurrencyPrice'] = +newItem.currencyPrice
            let _price = +newItem.currencyPrice
            if (percentageKey && newItem[percentageKey]) {
              const percentage = parseFloat(newItem[percentageKey])
              if (!isNaN(percentage)) {
                _price = newItem.currencyPrice * (1 + percentage / 100)
                newItem['bafCost'] = _price - newItem['preCalCurrencyPrice']
              }
            }
            if (additionKey && newItem[additionKey]) {
              const addition = parseFloat(newItem[additionKey])
              if (!isNaN(addition)) {
                _price += addition
              }
            }
            newItem.currencyPrice = _price
            return newItem
          })
        }
      } catch (error) {
        console.error(`Error calculating price fields in amendsData`, error.message)
      }

      //console.log(`>>>> useEffect JSONPriceScheduleArrayHOC POST CALCULATION`, amendsDataWithCalculatedFields)

      try {
        const processedData = processorFunction({
          pricesData: amendsDataWithCalculatedFields,
          currencyInstance: currencyInstance,
          fromDate: formObject[minDateKey],
          toDate: formObject[maxDateKey],
          type: unitType ?? 'tonne',
          weekLength: weekLength ?? 6,
          units: formObject[unitsKey], //loads per week
          payload: unitMultiple
        })

        // console.log('>>>>> JSONPriceScheduleArrayHOC processedData', processedData)

        setCombinedItems(processedData?.combined)
        // setGbpTotal(processedData?.gbpTotal)
        // setCurrentItem(processedData?.current)
        setFutureItems(processedData?.future)
        setPastItems(processedData?.past)
        //
        setExcludeDates(processedData?.dates)
      } catch (error) {
        console.error(`>> JSONPriceScheduleArrayHOC Error processing the amends data`, error.message)
      }
    }
  }, [amendsData, currencyInstance])

  const handleTabChange = (event, value) => {
    setSelectedTab(value)
  }

  const handleAddAmend = () => {
    openDialog(null)
  }

  const handleEditAmend = item => {
    //the ID key is passed in - this represents the ID of the JSON entry
    console.log('handleEditAmend', item[idKey])
    try {
      const id = item[idKey] ?? item.id
      const rawData = JSON.parse(formObject[fieldKey])
      console.log(`handleEditAmend rawData`, rawData)
      const amendItem = rawData.find(schedEntry => schedEntry.id === id)
      console.log('handleEditAmend amendItem', amendItem)
      openDialog(amendItem)
    } catch (error) {
      console.error('Error parsing JSON data on handleEditAmend', error)
    }

    //openDialog(item)
  }

  const openDialog = item => {
    // Force a fresh mount and schedule on next tick to avoid stale renders
    const key = `${item?.[idKey] ?? item?.id ?? 'new'}-${Date.now()}`
    setTimeout(() => {
      props.openModal({
        component: (
          <EditDialogComponent
            key={key}
            editItem={item}
            saveEdit={saveEdit}
            closeModal={props.closeModal}
            excludeDates={excludeDates}
            minDate={minDate}
            maxDate={props?.formObject[maxDateKey]}
          />
        ),
        width: 85,
        height: 70
      })
    }, 0)
  }

  const handleDeleteClick = item => {
    const key = `delete-${item?.[idKey] ?? item?.id ?? 'new'}-${Date.now()}`
    setTimeout(() => {
      props.openModal({
        component: (
          <EditDialogComponent
            key={key}
            editItem={item}
            saveEdit={saveEdit}
            closeModal={props.closeModal}
            excludeDates={excludeDates}
            minDate={minDate}
            maxDate={props?.formObject[maxDateKey]}
            mode='delete'
            deleteConfirmationText={deleteConfirmationText}
            handleDeleteConfirm={handleDeleteConfirm}
          />
        ),
        width: 85,
        height: 70
      })
    }, 0)
  }

  const handleDeleteConfirm = itemId => {
    console.log(`handleDeleteConfirm itemId`, itemId)
    if (itemId) {
      const array = [...amendsData]
      const filteredArray = array.filter(item => item.id !== itemId)
      dispatch(setProperty({ obId: formObject.obId, key: fieldKey, value: JSON.stringify(filteredArray) }))
      setAmendsData(filteredArray)
    } else {
      console.error(`Must pass an id into handleDeleteConfirm`)
    }
  }

  const saveEdit = item => {
    console.log('saveEdit', item)

    if (item) {
      delete item.isNew
      delete item.to
      delete item.absoluteChange
      delete item.percentageChange
      delete item.flag
      delete item.total

      const array = [...amendsData]
      const index = array.findIndex(price => price.id === item.id)
      if (index !== -1) {
        array[index] = item
      } else {
        array.push(item)
      }

      array.sort((a, b) => new Date(a.from) - new Date(b.from))
      dispatch(setProperty({ obId: formObject.obId, key: fieldKey, value: JSON.stringify(array) }))
      //setAmendsData(array)
    }
  }

  const deleteItem = item => {
    console.log(`deleteItem item`, item)
    try {
      const id = item[idKey] ?? item.id
      if (id) {
        console.log(`deleteItem id`, id)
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

  if (!amendsData) {
    return null
  }

  return (
    <Box
      sx={{
        bgcolor: theme => theme.palette.background.paper,
        border: theme => `1px solid ${theme.palette.divider}`,
        borderRadius: theme => theme.shape.borderRadius,
        boxShadow: theme => theme.shadows[1],
        padding: 3,
        marginBottom: 3
      }}
    >
      {/* {HeaderComponent ? (
        <>
          <HeaderComponent
            currentItem={displayData?.current}
            gbpTotal={displayData?.sums?.gbpSum}
            sums={displayData?.sums}
          />
        </>
      ) : null} */}

      <Grid container>
        {earliestDate > minDate ? (
          <Alert severity='error' sx={{ width: '100%' }}>
            You need to enter a schedule item that starts on or before {isoToLocalDate(minDate)}.
          </Alert>
        ) : null}
        <Grid item sx={{ marginLeft: 'auto', marginTop: '10px', marginBottom: '-35px', zIndex: '1' }}>
          <Button
            onClick={() => openDialog(null)}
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
          {(!tabFilter || tabFilter.includes('all')) && (
            <Tab value='ALL' label={`All (${combinedItems?.length ?? 0})`} />
          )}
          {(!tabFilter || tabFilter.includes('future')) && (
            <Tab value='FUTURE' label={`Future (${futureItems?.length ?? 0})`} />
          )}
          {(!tabFilter || tabFilter.includes('past')) && (
            <Tab value='PAST' label={`Past (${pastItems?.length ?? 0})`} />
          )}
        </TabList>
        <TabPanel value='FUTURE' sx={{ padding: '0px' }}>
          {DataGridComponent && futureItems ? (
            <DataGridComponent
              data={futureItems ?? []}
              showEdit={true}
              editAmend={handleEditAmend}
              deleteAmend={handleDeleteClick}
            />
          ) : (
            <Alert severity='info'>'No future items'</Alert>
          )}
        </TabPanel>
        <TabPanel value='PAST' sx={{ padding: '0px' }}>
          {DataGridComponent && pastItems ? (
            <DataGridComponent data={pastItems ?? []} />
          ) : (
            <Alert severity='info'>'No past items'</Alert>
          )}
        </TabPanel>
        <TabPanel value='ALL' sx={{ padding: '0px' }}>
          {DataGridComponent && combinedItems ? (
            <DataGridComponent
              data={combinedItems ?? []}
              showEdit={allowAllEdit ?? false}
              editAmend={handleEditAmend}
              deleteAmend={handleDeleteClick}
            />
          ) : (
            <Alert severity='info'>'No schedule items. Use the add button above to add.'</Alert>
          )}
        </TabPanel>
      </TabContext>
    </Box>
  )
}

export default JSONPriceScheduleArrayHOC
