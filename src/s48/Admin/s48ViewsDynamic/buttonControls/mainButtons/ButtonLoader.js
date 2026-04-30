import { useMemo, useRef, useCallback, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Grid, Typography, Button } from '@mui/material'

import { useActions, useSecurity } from 'src/s48/Admin/s48Hooks/appHooks'
import { activeSubnavButtons } from 'src/s48/Store/slices/modules'

export const ButtonLoader = props => {
  const { dynamicAction } = useActions()
  const { guiPerms } = useSecurity()
  const subNavButtons = useSelector(activeSubnavButtons)

  // Track which buttons are currently disabled due to recent clicks
  const [disabledButtons, setDisabledButtons] = useState({})

  // Use a ref to store timers for each button
  const buttonTimers = useRef({})

  // Stable handler for button clicks that won't recreate on re-renders
  const handleButtonClick = useCallback(
    btnAction => {
      const buttonId = btnAction.id || btnAction.text || JSON.stringify(btnAction)

      // If the button is already being processed, ignore click
      if (disabledButtons[buttonId]) return

      // Disable this button
      setDisabledButtons(prev => ({ ...prev, [buttonId]: true }))

      // Call the action
      dynamicAction(btnAction)

      // Clear any existing timer for this button
      if (buttonTimers.current[buttonId]) {
        clearTimeout(buttonTimers.current[buttonId])
      }

      // Set a timer to re-enable the button
      buttonTimers.current[buttonId] = setTimeout(() => {
        setDisabledButtons(prev => ({ ...prev, [buttonId]: false }))
      }, 1000)
    },
    [dynamicAction, disabledButtons]
  )

  // Cleanup timers on unmount
  // useEffect(() => {
  //   return () => {
  //     Object.values(buttonTimers.current).forEach(timer => {
  //       clearTimeout(timer)
  //     })
  //   }
  // }, [])

  const DynamicButtonsBuild = () => {
    return (
      <>
        {subNavButtons.map((btnAction, index) => {
          if (btnAction?.reqperms ?? btnAction?.perms) {
            // Check if the user has permission to execute this action
            const canExecute = guiPerms.canExecuteAction(btnAction)
            if (!canExecute) {
              console.log('🚫🔒🔒 Refused permission for main button 🔒🔒🔒', btnAction.text)
              // No entry emoji for refused permission
              return null // Skip rendering this button if no permission
            } else {
              //console.log('✅🔓🔓 Allowed permission for main button', btnAction.text)
            }
          } else {
            //console.log('🔓🔓🔓 No permissions for main button', btnAction.text)
          }
          const buttonId = btnAction.id || btnAction.text || JSON.stringify(btnAction)
          const isDisabled = disabledButtons[buttonId]

          return (
            <Button
              key={`actionBtn-${index}`}
              color={btnAction?.color ?? 'primary'}
              variant={'contained'}
              sx={theme => ({
                ml: 2,
                boxShadow: `0px 2px 6px ${theme.palette.secondary.main}` // Use secondary theme color
              })}
              size='small'
              disabled={isDisabled}
              onClick={() => handleButtonClick(btnAction)}
            >
              {btnAction?.text ?? 'not defined!'}
            </Button>
          )
        })}
      </>
    )
  }

  if (subNavButtons) {
    return (
      <Grid
        item
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'flex-end !important',
          flexGrow: 1
        }}
      >
        <DynamicButtonsBuild />
      </Grid>
    )
  } else {
    return (
      <Grid
        item
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'flex-end !important',
          flexGrow: 1
        }}
      >
        <Typography>Loading...</Typography>
      </Grid>
    )
  }
}

export default ButtonLoader
