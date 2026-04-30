import React, { useEffect } from 'react'

// ** Redux Imports
import { useDispatch, useSelector, shallowEqual } from 'react-redux'

// ** Next Import
import Link from 'next/link'

// ** MUI Imports
import Box from '@mui/material/Box'
import List from '@mui/material/List'
import Button from '@mui/material/Button'
import Drawer from '@mui/material/Drawer'
import { styled } from '@mui/material/styles'
import Typography from '@mui/material/Typography'
import ListItemIcon from '@mui/material/ListItemIcon'
import ListItemText from '@mui/material/ListItemText'
import ListItem from '@mui/material/ListItem'

// ** Icon Imports
import Icon from 'src/@core/components/icon'

// ** Third Party Imports
import PerfectScrollbar from 'react-perfect-scrollbar'

// ** Custom Components Imports
import CustomBadge from 'src/@core/components/mui/badge'

import * as modulesStoreFuncs from 'src/s48/Store/slices/modules'
import * as workflowStoreFuncs from 'src/s48/Store/slices/workflow'

// ** Styled Components
const ListItemStyled = styled(ListItem)(({ theme }) => ({
  borderLeftWidth: '3px',
  borderLeftStyle: 'solid',
  padding: theme.spacing(0, 5),
  marginBottom: theme.spacing(1),
  transition: 'background-color 0.3s ease', // Smooth transition for background color
  '&:hover': {
    backgroundColor: theme.palette.action.hover, // Or any color you prefer
    cursor: 'pointer' // Change cursor to pointer on hover
  }
}))

const ListBadge = styled(CustomBadge)(() => ({
  '& .MuiBadge-badge': {
    height: '18px',
    minWidth: '18px',
    transform: 'none',
    position: 'relative',
    transformOrigin: 'none'
  }
}))

const SidebarLeft = props => {
  const dispatch = useDispatch()
  // ** Props
  const { hidden, lgAbove, leftSidebarOpen, leftSidebarWidth, handleLeftSidebarToggle } = props
  const workflowStore = useSelector(state => state.workflow, shallowEqual)

  useEffect(() => {
    if (!workflowStore?.workflowRoots) {
      dispatch(workflowStoreFuncs.loadWorkflowRoots({ forceLoad: false }))
    }
  }, [])

  // useEffect(() => {
  //   //console.log(">>>>> useEffect SideBarLeftList, store?.rootList", store?.rootList)
  // }, [store?.workflowRootList])

  const isActiveItem = item => {
    return false
  }

  const WorkflowRootList = () => {
    if (workflowStore?.workflowRoots) {
      return workflowStore?.workflowRoots.map(item => (
        <ListItemStyled
          key={`path-${item.obId}`}
          //component={Link}
          //href={store.appPath}
          onClick={() => handleListItemClick(item)}
          sx={{
            height: '24px',
            borderLeftColor: isActiveItem(item) ? 'primary.main' : 'transparent'
          }}
        >
          {/* <ListItemIcon
              sx={{
                color: isActiveItem(item) ? 'primary.main' : 'text.secondary'
              }}
            >
              <Icon icon={item.metaIcon} />
            </ListItemIcon> */}
          <ListItemText
            primary={item.objName}
            primaryTypographyProps={{
              noWrap: true,
              fontSize: '14px', // Add fontSize here
              sx: { fontWeight: 100, ...(isActiveItem(item) && { color: 'primary.main' }) }
            }}
          />
        </ListItemStyled>
      ))
    }
  }

  // const RenderBadge = (folder, color) => {
  //   if (store && store.mailMeta && store.mailMeta[folder] > 0) {
  //     return <ListBadge skin='light' color={color} sx={{ ml: 2 }} badgeContent={store.mailMeta[folder]} />
  //   } else {
  //     return null
  //   }
  // }

  const handleListItemClick = item => {
    //we are going to treat the workflow root as a sub nav item
    //so we can run the same logic to load the content area
    const obj = item.clone()
    obj.type = 'custom' //does not perfoem search
    obj.hideSearch = true
    obj.hidePath = true
    obj.contentAreaControl = 'ContentAreaB'

    dispatch(modulesStoreFuncs.selectSubNav({ subNav: obj }))
  }

  //store && handleActiveItem('folder', 'inbox') && store.filter.folder === 'inbox' && store.filter.label === ''

  // const ScrollWrapper = ({ children }) => {
  //   if (hidden) {
  //     return <Box sx={{ height: '100%', overflowY: 'auto', overflowX: 'hidden' }}>{children}</Box>
  //   } else {
  //     return <PerfectScrollbar options={{ wheelPropagation: false }}>{children}</PerfectScrollbar>
  //   }
  // }

  return (
    <Drawer
      open={leftSidebarOpen}
      onClose={handleLeftSidebarToggle}
      variant={lgAbove ? 'permanent' : 'temporary'}
      ModalProps={{
        disablePortal: true,
        keepMounted: true // Better open performance on mobile.
      }}
      sx={{
        zIndex: 9,
        display: 'block',
        position: lgAbove ? 'static' : 'absolute',
        '& .MuiDrawer-paper': {
          boxShadow: 'none',
          width: leftSidebarWidth,
          zIndex: lgAbove ? 2 : 'drawer',
          position: lgAbove ? 'static' : 'absolute'
        },
        '& .MuiBackdrop-root': {
          position: 'absolute'
        }
      }}
    >
      <Box sx={{ pt: 0, overflowY: 'hidden' }}>
        <List component='div' sx={{ '& .MuiListItemIcon-root': { mr: 2 } }}>
          <WorkflowRootList />
        </List>
      </Box>
    </Drawer>
  )
}

export default SidebarLeft
