import { useEffect, useState } from 'react'
import Grid from '@mui/material/Grid'
import Typography from '@mui/material/Typography'
// ** MUI Imports
import List from '@mui/material/List'
import Tooltip from '@mui/material/Tooltip'
import ListItem from '@mui/material/ListItem'
import ListItemIcon from '@mui/material/ListItemIcon'
import ListItemText from '@mui/material/ListItemText'
import ListItemButton from '@mui/material/ListItemButton'
import IconButton from '@mui/material/IconButton'
import Icon from 'src/@core/components/icon'

// ** Store Imports
import { useDispatch } from 'react-redux'

import { getRoles, setUserObject, moveRoleToUser, removeRoleFromUser } from 'src/s48/Store/slices/securityStore'
import { useSecurity } from 'src/s48/Hooks/useSecurity'
import ScrollArea from 'src/s48/Admin/s48ViewsDynamic/ScrollableArea'
import UserRoleButtons from './UserRoleButtons'

export const RolesEdit = props => {
  const { store, ability } = props
  const dispatch = useDispatch()
  const { securityStore } = useSecurity()
  const [roleId, setRoleId] = useState(null)
  // const [availableRolesLessUser, setAvailableRoles] = useState([])
  // const [appliedRoles, setAppliedRoles] = useState([])
  //console.log("RolesEdit", props)

  useEffect(() => {
    //console.log(`Get all roles`)
    dispatch(getRoles())
  }, [dispatch])

  // useEffect(() => {
  //   console.log(`User roles`, securityStore?.userRoles)
  // }, [securityStore?.userRoles, securityStore?.userAbilities])

  useEffect(() => {
    //console.log(`useEffect from store?.selectedObject?.vid]`, store?.selectedObject?.vid)
    if (securityStore?.allRolesList?.length) {
      dispatch(setUserObject(store.selectedObject))
    }
  }, [securityStore?.allRolesList, dispatch, store?.selectedObject])

  const handleAvailableRolesClick = value => {
    //console.log("Item clicked", value)
    dispatch(moveRoleToUser(value))
  }

  const handleUserRolesClick = value => {
    //console.log("Item clicked", value)
    dispatch(removeRoleFromUser(value))
  }

  const AvailableRoles = () => {
    if (securityStore.allRolesListLessUserRoles) {
      return (
        <List dense>
          {securityStore.allRolesListLessUserRoles.map(obj => (
            <ListItem disablePadding key={`avrole-${obj.obId}`}>
              <ListItemButton onClick={() => handleAvailableRolesClick(obj.obId)}>
                <ListItemIcon>
                  <Icon icon='mingcute:file-security-fill' fontSize={20} />
                </ListItemIcon>
                <ListItemText primary={obj.objName} />
              </ListItemButton>
              <Tooltip title={`Add ${obj.objName} to user`} placement='right'>
                <IconButton edge='end' onClick={() => handleAvailableRolesClick(obj.obId)}>
                  <Icon icon='lucide:add' fontSize={20} />
                </IconButton>
              </Tooltip>
            </ListItem>
          ))}
        </List>
      )
    } else {
      return null
    }
  }

  const UserRoles = () => {
    if (securityStore.userRoles) {
      return (
        <List dense sx={{ marginRight: '8px' }}>
          {securityStore.userRoles.map(obj => (
            <ListItem
              disablePadding
              key={`userrole-${obj.obId}`}
              style={{
                backgroundColor: roleId === `r-${obj.obId}` ? 'lightblue' : 'inherit',
                display: 'flex',
                alignItems: 'center',
                paddingRight: '10px' // Add some right padding to ensure IconButton is visible
              }}
              // onMouseEnter={() => setRoleId(`r-${obj.obId}`)}
              // onMouseLeave={() => setRoleId(null)}
            >
              <ListItemButton
                style={{ flexGrow: 1 }}
                onClick={() => {
                  setRoleId(`r-${obj.obId}`)
                }}
              >
                <ListItemIcon>
                  <Icon icon='mingcute:user-security-fill' fontSize={20} />
                </ListItemIcon>
                <ListItemText primary={obj.objName} />
              </ListItemButton>
              <Tooltip title={`Remove ${obj.objName} role from user`} placement='right'>
                <IconButton edge='end' onClick={() => handleUserRolesClick(obj.obId)}>
                  <Icon icon='lucide:delete' fontSize={20} />
                </IconButton>
              </Tooltip>
            </ListItem>
          ))}
        </List>
      )
    } else {
      return null
    }
  }

  const UserAbilities = props => {
    if (props.abilityArray) {
      //console.log(`Abilities array`, props.abilityArray)
      return (
        <List dense>
          {props.abilityArray.map((abil, index) => (
            <ListItem
              disablePadding
              key={`userabil-${abil.key}-${index}`}
              style={{
                backgroundColor: roleId === `r-${abil.roleId}` ? 'lightblue' : 'inherit'
              }}
              onMouseEnter={() => setRoleId(`r-${abil.roleId}`)}
              //onMouseLeave={() => setRoleId(null)}
            >
              <ListItemButton>
                <ListItemIcon>
                  <Icon icon='mdi:call-to-action' fontSize={20} />
                </ListItemIcon>
                <Tooltip title={`subject: ${abil.subject}`}>
                  <ListItemText primary={abil?.description ?? abil.subject} />
                </Tooltip>
              </ListItemButton>
            </ListItem>
          ))}
        </List>
      )
    } else {
      return null
    }
  }

  const RoleEditArea = props => {
    return (
      <Grid container>
        <Grid item xs={4}>
          <Typography>Roles available</Typography>
        </Grid>
        <Grid item xs={4}>
          <Typography>Roles applied to user</Typography>
        </Grid>
        <Grid item xs={4}></Grid>
        <Grid item xs={4}>
          {securityStore.allRolesListLessUserRoles.length ? (
            <AvailableRoles />
          ) : (
            <Typography variant='caption'>Loading available roles</Typography>
          )}
        </Grid>
        <Grid item xs={4}>
          {securityStore.allRolesListLessUserRoles.length ? (
            <UserRoles />
          ) : (
            <Typography variant='caption'>Loading users roles</Typography>
          )}
        </Grid>
        <Grid item xs={4} sx={{ marginTop: '10px' }}>
          <Typography variant='caption'>Read</Typography>
          <UserAbilities abilityArray={securityStore.userAbilities.readAbilities} />
          <Typography variant='caption'>Update</Typography>
          <UserAbilities abilityArray={securityStore.userAbilities.updateAbilities} />
          <Typography variant='caption'>Create</Typography>
          <UserAbilities abilityArray={securityStore.userAbilities.createAbilities} />
          <Typography variant='caption'>Delete</Typography>
          <UserAbilities abilityArray={securityStore.userAbilities.deleteAbilities} />
        </Grid>
      </Grid>
    )
  }

  return (
    <>
      <Grid container>
        {ability.can('update', 'GUI|UserRoles') || ability.can('manage', 'All') ? (
          <Grid item xs={12} sx={{ marginBottom: '20px' }}>
            <UserRoleButtons store={store} securityStore={securityStore} dispatch={dispatch} />
          </Grid>
        ) : null}
      </Grid>
      <ScrollArea {...props} Control={RoleEditArea} />
    </>
  )
}

export default RolesEdit
