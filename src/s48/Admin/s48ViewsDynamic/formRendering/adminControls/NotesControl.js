//uses namespace  S48.SYS.NOTE
//inherits same read permissions as parent
//parent is PARENTID|KEY|SYS.NOTE (so will not show up in standard get children )
//Key (based on the control key) is in there so you can have multiple note areas for different things...
//Will also subscribe per note control to update on another user editing
// ** MUI Imports
import { useState, useEffect } from 'react'
// ** Context
import { useAuth } from 'src/s48/Hooks/useAuth'
import Box from '@mui/material/Box'
import MuiAvatar from '@mui/material/Avatar'
import Divider from '@mui/material/Divider'
import { styled } from '@mui/material/styles'
import Button from '@mui/material/Button'
import TimelineDot from '@mui/lab/TimelineDot'
import TimelineItem from '@mui/lab/TimelineItem'
import Typography from '@mui/material/Typography'
import IconButton from '@mui/material/IconButton'
import TimelineContent from '@mui/lab/TimelineContent'
import TimelineSeparator from '@mui/lab/TimelineSeparator'
import TimelineConnector from '@mui/lab/TimelineConnector'
import MuiTimeline from '@mui/lab/Timeline'

import TextField from '@mui/material/TextField'
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import DialogContentText from '@mui/material/DialogContentText'

// ** Icon Imports
import Icon from 'src/@core/components/icon'

// ** Hook Import
import { useSettings } from 'src/@core/hooks/useSettings'
import { stringToColor } from 'src/s48/Core/s48Utilities/colorUtils'

// Styled Timeline component
const Timeline = styled(MuiTimeline)({
  '& .MuiTimelineItem-root': {
    width: '100%',
    '&:before': {
      display: 'none'
    }
  }
})

// Styled component for the image of a shoe
const ImgShoe = styled('img')(({ theme }) => ({
  borderRadius: theme.shape.borderRadius
}))

const NotesControl = props => {
  // ** Hook & Var
  const { user } = useAuth()
  const { dispatch, prop, setProperty, formObject, store, canUpdate, designMode, template, setTemplate, isOver } = props
  const { settings } = useSettings()
  const { direction } = settings
  const [open, setOpen] = useState(false)
  const [noteText, setNoteText] = useState(null)
  const [addingNote, setAddingNote] = useState(false)
  const handleClickOpen = () => setOpen(true)
  const handleClose = () => setOpen(false)

  useEffect(() => {
    //console.log(`Can update for ${prop.key}`, canUpdate)

    const loadNotes = async () => {
      if (formObject) {
      }
    }
    loadNotes()
  }, [formObject?.vid, dispatch, prop.key])

  const hasError = () => {
    return store?.formValidation?.propMessages?.[prop.key] !== undefined
  }

  const handleAddAndClose = async () => {
    setOpen(false)
  }

  const handleChange = evt => {
    const value = evt.target.value.trim()
    setNoteText(value)
  }

  const Buttons = () => {
    if (prop?.readonly !== true && open === false && canUpdate === true) {
      return (
        <Button size='small' onClick={handleClickOpen}>
          Add note
        </Button>
      )
    } else {
      return null
    }
  }

  const getNoteColor = item => {
    //console.log(`item.createdAt > store.selectedObject.updatedAt`, item.createdAt, store.selectedObject.updatedAt)
    if (item.createdAt > store.selectedObject.updatedAt) {
      return 'success'
    } else {
      return 'warning'
    }
  }

  const getNoteAvatar = () => {}

  const NoteItems = () => {
    if (store?.notes[prop.key]) {
      return store.notes[prop.key].map((item, index) => (
        <TimelineItem key={`note-${item.obId}`}>
          <TimelineSeparator>
            <TimelineDot color={getNoteColor(item)} variant='outlined' />
            <TimelineConnector />
          </TimelineSeparator>
          <TimelineContent>
            <Box
              sx={{ mb: 2, display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}
            >
              <Typography variant='caption' sx={{ color: 'text.disabled' }}>
                {item.createdAtShort} - {item.createdAtTime}
              </Typography>
            </Box>
            <Typography variant='body2' sx={{ mb: 2 }}>
              {item?.noteText}
            </Typography>
            <Box sx={{ display: 'flex', alignItems: 'center' }}>
              <MuiAvatar
                style={{
                  fontSize: '8px', // Adjust the font size as needed
                  height: '20px',
                  width: '20px',
                  marginRight: '10px',
                  backgroundColor: stringToColor(user.name)
                }}
              ></MuiAvatar>
              <Typography variant='caption' sx={{ fontWeight: 500, color: 'text.primary' }}>
                {item.creator}
              </Typography>
            </Box>
          </TimelineContent>
        </TimelineItem>
      ))
    } else {
      return null
    }
  }

  return (
    <>
      <Dialog
        open={open}
        onClose={handleClose}
        aria-labelledby='form-dialog-title'
        maxWidth='sm'
        PaperProps={{
          style: {
            position: 'absolute',
            top: 100,
            right: 400,
            overflowY: 'visible',
            width: 550
          }
        }}
      >
        <DialogTitle id='form-dialog-title'>Add a note</DialogTitle>
        <DialogContent
          sx={{
            position: 'relative',
            pb: theme => `${theme.spacing(1)} !important`,
            px: theme => [`${theme.spacing(2)} !important`, `${theme.spacing(5)} !important`],
            pt: theme => [`${theme.spacing(2)} !important`, `${theme.spacing(5)} !important`],
            overflow: 'visible',
            zIndex: 100000
          }}
        >
          <TextField
            fullWidth
            autoFocus={true}
            label={`Note`}
            name={`input-note`}
            variant='standard'
            multiline={true}
            rows={5}
            key={`input-note`}
            defaultValue={''}
            onChange={handleChange}

            // onFocus={handleFocus}
          />
        </DialogContent>
        <DialogActions className='dialog-actions-dense'>
          <Button onClick={handleClose}>Cancel</Button>
          <Button onClick={handleAddAndClose}>Add</Button>
        </DialogActions>
      </Dialog>

      <div style={{ display: 'flex', alignItems: 'center', marginTop: '-10px' }}>
        {hasError() === true ? (
          <IconButton color='error' size='small' sx={{ marginLeft: -4 }}>
            <Icon icon='clarity:error-solid' />
          </IconButton>
        ) : null}
        <Typography sx={{ flexGrow: 1, margin: '0 8px' }}>
          {prop.label} {canUpdate === false ? '(read only)' : ''}
        </Typography>
        <Buttons />
      </div>

      <Timeline sx={{ marginTop: -1, marginLeft: -3 }}>
        <NoteItems />
      </Timeline>
    </>
  )
}

export default NotesControl
