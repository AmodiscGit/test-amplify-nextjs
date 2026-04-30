import React, { useState, useEffect } from 'react'
import { Typography, Stack, IconButton, Button } from '@mui/material'
import Icon from 'src/@core/components/icon'
import { useObject, useWindowManager } from 'src/s48/Admin/s48Hooks/appHooks'

import WindowThumbIconButton from '../../../windows/WindowThumbIconButton'
import LinkItemKeywords from './LinkItemKeywords'

const LinkLineItem = props => {
  const { linkObj, config, direction } = props

  //console.log(`LinkLineItem props`, props)
  const linkedObject = useObject(direction === 'parents' ? linkObj?.siloA : linkObj?.siloC)

  const { archiveObject } = useObject()
  const { openWindow } = useWindowManager()

  const [deleteMode, setDeleteMode] = useState(false)

  // useEffect(() => {
  //   console.log(`LinkLineItem linkedObject`, linkedObject)
  // }, [linkedObject])

  const handleOnClick = () => {
    // console.log(`LinkLineItem handleOnClick`, obId)
    openWindow(linkedObject?.obId)
  }

  const getDisplayName = () => {
    if (config?.displayText) {
      return renderTemplateString(config.displayText, linkedObject)
    } else {
      return linkedObject?.objName
    }
  }

  const renderTemplateString = (template, obj) => {
    if (!template || !obj) return ''
    return template.replace(/\$\{([^}]+)\}/g, (_, key) => obj[key] ?? '')
  }

  const updateSelectedItem = item => {
    //console.log(`LinkLineItem updateSelectedItem`, item)
    //props.updateSelectedItem(item)
  }

  const removeLink = () => {
    archiveObject({ object: linkObj })
    setDeleteMode('deleting')
    //setDeleteMode(false)
    // Optionally, you can also remove the item from the list if needed
    // props.removeLink(linkObj.obId)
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
        background: deleteMode ? '#ffcccc' : 'transparent',
        cursor: 'pointer',
        '&:hover': {
          background: deleteMode ? '#f1c9c9ff' : '#f5f5f5'
        }
      }}
    >
      {linkObj ? (
        <>
          <WindowThumbIconButton obj={linkedObject} />
          <Typography onClick={handleOnClick} sx={{ ml: 1 }}>
            {linkedObject?.objName} ...
          </Typography>
          {!deleteMode ? (
            <>
              <LinkItemKeywords keywordOptions={[]} item={linkObj} setItem={updateSelectedItem} />
              <Stack sx={{ flexGrow: 1 }} />
              <IconButton size='small' sx={{ height: '35px', width: '35px' }}>
                <Icon icon='material-symbols:edit' />
              </IconButton>
              <IconButton onClick={() => setDeleteMode('confirm')} size='small' sx={{ height: '35px', width: '35px' }}>
                <Icon icon='material-symbols:delete-outline' />
              </IconButton>
            </>
          ) : null}
          {deleteMode === 'confirm' ? (
            <>
              <Stack sx={{ flexGrow: 1 }} />
              <Typography variant='caption' color='text.secondary' sx={{ mr: 2 }}>
                Are you sure you want to remove the link?
              </Typography>
              <Button size='small' variant='contained' onClick={() => setDeleteMode(false)}>
                Cancel
              </Button>
              <Button size='small' variant='contained' sx={{ ml: 1 }} color='error' onClick={removeLink}>
                Delete
              </Button>
            </>
          ) : null}

          {deleteMode === 'deleting' ? (
            <>
              <Stack sx={{ flexGrow: 1 }} />
              <Typography variant='caption' color='text.secondary' sx={{ mr: 2 }}>
                Deleting link...
              </Typography>
            </>
          ) : null}
        </>
      ) : null}
    </Stack>
  )
}

export default LinkLineItem
