import { useEffect, useState } from 'react'
import { Box, Stack, Button, Grid } from '@mui/material'

import { useNamespaceList } from 'src/s48/Admin/s48Hooks/appHooks'
import RoleLineItem from './RoleLineItem'
import RoleAbilities from './RoleAbilities'

const UserRoleList = props => {
  const { formObject } = props

  const [roleIds, setRoleIds] = useState([])
  const [selectedId, setSelectedId] = useState([])

  const rolesList = useNamespaceList({ namespace: 'S48.SYS.SECURITY.ROLES.ROLE' })

  if (formObject?.nameSpace !== 'S48.SYS.SECURITY.USERS.USER') {
    console.warn("UserRoleList component expects formObject with nameSpace 'S48.SYS.SECURITY.USERS.USER'")
    return null
  }

  useEffect(() => {
    if (formObject) {
      setRoleIds(formObject?.roles)
    }
  }, [formObject])

  if (!roleIds) {
    return <div>Loading roles...</div>
  }

  if (roleIds.length === 0) {
    return <div>No roles assigned to this user.</div>
  }

  return (
    <Box sx={{ bgcolor: 'background.paper', p: 2, borderRadius: 2 }}>
      <Box display='flex' justifyContent='flex-end' mb={1}>
        <Button size='small' variant='outlined'>
          Add Role
        </Button>
      </Box>

      <Grid container spacing={1}>
        <Grid item xs={4}>
          <Stack direction={'column'} spacing={1}>
            {roleIds.map(roleId => {
              return (
                <RoleLineItem
                  key={`role-${roleId}`}
                  roleId={roleId}
                  selectedId={selectedId}
                  setSelectedId={setSelectedId}
                />
              )
            })}
          </Stack>
        </Grid>

        <Grid item xs={8}>
          <RoleAbilities roleId={selectedId} />
        </Grid>
      </Grid>
    </Box>
  )
}

export default UserRoleList
