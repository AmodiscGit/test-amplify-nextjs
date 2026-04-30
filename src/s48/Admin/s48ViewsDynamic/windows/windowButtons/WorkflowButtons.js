import React, { useEffect, useState, useMemo } from 'react'
import debounce from 'lodash/debounce'
import { useDispatch } from 'react-redux'

// MUI Imports
import Button from '@mui/material/Button'
import Box from '@mui/material/Box'
import IconButton from '@mui/material/IconButton'
import Icon from 'src/@core/components/icon'
import {
  useParentNamespaceList,
  useObject,
  useWindowManager,
  useValidation,
  useSecurity
} from 'src/s48/Admin/s48Hooks/appHooks'
import { executeWorkflowAction } from 'src/s48/Store/slices/workflow'
import { runDisableLogic } from './ButtonLogic'
import WindowConfirmDialog from 'src/s48/Admin/s48ViewsDynamic/windows/WindowConfirmDialog'
import Popover from '@mui/material/Popover'
import Typography from '@mui/material/Typography'
import { stubTrue } from 'lodash'

const WorkflowButton = ({ action, getButtonEnabled, handleWfActionClick, disabled, validations }) => {
  const { guiPerms } = useSecurity()
  //console.log(`🔘WorkflowButton`, action)
  //console.log(`🔘WorkflowButton perms`, action?.reqperms)

  const canExecute = guiPerms.canExecuteAction(action)
  //console.log(`🔘WorkflowButton canExecute`, canExecute)

  const [anchorEl, setAnchorEl] = useState(null)

  const buttonEnabled = getButtonEnabled(action)

  const handleMouseEnter = event => {
    if (!buttonEnabled) {
      setAnchorEl(event.currentTarget)
    }
  }

  const handleMouseLeave = () => {
    setAnchorEl(null)
  }

  const open = Boolean(anchorEl)

  if (!canExecute) {
    return null
  }

  return (
    <div onMouseEnter={handleMouseEnter} onMouseLeave={handleMouseLeave}>
      <Button
        key={`wfActionButt-${action.obId}`}
        variant={action?.variant ?? 'contained'}
        disabled={disabled || !buttonEnabled}
        color={action?.color ?? 'success'}
        startIcon={<Icon icon={action?.icon} />}
        size='small'
        sx={{ ml: 2 }}
        onClick={() => handleWfActionClick(action)}
      >
        {action?.buttontext ?? 'Add button text to workflow!'}
      </Button>
      <Popover
        open={open}
        anchorEl={anchorEl}
        onClose={handleMouseLeave}
        anchorOrigin={{
          vertical: 'bottom',
          horizontal: 'center'
        }}
        transformOrigin={{
          vertical: 'top',
          horizontal: 'center'
        }}
        sx={{
          zIndex: 3000000 // Ensure the Popover is above other elements
        }}
        PaperProps={{
          elevation: 8,
          sx: { boxShadow: '0px 4px 20px rgba(0,0,0,0.2)' }
        }}
      >
        <Box sx={{ padding: '10px', display: 'flex', flexDirection: 'column' }}>
          <Typography sx={{ p: 2 }} variant='caption'>{`This action is disabled because:`}</Typography>
          {validations && validations.messages && validations.messages.length > 0 ? (
            validations.messages.map((msg, index) => (
              <Typography variant='body2' key={index} sx={{ p: 1 }}>
                {msg}
              </Typography>
            ))
          ) : (
            <Typography sx={{ p: 1 }}>No validation messages.</Typography>
          )}
        </Box>
      </Popover>
    </div>
  )
}

