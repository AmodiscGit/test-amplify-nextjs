import React, { useState, useEffect, useRef, memo } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import ListItem from '@mui/material/ListItem'
import ListItemIcon from '@mui/material/ListItemIcon'
import ListItemText from '@mui/material/ListItemText'
import Icon from 'src/@core/components/icon'
import { styled } from '@mui/material/styles'

import { activeModuleConfig } from 'src/s48/Store/slices/modules'
import { openWindow } from 'src/s48/Store/slices/windowmanager'

const ListItemStyled = styled(ListItem)(({ theme }) => ({
  borderLeftWidth: '5px',
  borderLeftStyle: 'solid',
  padding: theme.spacing(0, 5),
  marginBottom: theme.spacing(1)
}))

const SideBarEditModuleItem = memo(props => {
  //console.log(`SideBarEditModuleItem props`, props)
  const dispatch = useDispatch()
  const moduleConfig = useSelector(activeModuleConfig)

  const handleModuleEdit = () => {
    console.log(`handleModuleEdit module`, moduleConfig)
    if (moduleConfig?.moduleId) {
      dispatch(openWindow({ obId: moduleConfig.moduleId }))
    }
  }

  return (
    <ListItemStyled
      key={`moduledit`}
      onClick={() => handleModuleEdit()}
      sx={{
        cursor: 'pointer',
        borderLeftColor: 'transparent',
        '&:hover': {
          backgroundColor: 'rgba(0, 0, 0, 0.04)'
        }
      }}
    >
      <ListItemIcon
        sx={{
          color: 'text.secondary'
        }}
      >
        <Icon icon={'bx:edit'} />
      </ListItemIcon>
      <ListItemText
        primary={`Edit ${moduleConfig?.title} module`}
        primaryTypographyProps={{
          noWrap: true,
          sx: { fontWeight: 500 }
        }}
      />
    </ListItemStyled>
  )
})

export default SideBarEditModuleItem
