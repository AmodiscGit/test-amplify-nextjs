import React, { useState, useRef, useEffect } from 'react'
import { useSelector } from 'react-redux'
import Box from '@mui/material/Box'
import Paper from '@mui/material/Paper'
import IconButton from '@mui/material/IconButton'
import Icon from 'src/@core/components/icon'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import TextField from '@mui/material/TextField'
import StickyNote from './stickyParts/StickyNote'
import { initialNotes } from './stickyParts/stickyMockData'
import { POSTIT_COLORS } from './stickyParts/stickyColors'

import { activeModuleConfig, activeSubnav } from 'src/s48/Store/slices/modules'
import { useObject, useParentList, useAuth } from '../../s48Hooks/appHooks'

const WindowStickyNotes = props => {
  const { formObject } = props
  const [notes, setNotes] = useState([])
  const auth = useAuth()
  const { user } = auth
  const stickyListRef = useRef(null)

  const { createAndSave, changeNameSpace } = useObject()

  const stickyParentId = `S48WINDOWSTICKY-${formObject.obId}`

  const stickyList = useParentList({ parentId: stickyParentId })

  useEffect(() => {
    // Only update notes if stickyList.ref has changed
    //console.log(`stickyList`, stickyList)
    if (stickyList.ref !== stickyListRef.current) {
      stickyListRef.current = stickyList.ref // Update the ref
      //console.log(`StickyNotes: stickyList updated`, stickyList.objects)
      setNotes(stickyList.objects) // Update notes
    }
  }, [stickyList.ref, stickyList.objects])

  //console.log('StickyNotes', { selectedSubnav, config })
  //console.log('StickyNotes List', stickyList)

  const handleNoteMouseDown = id => {
    setNotes(prev => {
      const maxZ = Math.max(...prev.map(n => n.zIndex || 1), 1)
      return prev.map(n => (n.obId === id ? { ...n, zIndex: maxZ + 1 } : n))
    })
  }

  const handleNoteChange = (id, newNote) => {
    setNotes(prev => prev.map(n => (n.obId === id ? newNote : n)))
  }

  const handleAddNote = async color => {
    return
    try {
      const newNote = await createAndSave({
        parentId: stickyParentId,
        nameSpace: 'STICKYNOTE',
        name: new Date().toISOString(),
        siloA: user.id,
        customProps: {
          notelocked: 'true',
          notePrivate: 'false',
          posx: '40',
          posy: '40',
          width: '350',
          height: '300',
          color: POSTIT_COLORS[0],
          notetext: ''
        }
      })
      //
      console.log(`StickyNotes: handleAddNote`, newNote)
    } catch (error) {
      console.error(`Error creating sticky note`, error)
    }
  }

  const handleDeleteNote = async note => {
    console.log('Delete note', note.nameSpace)
    //await changeNameSpace(note.obId, 'STICKYNOTE-ARCHIVED')
    //saveObject({ obId: note.obId })
  }

  // If no notes, show a single "add" sticky

  return (
    <>
      <Box sx={{ position: 'relative', width: '100vw', height: '100vh', background: '#f5f5f5' }}>
        <Paper
          elevation={6}
          sx={{
            position: 'absolute',
            left: 30,
            top: 30,
            width: 300,
            height: 100,
            bgcolor: 'rgba(255,255,255,0.5)',
            borderRadius: 2,
            boxShadow: 3,
            zIndex: 0,
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column'
          }}
        >
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              px: 1,
              py: 0.5,
              bgcolor: 'rgba(255,255,255,0.5)'
            }}
          >
            {/* <IconButton size='small' sx={{ mr: 1, color: '#333' }} onClick={handleAddNote}>
              <Icon icon='material-symbols-light:add' />
            </IconButton> */}
            <Box sx={{ flex: 1 }} />
          </Box>
          <Box sx={{ flex: 1, px: 2, py: 2, color: '#888', fontSize: 18, display: 'flex', alignItems: 'flex-start' }}>
            Click + to add a sticky note
          </Box>
        </Paper>{' '}
        {notes.map((note, idx) => (
          <StickyNote
            key={note.obId}
            obId={note.obId}
            onChange={handleNoteChange}
            onMouseDown={handleNoteMouseDown}
            onDelete={handleDeleteNote}
            onAdd={handleAddNote}
            showAdd={false}
          />
        ))}
      </Box>

      <Box sx={{ position: 'relative', width: '100vw', height: '100vh', background: '#f5f5f5' }}></Box>
    </>
  )
}

export default WindowStickyNotes
