import Box from '@mui/material/Box'
import RoleAbilities from './RoleAbilities'

const AbilitiesEditor = props => {
  if (!props?.formObject?.obId) {
    return null
  }

  return (
    <Box
      sx={{
        width: '100%',
        marginTop: '10px',
        bgcolor: theme => theme.palette.background.paper,
        padding: 2
      }}
    >
      <RoleAbilities roleId={props?.formObject?.obId} allowDelete={true} />
    </Box>
  )
}

export default AbilitiesEditor
