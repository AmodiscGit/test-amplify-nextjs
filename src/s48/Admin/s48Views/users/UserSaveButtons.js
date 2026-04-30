import { useEffect, useState, forwardRef } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import jsonLogic from 'json-logic-js'
//https://jsonlogic.com/operations.html#if

// ** MUI Imports
import Grid from '@mui/material/Grid'
import IconButton from '@mui/material/IconButton'
import Button from '@mui/material/Button'
import Fade from '@mui/material/Fade'
import Alert from '@mui/material/Alert'

import Icon from 'src/@core/components/icon'

const Transition = forwardRef(function Transition(props, ref) {
  return <Fade ref={ref} {...props} />
})

const FormButtons = props => {
  const { store, abilitiesCan, user, excludeClose, hideCancel } = props
  const { formObject, storeLock } = store
  const dispatch = useDispatch()
  const [actionsEnabled, setActionsEnabled] = useState(false)

  useEffect(() => {
    setActionsEnabled(store?.formValidation?.valid)
  }, [store?.formValidation?.valid])

  const onCreateClick = async () => {
    console.log(`onCreateClick`, store)
  }

  const onCreateAndCloseClick = async () => {
    //console.log(`onSaveAndCloseClick`, store.formObject)
  }

  const onSaveClick = async () => {}

  const onSaveAndCloseClick = async () => {
    //console.log(`onSaveAndCloseClick`, store.formObject)
  }

  const onCloseClick = () => {
    //TODO: Do a cancel that reverts the data back to selectedObject
    //setShowAddProperty(false)
  }

  const getButtonEnabled = action => {
    if (fileStore?.uploadingFileCount[store.selectedObject.obId] > 0) {
      return false
    }

    if (abilitiesCan(action?.reqperms) === false) {
      //console.log(`ACTION DISABLED (${action.objName}) - abilities not there`)
      return false
    }
    if ((action?.requiresvalid === 'true' && actionsEnabled === false) === true) {
      //console.log(`ACTION DISABLED (${action.objName}) - form invalid`)
      return false
    }
    return true
  }

  const SaveButtons = () => {
    if (formObject) {
      if (store.formObjectEdit === true) {
        if (formObject.isNew === false) {
          return (
            <>
              <Button variant='outlined' size='small' sx={{ ml: 2 }} onClick={() => onCloseClick()}>
                Cancel
              </Button>
              <Button variant='outlined' size='small' sx={{ ml: 2 }} onClick={onSaveClick}>
                Save User
              </Button>
              {excludeClose !== true ? (
                <Button variant='outlined' size='small' sx={{ ml: 2 }} onClick={onSaveAndCloseClick}>
                  Save User & Close
                </Button>
              ) : null}
            </>
          )
        } else {
          return (
            <>
              <Button variant='outlined' size='small' sx={{ ml: 2 }} onClick={() => onCloseClick()}>
                Cancel
              </Button>
              <Button variant='outlined' size='small' sx={{ ml: 2 }} onClick={onCreateClick}>
                Create User
              </Button>
              {excludeClose !== true ? (
                <Button variant='outlined' size='small' sx={{ ml: 2 }} onClick={onCreateAndCloseClick}>
                  Create & Close
                </Button>
              ) : null}
            </>
          )
        }
      } else
        return (
          <Button variant='outlined' size='small' sx={{ ml: 2 }} onClick={() => onCloseClick()}>
            Close
          </Button>
        )
    } else {
      return null
    }
  }

  return (
    <>
      <Grid container spacing={1} sx={{ marginTop: '1px' }}>
        <Grid
          item
          xs={12}
          sx={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end !important', flexGrow: 1 }}
        >
          <SaveButtons />
        </Grid>
      </Grid>
    </>
  )
}

export default FormButtons
