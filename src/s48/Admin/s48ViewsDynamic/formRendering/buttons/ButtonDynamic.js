import React, { useState } from 'react'
import { Button, IconButton } from '@mui/material'
import Icon from 'src/@core/components/icon'

import { useWindowManager } from 'src/s48/Admin/s48Hooks/appHooks'
import ButtonEditorModal from '../../windows/devComponents/ButtonEditorModal'

const ButtonDynamic = props => {
  const { prop, formObject, openModal, closeModal } = props
  const { devMode, invokeWorkflow } = useWindowManager()
  const [disabled, setDisabled] = useState(false)

  const handleOnClick = () => {
    setDisabled(true)
    setTimeout(() => setDisabled(false), 4000)
    switch (prop?.button?.action?.type) {
      case 'invokeWorkflow': {
        handleInvokeWorkflow()
        break
      }
    }
    // if (prop.onClick) {
    //   prop.onClick(formObject)
    // } else {
    //   console.warn('No onClick handler defined for ButtonDynamic')
    // }
  }

  const handleInvokeWorkflow = () => {
    invokeWorkflow(
      prop?.button?.action?.wfId,
      prop?.button?.action?.object ?? {},
      formObject,
      prop?.button?.action?.openWindow
    )
  }

  const handleEditButtonClick = () => {
    openModal({
      component: (
        <ButtonEditorModal
          formObject={formObject}
          nameSpace={formObject.nameSpace}
          closeModal={closeModal}
          prop={prop}
        />
      ),
      width: 95,
      height: 90
    })
  }

  return (
    <>
      <Button
        size='small'
        color={prop?.button?.color ?? 'primary'}
        variant={prop?.button?.variant ?? 'contained'}
        onClick={handleOnClick}
        disabled={disabled}
      >
        {prop.label}
      </Button>
      {devMode === true ? (
        <IconButton size='small' sx={{ marginLeft: '-20px' }} onClick={handleEditButtonClick}>
          <Icon icon='iconamoon:edit-bold' color='info' /> {/* Change 'secondary' to any valid color */}
        </IconButton>
      ) : null}
    </>
  )
}

export default ButtonDynamic
