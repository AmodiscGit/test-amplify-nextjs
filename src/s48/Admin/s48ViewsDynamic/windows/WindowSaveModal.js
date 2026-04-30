import { Button, Stack, Typography } from '@mui/material'

const WindowSaveModal = props => {
  const { formObject, closeModal, closeWindow } = props

  const handleSaveAndClose = () => {
    formObject.save()
    //closeModal()
    closeWindow(formObject.obId)
  }

  const handleCancelAndClose = () => {
    formObject.revertEdits()
    //closeModal()
    closeWindow(formObject.obId)
  }

  return (
    <div style={{ padding: '10px' }}>
      <Typography variant='h6'>There are unsaved changes</Typography>
      <Typography variant='body1'>How would you like to proceed?</Typography>
      <Stack direction='column' spacing={2} sx={{ mt: 7, justifyContent: 'center' }}>
        <Button variant='outlined' onClick={closeModal}>
          Back
        </Button>
        <Button variant='outlined' color='error' onClick={handleCancelAndClose}>
          Cancel & Close
        </Button>
        <Button variant='contained' onClick={handleSaveAndClose}>
          Save & Close
        </Button>
      </Stack>
    </div>
  )
}

export default WindowSaveModal
