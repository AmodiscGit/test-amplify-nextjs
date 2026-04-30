import React, { useState, useEffect, useRef } from 'react'
import Draggable from 'react-draggable'
import { ResizableBox } from 'react-resizable'
import Paper from '@mui/material/Paper'
import Box from '@mui/material/Box'
import IconButton from '@mui/material/IconButton'
import Icon from 'src/@core/components/icon'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import TextField from '@mui/material/TextField'
import { POSTIT_COLORS } from './stickyColors'
import { Typography } from '@mui/material'

import { useAuth } from 'src/s48/Admin/s48Hooks/appHooks'
import { useObject } from 'src/s48/Admin/s48Hooks/appHooks'

const StickyNote = ({
  obId,
  zIndex,
  onMouseDown,
  onDelete,
  onAdd,
  showAdd,
  overridePosition,
  overrideWidth,
  disableDrag
}) => {
  const auth = useAuth()
  const { user } = auth
  const note = useObject(obId)
  const [anchorEl, setAnchorEl] = useState(null)
  const [localText, setLocalText] = useState(note?.notetext || '') // Local state for notetext
  const [isEdited, setIsEdited] = useState(false)
  const [isSaving, setIsSaving] = useState(false) // Track saving state

  const lastEditRef = useRef(Date.now())
  const debounceTimeoutRef = useRef(null)
  const contentRef = useRef(null) // Define contentRef to measure the height of the content

  const handleTextChange = e => {
    setLocalText(e.target.value) // Update local state
    lastEditRef.current = Date.now()
    setIsEdited(true)
  }

  const handleSaveText = async () => {
    if (localText !== note.notetext) {
      setIsSaving(true) // Show saving icon
      note.notetext = localText // Save local state to the note object
      await note.save() // Wait for the save operation to complete
      setIsSaving(false) // Hide saving icon
      setIsEdited(false)
    }
  }

  const handleColorChange = c => {
    note.color = c
    handleMenuClose()
    note.save() // Save immediately after color change
  }

  const handleDragStop = (e, data) => {
    if (!disableDrag && !overridePosition) {
      note.posx = data.x.toString()
      note.posy = data.y.toString()
      note.save() // Save immediately after moving
      if (onMouseDown) onMouseDown(note.obId)
    }
  }

  const handleResize = (event, { size }) => {
    note.width = size.width.toString()
    note.height = size.height.toString()
    note.save() // Save immediately after resizing
  }

  const isOwner = () => {
    return note.siloA === user.id
  }

  useEffect(() => {
    if (isEdited) {
      // Clear any existing debounce timeout
      if (debounceTimeoutRef.current) {
        clearTimeout(debounceTimeoutRef.current)
      }

      // Set a new debounce timeout
      debounceTimeoutRef.current = setTimeout(() => {
        handleSaveText() // Save after debounce period
      }, 1000) // Debounce period: 1 second
    }

    return () => {
      if (debounceTimeoutRef.current) {
        clearTimeout(debounceTimeoutRef.current)
      }
    }
  }, [localText, isEdited]) // Trigger debounce logic when localText changes

  useEffect(() => {
    // Update localText if note.notetext changes and is different from localText
    if (note?.notetext !== localText) {
      setLocalText(note.notetext)
    }
  }, [note?.notetext]) // Listen for changes in note.notetext

  const handleMenuOpen = e => {
    setAnchorEl(e.currentTarget)
    if (onMouseDown) onMouseDown(note.obId)
  }
  const handleMenuClose = () => setAnchorEl(null)

  const handleDelete = () => {
    handleMenuClose()
    onDelete(note.obId)
  }

  // Adjust height based on content
  useEffect(() => {
    if (contentRef.current) {
      const contentHeight = contentRef.current.offsetHeight
      if (contentHeight > +note.height) {
        note.height = contentHeight.toString() // Update the note's height
        note.save() // Save immediately after height adjustment
      }
    }
  }, [localText]) // Recalculate when the text changes

  return (
    <Draggable
      handle='.sticky-note-drag-handle'
      position={overridePosition || { x: +note.posx, y: +note.posy }} // Use overridePosition if provided
      onStop={handleDragStop}
      bounds='parent'
      disabled={disableDrag} // Disable drag when in Tile mode
    >
      <div
        style={{
          position: 'absolute',
          zIndex: zIndex || 1,
          width: overrideWidth || note.width,
          height: note.height // Dynamically set the height
        }}
      >
        <ResizableBox
          width={overrideWidth || +note.width}
          height={+note.height}
          minConstraints={[200, 120]}
          maxConstraints={[600, 600]}
          onResizeStop={handleResize}
        >
          <Paper
            elevation={16}
            sx={{
              width: '100%',
              height: '100%',
              bgcolor: note?.color ?? POSTIT_COLORS[0],
              borderRadius: 2,
              boxShadow: '0px 6px 24px 8px rgba(60,60,60,0.22), 0px 2px 8px 0px rgba(0,0,0,0.10)',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column'
            }}
          >
            {/* Top bar with add (if shown) and ellipsis */}
            <Box
              className='sticky-note-drag-handle'
              sx={{
                display: 'flex',
                alignItems: 'center',
                px: 1,
                py: 0.5,
                bgcolor: 'rgba(255,255,255,0.5)',
                cursor: 'move',
                userSelect: 'none'
              }}
            >
              <IconButton
                size='small'
                sx={{ mr: 1, color: '#333' }}
                onClick={() => {
                  onAdd(note)
                }}
              >
                <Icon icon='material-symbols-light:add' />
              </IconButton>

              <Box sx={{ flex: 1 }} />
              {isSaving && (
                <IconButton size='small' sx={{ color: 'rgba(160, 155, 155, 0.5)' }}>
                  <Icon icon='majesticons:save-line' />
                </IconButton>
              )}
              <Typography
                sx={{
                  fontSize: 11,
                  color: 'rgba(40,40,40,0.38)',
                  ml: 1,
                  mr: 0.5,
                  fontWeight: 400,
                  textAlign: 'right',
                  minWidth: 0
                }}
                noWrap
              >
                {isOwner() === true ? 'My Note' : note?.creator} - {note.createdAtShort}
              </Typography>
              <IconButton size='small' onClick={handleMenuOpen}>
                <Icon icon='mdi:dots-horizontal' />
              </IconButton>
            </Box>

            {/* Text area */}
            <TextField
              multiline
              value={localText} // Use local state for text
              onChange={handleTextChange}
              onFocus={() => onMouseDown(note.obId)}
              variant='standard'
              fullWidth
              placeholder='Type your note...'
              inputRef={contentRef} // Attach contentRef to measure height
              InputProps={{
                disableUnderline: true,
                sx: {
                  px: 2,
                  py: 1,
                  fontSize: 16,
                  bgcolor: 'transparent',
                  flex: 1,
                  minHeight: 0,
                  border: 'none',
                  fontWeight: 500,
                  alignItems: 'flex-start'
                }
              }}
              sx={{
                flex: 1,
                bgcolor: 'rgba(255,255,255,0.5)',
                border: 'none',
                minHeight: 0,
                fontSize: 16,
                resize: 'none',
                fontFamily: 'Segoe UI, Arial, sans-serif',
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent: 'flex-start'
              }}
              inputProps={{
                style: { verticalAlign: 'top', textAlign: 'left' }
              }}
            />
          </Paper>
        </ResizableBox>
      </div>
    </Draggable>
  )
}

export default StickyNote
