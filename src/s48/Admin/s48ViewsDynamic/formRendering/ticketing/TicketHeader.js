import { Typography, Box, Stack } from '@mui/material'
import { useObject } from 'src/s48/Admin/s48Hooks/appHooks'
import { useWindowManager } from 'src/s48/Admin/s48Hooks/appHooks'

const TicketHeader = props => {
  //console.log(`TicketHeader props`, props)
  const formObject = useObject(props.obId)
  const targetObject = useObject(formObject?.parentId)
  const { openWindow } = useWindowManager()

  const onOpenTargetObject = () => {
    if (targetObject) {
      openWindow(formObject?.parentId)
    }
  }

  const getBgColor = () => {
    if (formObject?.nameSpace === 'S48.SYS.TICKET') {
      return 'red'
    } else return 'blue'
  }

  return (
    <Box sx={{ width: '100%', bgcolor: getBgColor(), color: 'white', p: 2 }}>
      <Typography variant='h6' color={'white'}>
        ticket for:{' '}
        <Typography
          component='span'
          variant='h6'
          color='inherit'
          sx={{ textDecoration: 'underline', cursor: 'pointer' }}
          onClick={onOpenTargetObject}
        >
          <b>{targetObject?.objName}</b>
        </Typography>
      </Typography>

      <Typography variant='body1' color={'white'}>
        {formObject?.notes}
      </Typography>
      <Typography variant='caption' color={'white'}>
        rasied by: <b>{formObject?.creator}</b> on <b>{formObject?.createdAtLong}</b>
      </Typography>
    </Box>
  )
}

export default TicketHeader
