import React, { useState, useEffect } from 'react'
import { Typography, Stack, IconButton, Button } from '@mui/material'
import Icon from 'src/@core/components/icon'
import { useObject, useWindowManager } from 'src/s48/Admin/s48Hooks/appHooks'

import WindowThumbIconButton from '../../../windows/WindowThumbIconButton'
import LinkItemKeywords from './LinkItemKeywords'
//import link from 'src/@core/theme/overrides/link'

const LinkEditDialogSelectedLine = props => {
  //
  const { linkObject, config, updateSelectedItem, removeSelectedItem } = props
  console.log(`LinkEditDialogSelectedLine linkObject`, linkObject)
  //const [mutableItem, setMutableItem] = useState(null)

  // useEffect(() => {
  //   if (linkObject) {
  //     //cloning the item to avoid direct mutation
  //     console.log(`>>>>>>>>>> CLONING`)
  //     setMutableItem(linkObject.clone())
  //   }
  // }, [linkObject])

  const getDisplayName = () => {
    //console.log(`LinkEditDialogSelectedLine linkObject`, linkObject)
    if (linkObject) {
      return linkObject?.objName || ''
    }
    return ''

    if (config?.selectedDisplayText || config?.displayText) {
      return renderTemplateString(config?.selectedDisplayText ?? config.displayText, linkObject)
    } else {
      return linkObject?.objName
    }
  }

  const renderTemplateString = (template, obj) => {
    if (!template || !obj) return ''
    return template.replace(/\$\{([^}]+)\}/g, (_, key) => obj[key] ?? '')
  }

  const handleOnClick = () => {
    removeSelectedItem(linkObject)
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
        background: '#f5f5f5',
        '&:hover': {
          background: '#f5f5f5b4'
        }
      }}
    >
      {linkObject ? (
        <>
          {/* <WindowThumbIconButton obj={linkObject} /> */}
          <Typography sx={{ ml: 1, width: '300px' }} noWrap>
            {getDisplayName()}
          </Typography>
          <LinkItemKeywords keywordOptions={config?.keywordOptions} item={linkObject} setItem={updateSelectedItem} />
          <Stack sx={{ flexGrow: 1 }} />
          <IconButton onClick={handleOnClick} size='small' sx={{ height: '35px', width: '35px' }}>
            <Icon icon='mdi:remove' />
          </IconButton>
        </>
      ) : null}
    </Stack>
  )
}

export default LinkEditDialogSelectedLine
