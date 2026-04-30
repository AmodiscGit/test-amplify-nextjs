// ** MUI Imports
import Grid from '@mui/material/Grid'
import Button from '@mui/material/Button'
import Alert from '@mui/material/Alert'

import { cancelChanges, saveUserRoles, getRoles } from 'src/s48/Store/slices/securityStore'

const UserRoleButtons = props => {
  const { store, securityStore, dispatch } = props

  const onApplyClick = async () => {
    console.log(`Apply userId:`, store.selectedObject.obId)
    console.log('Apply roleIds', securityStore.userRoleIds)
    await dispatch(
      saveUserRoles({
        userId: store.selectedObject.obId,
        rolesArray: securityStore.userRoleIds,
        stateName: store.stateName
      })
    )
  }

  const onCancelClick = () => {
    dispatch(cancelChanges())
  }

  return (
    <Grid
      item
      sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'flex-end !important',
        flexGrow: 1,
        minHeight: '60px' // Set your desired fixed height
      }}
    >
      {securityStore.rolesChanged === true ? (
        <>
          <Button variant='outline' size='small' sx={{ ml: 2 }} onClick={onCancelClick}>
            Cancel
          </Button>
          <Button variant='contained' size='small' sx={{ ml: 2 }} onClick={onApplyClick}>
            Apply changes
          </Button>
        </>
      ) : (
        <Alert severity='info' sx={{ marginTop: '5px', width: '100%' }}>
          Click on the roles in each list to move them between lists
        </Alert>
      )}
    </Grid>
  )
}

export default UserRoleButtons
