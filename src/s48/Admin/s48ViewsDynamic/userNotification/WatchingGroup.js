/* eslint-disable padding-line-between-statements */
//import { useState, useEffect, useRef, memo } from 'react'
import React, { useEffect } from 'react'
import Tooltip from '@mui/material/Tooltip'
import Box from '@mui/material/Box'
import AvatarGroup from '@mui/material/AvatarGroup'
// ** Custom Components Imports
import CustomAvatar from 'src/@core/components/mui/avatar'
import MuiAvatar from '@mui/material/Avatar'
import Icon from 'src/@core/components/icon'
import Grid from '@mui/material/Grid'

// ** Context
import { useAuth } from 'src/s48/Hooks/useAuth'
import { stringToColor } from 'src/s48/Core/s48Utilities/colorUtils'
import ErrorBoundary from 'src/s48/Admin/s48ViewsDynamic/ErrorBoundary'
import { useSelector } from 'react-redux'
import { selectWatchersByObId } from 'src/s48/Store/slices/rtu'

const getInitials = name => {
  const parts = name.split(' ')
  return parts.length > 1 ? parts[0][0] + parts[1][0] : parts[0][0]
}

//to draw the user avatar
const AvatarComponent = ({ name, tooltip }) => {
  //console.log('AvatarComponent. name', name)
  try {
    const color = stringToColor(name, 'light') // or 'dark' as needed
    const userAvatarStyle = { width: 27, height: 27, fontSize: '12px', backgroundColor: color }
    return (
      <Tooltip title={tooltip ?? name}>
        <MuiAvatar sx={userAvatarStyle}>{getInitials(name)}</MuiAvatar>
      </Tooltip>
    )
  } catch (error) {
    console.error('Avatar component error', error.message)
    return null
  }
}

export const WatchingGroup = props => {
  const { store } = props
  const { selectedObject } = store // set in the selectObject middleware
  const { user } = useAuth()
  const watchAvatarStyle = { width: 27, height: 27 }

  const obId = selectedObject?.obId
  const selectedObjectWatchers = useSelector(state => selectWatchersByObId(state, obId))

  useEffect(() => {
    //console.log(">> useEffect WatchingGroup", selectedObjectWatchers)
  }, [selectedObjectWatchers])

  return (
    <Grid container>
      <Grid item xs={12}>
        <ErrorBoundary>
          <Box display='flex' justifyContent='flex-end'>
            <AvatarGroup className='pull-up' max={10} sx={{ '& .MuiAvatar-root': { marginLeft: '-5px' } }}>
              <Tooltip title={`Users watching this item right now: ${1 + (selectedObjectWatchers?.length ?? 0)}`}>
                <CustomAvatar sx={watchAvatarStyle} color='warning'>
                  <Icon icon='bxs:binoculars' />
                </CustomAvatar>
              </Tooltip>
              <AvatarComponent key={'Me'} name={user.name} tooltip={'Me'} />
              {selectedObjectWatchers.map((item, index) => (
                <AvatarComponent key={item.id} name={item.name} />
              ))}
            </AvatarGroup>
          </Box>
        </ErrorBoundary>
      </Grid>
    </Grid>
  )
}

const areEqual = (prevProps, nextProps) => {
  return prevProps?.store?.selectedObject?.obId === nextProps?.store?.selectedObject?.obId
}

export default React.memo(WatchingGroup, areEqual)
