import { useMemo, useState, useEffect, useRef } from 'react'
import debounce from 'lodash/debounce'
import { Button } from '@mui/material'
import { runDisableLogic } from './ButtonLogic'
import { useWindowManager, useActions, useSecurity, useValidation } from 'src/s48/Admin/s48Hooks/appHooks'
import { set } from 'lodash'

const MetaButtons = props => {
  const formObject = props.formObject
  const modalDisable = props.modalDisable
  const metaData = props.metaData
  const { dynamicAction } = useActions()
  const { guiPerms } = useSecurity()
  const { validations } = useValidation(formObject?.obId)
  const { setProcessingMessage } = useWindowManager(formObject?.obId)
  // Initialize tempDisabled to false if formObject exists, otherwise true
  const [tempDisabled, setTempDisabled] = useState(!formObject)

  // Track previous VID for comparison
  const prevVidRef = useRef(formObject?.vid)
  // Track timer for cleanup
  const timerRef = useRef(null)

  // Handle disabling logic
  useEffect(() => {
    // If VID has changed, enable buttons
    if (prevVidRef.current !== formObject?.vid && prevVidRef.current !== undefined) {
      setTempDisabled(false)
      if (timerRef.current) {
        clearTimeout(timerRef.current)
      }
    }

    // Update previous VID ref
    prevVidRef.current = formObject?.vid

    // Cleanup timer
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current)
      }
    }
  }, [formObject?.vid])

  const getButtonDisabled = action => {
    if (modalDisable) return true
    if (tempDisabled) return true
    if (action?.requiresvalid === 'true' || action?.requiresvalid === true) {
      return validations?.valid === false
    }
    if (action?.conditions) {
      //console.log(`🔘action check conditions`, action)
      const enabled = runDisableLogic({ action, object: formObject })
      return !enabled
    }
    //console.log(`🔘BUTTON getButtonDisabled passthrough`, action)
    return false
  }

  // Enhanced action handler that disables buttons when clicked
  const handleActionClick = useMemo(
    () =>
      debounce(
        (action, formObject) => {
          // Disable buttons when clicked
          setTempDisabled(true)
          //setProcessingMessage(formObject.obId, action?.processingMessage ?? 'Processing...')
          // Call the original action
          dynamicAction(action, formObject)

          // Set timer to re-enable after 3 seconds
          if (timerRef.current) {
            clearTimeout(timerRef.current)
          }

          timerRef.current = setTimeout(() => {
            setTempDisabled(false)
            //setProcessingMessage(formObject.obId, null) // Clear processing message
          }, 3000)
        },
        1000,
        { leading: true, trailing: false }
      ),
    [dynamicAction]
  )

  const getVisible = action => {
    // Hide if explicitly set
    //console.log(`🔘getVisible`, action)
    if (action?.hide === 'true' || action?.hide === true) {
      // console.log('🔘getVisible: hide is true, returning false')
      return false
    }

    // Show if no namespace visibility restrictions
    if (!action?.nsvisibility) {
      // console.log('🔘getVisible: no nsvisibility, returning true')
      return true
    }

    // Namespace-specific visibility
    if (action.nsvisibility[formObject.nameSpace] === true) {
      // console.log('🔘getVisible: nsvisibility is true for namespace, returning true')
      return true
    }
    if (action.nsvisibility[formObject.nameSpace] === false) {
      //  console.log('🔘getVisible: nsvisibility is false for namespace, returning false')
      return false
    }
    if (action.nsvisibility && !action.nsvisibility[formObject.nameSpace]) {
      //   console.log('🔘getVisible: nsvisibility exists but not set for namespace, returning false')
      return false
    }
    // Show if no permission requirements
    if (!action?.reqperms && !action?.perms) {
      //  console.log('🔘getVisible: no reqperms or perms, returning true')
      return true
    }

    // Check GUI permissions
    if (guiPerms.canExecuteAction(action) === true) {
      //console.log('🔘getVisible: guiPerms.canExecuteAction is true, returning true')
      return true
    }
    // Default: hide
    //   console.log('🔘getVisible: default, returning false')
    return false
  }

  return (
    <>
      {formObject && metaData?.actions && formObject?.isEdited !== true ? (
        <div style={{ display: 'flex', flexDirection: 'row' }}>
          {metaData.actions.map((action, index) => {
            if (getVisible(action) === true) {
              return (
                <Button
                  color={action?.color ?? 'primary'}
                  variant={action?.variant ?? 'contained'}
                  key={`metaAction-${index}`}
                  disabled={getButtonDisabled(action)}
                  size='small'
                  sx={{ ml: 2 }}
                  onClick={() => handleActionClick(action, formObject)}
                >
                  {action?.buttontext ?? action?.text}
                </Button>
              )
            }
            return null
          })}
        </div>
      ) : null}
    </>
  )
}

export default MetaButtons
