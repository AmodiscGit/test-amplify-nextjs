import { useState } from 'react'
import { Box, Stack, Typography, Grid, IconButton } from '@mui/material'
import Icon from 'src/@core/components/icon'

import { useObject, useWindowManager } from 'src/s48/Admin/s48Hooks/appHooks'

const RoleLineItem = props => {
  const role = useObject(props?.roleId)
  const { openWindow } = useWindowManager()

  const [hover, setHover] = useState(false)
  // Move selected state up to parent for single selection control
  // Here, assume props.selectedId and props.onSelect are passed from parent

  const isSelected = props.selectedId === role?.obId

  return (
    <Grid
      container
      spacing={1}
      alignItems='center'
      sx={{
        backgroundColor: isSelected ? 'primary.light' : hover ? 'action.hover' : 'transparent',
        borderRadius: 1,
        cursor: 'pointer',
        transition: 'background-color 0.2s'
      }}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onClick={() => props.setSelectedId(role?.obId)}
    >
      <Grid item>
        <Stack direction='row' sx={{ width: '100%' }}>
          <IconButton
            onClick={e => {
              e.stopPropagation()
              openWindow(role?.obId)
            }}
          >
            <Icon icon='famicons:open-outline' />
          </IconButton>
          <Box>
            <Typography sx={{ marginTop: '7px' }}>{role?.objName}</Typography>
          </Box>
        </Stack>
      </Grid>
      <Grid item>
        <Typography variant='caption'>{role?.description}</Typography>
      </Grid>
    </Grid>
  )
}

export default RoleLineItem
