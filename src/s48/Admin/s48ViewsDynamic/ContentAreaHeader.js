import { useState, useEffect, useRef } from 'react'
import { useSelector } from 'react-redux'
import Box from '@mui/material/Box'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import Tooltip from '@mui/material/Tooltip'
import { IconButton, Paper } from '@mui/material'
import Icon from 'src/@core/components/icon'

import { activeModuleConfig, activeSubnav } from 'src/s48/Store/slices/modules'
import { useWindowManager, useGlobal } from '../s48Hooks/appHooks'
import ButtonLoader from './buttonControls/mainButtons/ButtonLoader'

const ContentAreaHeader = props => {
  const config = useSelector(activeModuleConfig)
  const selectedSubnav = useSelector(activeSubnav)
  const [freeSearch, setFreeSearch] = useState(null)

  const { devMode, panelMode, togglePanelMode } = useWindowManager()
  const { globalSearchValue, setGlobalSearchValue } = useGlobal()

  useEffect(() => {
    // Reset freeSearch when globalSearchValue changes
    //console.log('Global search SET FREE TEXT DISPLAY:', globalSearchValue)

    setFreeSearch(globalSearchValue)
  }, [globalSearchValue, selectedSubnav, config])

  const listParams = {
    listType: selectedSubnav?.listType,
    primaryKey: selectedSubnav?.primaryKey ?? selectedSubnav?.typeFilter,
    secondaryKey: selectedSubnav?.secondaryKey,
    siloValue: selectedSubnav?.primaryKey ?? selectedSubnav?.siloValue,
    siloNameSpace: selectedSubnav?.siloNameSpace ?? selectedSubnav?.nameSpace,
    nameSpace: selectedSubnav?.nameSpace,
    filterKey: selectedSubnav?.filterKey,
    filterValue: selectedSubnav?.filterValue,
    search: globalSearchValue
  }

  const handleOnSearch = e => {
    const searchValue = e.target.value.trim()
    if (!searchValue) {
      setGlobalSearchValue(null)
      //setFreeSearch(null) // Reset free search if searchValue is empty
    } else {
      setGlobalSearchValue(searchValue) // Update global search value
      //setFreeSearch(searchValue) // Update free search value
    }

    // If searchValue is empty, reset the global search value
  }

  const handleClearSearch = () => {
    setGlobalSearchValue(null)
    if (searchInputRef.current) {
      searchInputRef.current.blur()
      searchInputRef.current.value = '' // Clear the input value
    }
    //setFreeSearch('') // Reset free search value
  }

  const searchInputRef = useRef(null)

  // Add keydown handler for Escape
  const handleSearchKeyDown = e => {
    if (e.key === 'Escape') {
      handleClearSearch()
      // Optionally blur the input
      if (searchInputRef.current) {
        searchInputRef.current.blur()
        searchInputRef.current.value = '' // Clear the input value
      }
    }
  }

  const toolTipModifier = {
    modifiers: [
      {
        name: 'offset',
        options: {
          offset: [0, -13] // [skidding, distance]
        }
      },
      {
        name: 'preventOverflow',
        options: {
          boundary: 'window'
        }
      }
    ]
  }

  // Modified for full-width block behavior
  return (
    <Paper
      elevation={0}
      sx={{
        height: '50px',
        display: 'block',
        width: '100%',
        paddingTop: '6px',
        paddingRight: '15px',

        pb: 1,
        backgroundColor: globalSearchValue
          ? theme => `${theme.palette.primary.light}55` // 99 hex = 60% alpha
          : theme => `${theme.palette.secondary.light}55`,
        opacity: globalSearchValue ? 0.8 : 1
      }}
    >
      <Box
        sx={{
          display: 'flex',
          flexDirection: { xs: 'column', sm: 'row' },
          width: '100%',
          alignItems: { xs: 'flex-start', sm: 'center' }
        }}
      >
        {/* Search section */}
        <Box
          sx={{
            flexGrow: 1,
            display: 'flex',
            alignItems: 'center',
            width: { xs: '100%', sm: 'auto' }
          }}
        >
          <Box sx={{ pt: '6px', pl: '10px', color: theme => theme.palette.primary.dark }}>
            <Icon icon='tabler:search' fontSize={18} />
          </Box>
          <TextField
            size='small'
            variant='standard'
            placeholder='Search...'
            defaultValue={freeSearch || globalSearchValue || ''}
            onChange={handleOnSearch}
            inputRef={searchInputRef}
            onKeyDown={handleSearchKeyDown}
            sx={{ ml: 1, mb: 0 }}
          />
          {globalSearchValue ? (
            <IconButton size={'small'} onClick={handleClearSearch} sx={{ ml: 1 }}>
              <Icon icon='bitcoin-icons:clear-character-filled' />
            </IconButton>
          ) : null}

          {devMode && (
            <Box sx={{ display: 'flex', alignItems: 'center', ml: 1 }}>
              <IconButton size={'small'}>
                <Icon icon='iconamoon:edit-light' />
              </IconButton>
              <Typography variant='caption' sx={{ display: { xs: 'none', md: 'block' } }}>
                debug info list settings: type: {selectedSubnav?.listType} primarykey:{' '}
                {selectedSubnav?.primaryKey ?? selectedSubnav?.typeFilter}
              </Typography>
            </Box>
          )}
        </Box>

        <ButtonLoader {...props} />

        {/* Panel toggle section */}
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'flex-end',
            ml: { xs: 1, sm: 2 },
            mt: { xs: 1, sm: 0 },
            width: { xs: '100%', sm: 'auto' }
          }}
        >
          <Tooltip
            key={`tooltip-tile`}
            title={!panelMode ? 'Switch to quick panel mode' : 'Switch to window mode'}
            PopperProps={toolTipModifier}
            placement='top'
          >
            <IconButton size='small' sx={{ height: '38px', width: '38px' }} onClick={togglePanelMode}>
              <Icon icon={!panelMode ? 'fluent:panel-left-text-24-filled' : 'fluent-mdl2:tiles'} />
            </IconButton>
          </Tooltip>
        </Box>
      </Box>
    </Paper>
  )
}

export default ContentAreaHeader
