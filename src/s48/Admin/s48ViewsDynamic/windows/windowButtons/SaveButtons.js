import { useMemo, useEffect } from 'react'
import { useSelector, shallowEqual } from 'react-redux'
import debounce from 'lodash/debounce'
import jsonLogic from 'json-logic-js'
//https://jsonlogic.com/operations.html#if

// ** MUI Imports
import Button from '@mui/material/Button'
import Icon from 'src/@core/components/icon'

//import * as globalFuncs from 'src/s48/Admin/s48Store/global'
//import { getTimeDifference } from 'src/s48/Core/s48Utilities/timeUtils'

import { useWindowManager, useObject, useValidation } from 'src/s48/Admin/s48Hooks/appHooks'

const SaveButtons = props => {
  const formObject = useObject(props.id)
  const { validations } = useValidation(props.id)
  const modalDisable = props.modalDisable
  const { closeWindow, setProcessingMessage, panelMode } = useWindowManager(props.id)

  const fileStore = useSelector(state => state.fileStore)

  const handleSave = async () => {
    setProcessingMessage(formObject.obId, 'Saving...')
    formObject.save()
  }

  const handleSaveAndClose = async () => {
    setProcessingMessage(formObject.obId, 'Saving...')
    formObject.save()
    closeWindow(props.id)
  }

  const debouncedSave = useMemo(
    () =>
      debounce(
        (action, formObject) => {
          handleSave(action)
        },
        1000,
        { leading: true, trailing: false }
      ),
    [handleSave]
  )

  const debouncedSaveAndClose = useMemo(
    () =>
      debounce(
        (action, formObject) => {
          handleSaveAndClose()
        },
        1000,
        { leading: true, trailing: false }
      ),
    [handleSaveAndClose]
  )

  const getButtonDisabled = () => {
    if (modalDisable) return true
    if (validations?.saveValid === false) return true
    if (fileStore?.uploadingFileCount[props.id] > 0) {
      return true
    }
    return false
  }

  //expression must be passed in as an object
  const runLogic = action => {
    //console.log(`runLogic, action:`, action)
    if (action?.conditions && action?.conditions !== '{}') {
      let parsedConditions = null
      try {
        parsedConditions = JSON.parse(action.conditions)
      } catch (error) {
        console.error(`Error parsing Action condition: ${action.conditions}`)
        console.warn(`Logic will pass by default on condition parse failure.`)
        return true
      }

      // const data = {
      //   formData: thisStore?.formObject,
      //   metaData: metaData,
      //   node: thisStore?.selectedWfNodeObject
      // }
      // //console.log("LOGIC DATA", data)
      // //console.log("parsedCondition", parsedConditions)
      // //{ "!==": [{ "var": "formData.mediaschedamendsmadenotes" }, ""] }
      // const result = jsonLogic.apply(parsedConditions, data)
      return result
    } else {
      return true
    }
  }

  return (
    <>
      {formObject.isEdited ? (
        <>
          <Button
            variant='outlined'
            size='small'
            startIcon={<Icon icon={'lucide:save'} />}
            sx={{ ml: 2 }}
            onClick={debouncedSave}
            disabled={getButtonDisabled()}
          >
            Save
          </Button>
          {!panelMode ? (
            <Button
              variant='contained'
              size='small'
              startIcon={<Icon icon={'lucide:save-all'} />}
              sx={{ ml: 2 }}
              onClick={debouncedSaveAndClose}
              disabled={getButtonDisabled()}
            >
              Save & Close
            </Button>
          ) : null}
        </>
      ) : null}{' '}
    </>
  )
}

export default SaveButtons