const WorkflowButtons = props => {
  const formObject = props.formObject
  const modalDisable = props.modalDisable
  const { setProcessingMessage, processingMessage, devMode, openWindow } = useWindowManager(formObject?.obId)
  const node = useObject(formObject?.nodeId)
  const { validations } = useValidation(formObject?.obId)

  // Memoize primaryKey and secondaryKey to prevent unnecessary re-fetching
  const primaryKey = useMemo(() => formObject?.nodeId || '', [formObject?.nodeId])

  const actions = useParentNamespaceList({
    parentId: primaryKey,
    namespace: 'S48.SYS.WF.ACTION',
    caller: 'WorkflowButtons'
  })

  const dispatch = useDispatch()

  const handleDeleteConfirm = () => {}

  const buttonDisabled = action => {
    //console.log('########Button disabled?', action.buttontext)
    if (modalDisable) {
      // console.log('##########Modal disable', action.buttontext)
      return true
    }

    if (action?.disableifticket === 'true' && (+formObject?.s48openticketcount ?? 0 > 0)) {
      //console.log('###########ticket disable', action.buttontext)
      return true
    }
    return false
  }

  const getButtonVisible = action => {
    if (formObject?.isEdited === true && action?.showifedited !== 'true') {
      return false
    } else {
      return true
    }
  }

  // useEffect(() => {
  //   if (validations) {
  //     console.log('WORKFLOW BUTTONS VALIDATION ', validations)
  //   }
  // }, [validations])

  // useEffect(() => {
  //   const validations = objectsStore?.objectValidations[formObject.obId]
  //   if (validations) {
  //     setIsValid(validations.valid)
  //     console.log('VALIDATION ', validations)
  //   }
  // }, [formObject, objectsStore])

  // useEffect(() => {
  //   setIsProcessing(false)
  // }, [actions?.objects])

  // Handler for button click
  const handleWfActionClick = async action => {
    // setIsProcessing(true)
    if (action?.showdialog !== 'true') {
      console.log('🔘Workflow action clicked:', action)
      if (formObject) {
        executeAction(action)
      } else {
        console.error('Cannot execute workflow - formObject is null:', action)
      }
    } else {
      handleDialogConfirm(action)
    }
  }

  const debouncedWfActionClick = useMemo(
    () =>
      debounce(
        action => {
          handleWfActionClick(action)
        },
        1000,
        { leading: true, trailing: false }
      ),
    [handleWfActionClick]
  )

  const executeAction = async action => {
    if (formObject) {
      if (action?.savewfobject === 'true' && formObject?.isEdited === true) {
        setProcessingMessage(formObject.obId, action?.processingtext ?? 'Saving before proceding')
        await formObject.save()
      }
      setProcessingMessage(formObject.obId, action?.processingtext ?? 'Executing Workflow') //NOTE: the WindowFrame will set back to null when the vid changes
      await dispatch(executeWorkflowAction({ action, object: formObject }))
    }
  }

  const handleDialogReturn = (confirm, action) => {
    if (confirm) {
      console.log(`🔘handleDialogReturn TRUE`, action)
      executeAction(action)
    }
  }

  const handleDialogConfirm = action => {
    props.openModal({
      component: (
        <WindowConfirmDialog
          handleConfirm={handleDialogReturn}
          returnValue={action}
          closeModal={props.closeModal}
          confirmText={action?.dialogtext ?? 'Are you sure you want to proceed?'}
        />
      ),
      width: 55,
      height: 30
    })
  }

  // Function to determine if the button should be enabled
  const getButtonEnabled = action => {
    if (action?.requiresvalid === 'true') {
      return validations?.valid === true
    }
    if (action?.conditions) {
      //console.log(`🔘action check conditions`, action)
      const enabled = runDisableLogic({ action, object: formObject })
      return enabled
    }

    return true
  }

  const memoizedWorkflowButtons = useMemo(() => {
    return (
      <React.Fragment key={`wfbuttons-${formObject.vid}-${devMode ?? 'null'}`}>
        {actions.objects.map(action => {
          if (action?.hide !== 'true' && getButtonVisible(action) === true) {
            return (
              <>
                <WorkflowButton
                  key={`wfbutt-${action.obId}`}
                  disabled={buttonDisabled(action)}
                  action={action}
                  handleWfActionClick={debouncedWfActionClick}
                  getButtonEnabled={getButtonEnabled}
                  validations={validations}
                />
                {devMode === true ? (
                  <IconButton size='small' sx={{ marginLeft: '-35px' }} onClick={() => openWindow(action.obId)}>
                    <Icon icon={`iconamoon:edit-bold`} />
                  </IconButton>
                ) : null}
              </>
            )
          }
          return null
        })}
      </React.Fragment>
    )
  }, [formObject?.nodeId, actions, processingMessage, devMode])

  return <>{memoizedWorkflowButtons}</>
  // } else {
  //   return null
  // }
}

export default WorkflowButtons
