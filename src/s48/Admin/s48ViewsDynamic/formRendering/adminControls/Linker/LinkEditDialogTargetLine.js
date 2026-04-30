import React, { useState, useEffect } from 'react'
import { Typography, Stack, IconButton, Button } from '@mui/material'
import Icon from 'src/@core/components/icon'
import { useObject, useWindowManager } from 'src/s48/Admin/s48Hooks/appHooks'

import WindowThumbIconButton from '../../../windows/WindowThumbIconButton'
import LinkItemKeywords from './LinkItemKeywords'

const LinkEditDialogTargetLine = props => {
  const { targetObj, config, addSelectedItem } = props

  const { openWindow } = useWindowManager()

  const [deleteMode, setDeleteMode] = useState(false)

  // useEffect(() => {
  //   console.log(`LinkLineItem targetObj`, targetObj)
  // }, [targetObj])

  const handleOnClick = () => {
    // console.log(`LinkLineItem handleOnClick`, obId)
    addSelectedItem(targetObj)
    //openWindow(targetObj?.obId)
  }

  const getDisplayName = () => {
    if (config?.displayText) {
      return renderTemplateString(config.displayText, targetObj)
    } else {
      return targetObj?.objName
    }
  }

  const renderTemplateString = (template, obj) => {
    if (!template || !obj) return ''
    return template.replace(/\$\{([^}]+)\}/g, (_, key) => obj[key] ?? '')
  }

  return (
    <Stack
      direction='row'
      spacing={1}
      sx={{
        width: '100%',
        height: '40px',
        p: 1,
        alignItems: 'center',
        transition: 'background 0.2s',
        background: deleteMode ? '#ffcccc' : '#e4e4e4ff',
        cursor: 'pointer',
        '&:hover': {
          background: deleteMode ? '#f1c9c9ff' : '#b4b4b4ff'
        }
      }}
    >
      {targetObj ? (
        <>
          <WindowThumbIconButton obj={targetObj} />
          <Typography onClick={handleOnClick} sx={{ ml: 1 }}>
            {getDisplayName()}
          </Typography>

          <Stack sx={{ flexGrow: 1 }} />
          <IconButton onClick={handleOnClick} size='small' sx={{ height: '35px', width: '35px' }}>
            <Icon icon='material-symbols:add' />
          </IconButton>
        </>
      ) : null}
    </Stack>
  )
}

export default LinkEditDialogTargetLine
