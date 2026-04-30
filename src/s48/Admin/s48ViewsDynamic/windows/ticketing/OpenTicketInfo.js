import { Box, Typography, Stack, IconButton, Chip } from '@mui/material'

import { useWindowManager, useBgColor } from 'src/s48/Admin/s48Hooks/appHooks'
import { useParentList } from 'src/s48/Admin/s48Hooks/appHooks'
import ErrorBoundary from '../../ErrorBoundary'

const OpenTicketInfo = ({ obId }) => {
  //TODO: Update objects ticlket count here
  //TODO: Change list to by namespace and parent when list updates correctly
  //console.log(`OpenTicketInfo obId`, obId)

  const tickets = useParentList({ parentId: obId, caller: 'OpenTicketInfo' })

  const { openWindow } = useWindowManager()
  const { primaryLight } = useBgColor(0.1)

  // useEffect(() => {
  //   //console.log(`OpenTicketInfo tickets`, tickets)
  // }, [tickets])

  return (
    <ErrorBoundary>
      {tickets?.length ? (
        <Box
          sx={{
            padding: '2px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: primaryLight.backgroundColor
          }}
        >
          <Stack spacing={3} direction='row'>
            <Box>
              <Typography variant='caption' sx={{ marginLeft: '10px' }}>
                TICKETS:
              </Typography>
            </Box>
            {tickets?.objects?.map(ticket => {
              if (ticket.nameSpace === 'S48.SYS.TICKET') {
                return (
                  <Chip
                    key={ticket.obId}
                    label={`${ticket.objName} - ${ticket.siloA}`}
                    size='small'
                    color='error'
                    onClick={() => openWindow(ticket.obId)}
                  />
                )
              } else {
                return null
              }
            })}
          </Stack>
        </Box>
      ) : null}
    </ErrorBoundary>
  )
}

export default OpenTicketInfo
