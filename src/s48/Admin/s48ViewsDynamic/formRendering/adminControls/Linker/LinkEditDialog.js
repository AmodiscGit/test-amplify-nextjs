import { useState, useEffect, useRef } from 'react'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'
import Alert from '@mui/material/Alert'
import TextField from '@mui/material/TextField'
import IconButton from '@mui/material/IconButton'

import Icon from 'src/@core/components/icon'

import { useNamespaceList, useLinks, useObject } from 'src/s48/Admin/s48Hooks/appHooks'

import LinkEditDialogTargetLine from './LinkEditDialogTargetLine'
import LinkEditDialogSelectedLine from './LinkEditDialogSelectedLine'

const LinkEditDialog = props => {
  //console.log(`LinkEditDialog props`, props)
  const { formObject, linkGroup } = props //form object will be the object we are working with
  //selected items are actually ephemeral link objects

  const { newLinkObject } = useLinks()
  const { saveObject } = useObject()
  const [selectedItems, setSelectedItems] = useState([])
  const [search, setSearch] = useState(null)

  // useEffect(() => {
  //   console.log(`LinkEditDialog selectedItems`, selectedItems)
  // }, [selectedItems])

  const searchInputRef = useRef(null)

  const renderInitialSearch = obj => {
    if (!search) {
      const fieldKeyTemplate = linkGroup?.initialSearchValue
      //console.log(`renderTemplateString`, template, obj)
      if (!fieldKeyTemplate || !obj) return ''
      const value = fieldKeyTemplate.replace(/\$\{([^}]+)\}/g, (_, key) => obj[key] ?? '')
      if (!value) return ''
      const searchValue = value.toLowerCase().trim()
      //console.log(`renderInitialSearch value`, searchValue)
      setSearch(searchValue)
    }
  }

  useEffect(() => {
    renderInitialSearch(formObject)
  }, [formObject])

  const lookUpSourceList = useNamespaceList({
    namespace: linkGroup?.nameSpace,
    search: search
  })

  // Focus the search input when component mounts - with delay
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchInputRef.current) {
        const inputElement = searchInputRef.current.querySelector('input')
        if (inputElement) {
          inputElement.focus()
        } else {
          searchInputRef.current.focus()
        }
      }
    }, 100) // Small delay to ensure dialog is fully rendered

    return () => clearTimeout(timer)
  }, [])

  const focusSearchInput = () => {
    setTimeout(() => {
      if (searchInputRef.current) {
        const inputElement = searchInputRef.current.querySelector('input')
        if (inputElement) {
          inputElement.focus()
        } else {
          searchInputRef.current.focus()
        }
      }
    }, 100) // Small delay to ensure input is ready
  }

  const addSelectedItem = async item => {
    const newLink = await newLinkObject({
      objA: formObject,
      objB: item,
      reason: linkGroup?.reason,
      direction: linkGroup?.direction
    })
    const cloneLink = newLink.clone() //make it a clone so we can modify it
    //console.log(`Adding selected item`, cloneLink)
    setSelectedItems(prev => [...(prev || []), cloneLink])
  }

  const updateSelectedItem = updatedItem => {
    setSelectedItems(prev => prev.map(item => (item.obId === updatedItem.obId ? { ...item, ...updatedItem } : item)))
  }

  const removeSelectedItem = item => {
    setSelectedItems(prev => prev.filter(i => i.obId !== item.obId))
  }

  const handleClose = () => {
    props.closeModal()
  }

  const handleClearSearch = () => {
    setSearch('')
    focusSearchInput()
  }

  const isInSelectedItems = item => {
    //console.log(`isInSelectedItems`, item, selectedItems)
    return selectedItems.some(selected => selected.obId === item.siloA || selected.obId === item.siloC)
  }

  const saveChanges = () => {
    if (selectedItems.length > 0) {
      for (const item of selectedItems) {
        saveObject({ object: item })
      }
    }
    handleClose()
  }

  return (
    <Box
      sx={{
        p: 1,
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        position: 'relative'
      }}
    >
      <Typography variant='h6' sx={{ mb: 2 }}>
        {linkGroup?.title || 'Link Editor'}
      </Typography>
      <Box sx={{ p: 2, mb: 3, width: '100%', backgroundColor: 'secondary.light' }}>
        {selectedItems?.length ? (
          <>
            <Box sx={{ mb: 1, fontWeight: 'bold' }}>Items to link:</Box>
            {selectedItems.map(item => (
              <LinkEditDialogSelectedLine
                key={`selected-${item.obId}`}
                linkObject={item}
                updateSelectedItem={updateSelectedItem}
                removeSelectedItem={removeSelectedItem}
                config={linkGroup}
                {...props}
              />
            ))}
          </>
        ) : (
          <Alert variant='filled' severity='info'>
            Search for items to link below and add them to this area by clicking on them.
          </Alert>
        )}
      </Box>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
        <TextField
          ref={searchInputRef}
          label='Search'
          variant='standard'
          value={search}
          onChange={e => setSearch(e.target.value)}
          autoFocus
          sx={{ width: '300px' }}
        />
        {search ? (
          <IconButton size={'small'} onClick={handleClearSearch} sx={{ mt: 3, ml: 1 }}>
            <Icon icon='bitcoin-icons:clear-character-filled' />
          </IconButton>
        ) : null}
        {search && lookUpSourceList?.objects?.length ? (
          <Typography variant='caption' sx={{ marginTop: 3, marginLeft: 2, color: 'text.secondary' }}>
            found: {lookUpSourceList?.objects?.length} of {lookUpSourceList?.length}
          </Typography>
        ) : null}
      </Box>
      {!search ? (
        <Box>Search for an item to link:</Box>
      ) : (
        <Box>
          {lookUpSourceList?.objects?.length > 0 ? (
            lookUpSourceList.objects.map(item => {
              if (!isInSelectedItems(item)) {
                return (
                  <LinkEditDialogTargetLine
                    targetObj={item}
                    key={`target${item.obId}`}
                    {...props}
                    config={linkGroup}
                    addSelectedItem={() => addSelectedItem(item)}
                  />
                )
              }
            })
          ) : (
            <Box sx={{ color: 'text.secondary' }}>No results found for "{search}"</Box>
          )}
        </Box>
      )}
      <Box sx={{ flex: 1 }} />
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'flex-end',
          mt: 2,
          position: 'sticky',
          bottom: 0,
          background: theme => theme.palette.background.paper,
          zIndex: 10,
          py: 2
        }}
      >
        <Button variant='outlined' onClick={handleClose}>
          Cancel
        </Button>
        <Button variant='contained' onClick={saveChanges} sx={{ ml: 2 }} disabled={selectedItems?.length === 0}>
          Apply Links
        </Button>
      </Box>
    </Box>
  )
}

export default LinkEditDialog
