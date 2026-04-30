import { useState, useEffect } from 'react'
import dayjs from 'dayjs'
import Alert from '@mui/material/Alert'
import Checkbox from '@mui/material/Checkbox'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import Box from '@mui/material/Box'

import { generateUniqueId } from 'src/s48/Core/s48Utilities/dataUtils'

/**
 * Creates a configurable schedule dialog
 * @param {string} dialogTitle - Title to display in the dialog
 * @param {object} defaultBlankObj - Default blank object for new items
 * @returns Higher-order component
 */
const JSONPriceScheduleDialogHOC = (dialogTitle, defaultBlankObj) => {
  // Return the HOC
  return DialogContent => {
    // Return the component with injected props
    return props => {
      const { editItem, handleDeleteConfirm, saveEdit, closeModal, excludeDates, minDate, maxDate, mode } = props
      console.log(`############ JSONPriceScheduleDialogHOC props`, props)

      const [workingItem, setWorkingItem] = useState(null)
      const [isPastDate, setIsPastDate] = useState(false)
      const [confirmChecked, setConfirmChecked] = useState(false)
      const [errors, setErrors] = useState({})

      // Initialize with either the edit item or a new blank item
      useEffect(() => {
        if (editItem) {
          console.log('Setting edit item', editItem)
          updateWorkingItem({ ...editItem })
          setIsPastDate(isInPast(editItem.from))
        } else {
          console.log('Setting new item')
          const obj = { ...defaultBlankObj }
          obj.id = generateUniqueId()
          console.log('Creating new item', obj)
          setWorkingItem({ ...obj })
        }
      }, [editItem])

      // Validation function to be customized if needed
      const validateItem = item => {
        const errs = {}
        errs['from'] = isNullOrEmpty(item?.from) ? 'The date must be entered' : ''
        errs['currency'] = isNullOrEmpty(item?.currency) ? 'Currency cannot be null or empty' : ''
        errs['currencyPrice'] =
          isNullOrEmpty(item?.currencyPrice) || item?.currencyPrice == 0 ? 'Price cannot be null or 0' : ''

        return Object.fromEntries(Object.entries(errs).filter(([key, value]) => value !== ''))
      }

      useEffect(() => {
        if (workingItem && !mode === 'delete') {
          const validationErrors = validateItem(workingItem)
          console.log('Validation errors', validationErrors)
          setErrors(validationErrors)
        }
      }, [workingItem])

      const updateWorkingItem = item => {
        console.log('updateWorkingItem', item)
        setWorkingItem(item)
        setIsPastDate(isInPast(item.from))
      }

      const isNullOrEmpty = value => value == null || value === ''
      const isNumber = propValue => typeof propValue === 'number' && !isNaN(propValue)

      const isInPast = date => {
        const today = new Date()
        const dateFrom = new Date(date)
        // Set time to 00:00:00 for comparison
        today.setHours(0, 0, 0, 0)
        dateFrom.setHours(0, 0, 0, 0)
        return dateFrom < today
      }

      const handleChange = (evt, name) => {
        const edit = { ...workingItem }
        const propName = evt.target?.name ?? name
        let propValue = evt.target.value

        if (isNumber(propValue) === true) {
          propValue = parseFloat(propValue)
        }
        edit[propName] = propValue

        updateWorkingItem(edit)
      }

      const handleDateChange = date => {
        handleChange({ target: { name: 'from', value: date } })
      }

      const handleSaveAndClose = () => {
        saveEdit({ ...workingItem })
        setWorkingItem(null)
        handleCloseDialog()
      }

      const handleSaveAndNew = () => {
        const currency = workingItem?.currency ?? 'GBP'
        const newDate = dayjs(workingItem.from).add(1, 'day').format('YYYY-MM-DD')
        saveEdit({ ...workingItem })
        const obj = { ...defaultBlankObj }
        obj.id = generateUniqueId()
        obj.from = newDate
        obj.currency = currency
        updateWorkingItem(obj)
      }

      const handleDelete = () => {
        handleDeleteConfirm(workingItem?.schedId ?? workingItem?.id)
        setWorkingItem(null)
        closeModal()
      }

      const handleCloseDialog = () => {
        setWorkingItem(null)
        closeModal()
      }

      const hasError = name => {
        return errors[name] !== undefined && errors[name] !== null
      }

      const errorStyle = name => {
        if (errors[name]) {
          return { backgroundColor: '#FDC9C9', paddingLeft: '4px', paddingRight: '4px' }
        } else {
          return {}
        }
      }

      const formError = () => {
        return Object.keys(errors).length !== 0
      }

      const getPastWarningText = () => {
        if (mode == 'delete') {
          return 'You are deleting a date in the past. This may affect past projections.'
        }
        return 'You are editing a date in the past. This may affect past projections.'
      }

      const getDeleteDisabled = () => {
        if (!isPastDate) {
          return false
        }
        if (isPastDate && !confirmChecked) {
          return true
        }
      }

      // Common dialog framework
      return (
        <>
          <Box sx={{ mb: 4, textAlign: 'center' }}>
            <Typography variant='h4' sx={{ mb: 3 }}>
              {dialogTitle}
            </Typography>
            {formError() === true ? <Alert severity='warning'>You must fill in the relevant fields</Alert> : null}
            {isPastDate ? (
              <Alert severity='error'>{getPastWarningText()}</Alert>
            ) : (
              <Alert severity='info'>Avoid editing information in the past if possible</Alert>
            )}
          </Box>

          {/* Pass all the necessary props to the content component */}
          <DialogContent
            workingItem={workingItem}
            handleChange={handleChange}
            handleDateChange={handleDateChange}
            errors={errors}
            hasError={hasError}
            errorStyle={errorStyle}
            excludeDates={excludeDates}
            minDate={minDate}
            maxDate={maxDate}
          />

          <Box
            sx={{
              marginTop: '10px',
              display: 'flex',
              justifyContent: 'flex-end',
              px: theme => [`${theme.spacing(5)} !important`, `${theme.spacing(15)} !important`],
              pb: theme => [`${theme.spacing(8)} !important`, `${theme.spacing(12.5)} !important`]
            }}
          >
            {mode !== 'delete' ? (
              <>
                {' '}
                <Button variant='outlined' color='secondary' onClick={handleCloseDialog} sx={{ mr: 1 }}>
                  Cancel
                </Button>
                <Button
                  variant='outlined'
                  color='success'
                  sx={{ mr: 1 }}
                  onClick={handleSaveAndNew}
                  disabled={formError() === true}
                >
                  Apply & Add Another
                </Button>
                <Button
                  variant='contained'
                  color='success'
                  sx={{ mr: 1 }}
                  onClick={handleSaveAndClose}
                  disabled={formError() === true}
                >
                  Apply & Close
                </Button>
              </>
            ) : (
              <>
                {isPastDate ? (
                  <Box sx={{ display: 'flex', alignItems: 'center', mr: 2 }}>
                    {' '}
                    <label htmlFor='delete-past-checkbox' style={{ cursor: 'pointer' }}>
                      I am sure I want to delete this item in the past
                    </label>
                    <Checkbox
                      id='delete-past-checkbox'
                      checked={confirmChecked}
                      onChange={e => {
                        setConfirmChecked(e.target.checked)
                      }}
                    />
                  </Box>
                ) : null}
                <Button variant='outlined' color='secondary' sx={{ mr: 1 }} onClick={handleCloseDialog}>
                  Cancel
                </Button>
                <Button variant='contained' color='error' onClick={handleDelete} disabled={getDeleteDisabled()}>
                  Delete
                </Button>
              </>
            )}
          </Box>
          <Alert severity='info' sx={{ marginTop: '5px' }}>
            NOTE: You will need to save changes to the contract to save these changes
          </Alert>
        </>
      )
    }
  }
}

export default JSONPriceScheduleDialogHOC
