import Box from '@mui/material/Box'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'

export const WindowConfirmDialog = props => {
  console.log('WindowConfirmDialog props', props)

  const { confirmText } = props

  const handleOk = () => {
    props.handleConfirm(true, props.returnValue)
    props.closeModal()
  }

  const handleCancel = () => {
    props.handleConfirm(false)
    props.closeModal()
  }

  return (
    <>
      <Alert severity='warning' variant='filled' sx={{ marginTop: '5px' }}>
        {confirmText}
      </Alert>
      <Box
        sx={{
          marginTop: '35px',
          display: 'flex', // Added display flex
          justifyContent: 'flex-end', // Changed justifyContent to 'flex-end'
          px: theme => [`${theme.spacing(5)} !important`, `${theme.spacing(15)} !important`],
          pb: theme => [`${theme.spacing(8)} !important`, `${theme.spacing(12.5)} !important`]
        }}
      >
        <Button variant='contained' sx={{ mr: 1 }} onClick={handleOk}>
          OK
        </Button>
        <Button variant='outlined' color='secondary' onClick={handleCancel}>
          Cancel
        </Button>
      </Box>
    </>
  )
}

export default WindowConfirmDialog
