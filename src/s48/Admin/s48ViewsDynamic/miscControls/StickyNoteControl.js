import React, { useState, useRef, useEffect } from 'react'
import { useSelector } from 'react-redux'
import Box from '@mui/material/Box'
import Paper from '@mui/material/Paper'
import IconButton from '@mui/material/IconButton'
import Button from '@mui/material/Button'
import Icon from 'src/@core/components/icon'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import TextField from '@mui/material/TextField'
import StickyNote from './stickyParts/StickyNote'
import { initialNotes } from './stickyParts/stickyMockData'
import { POSTIT_COLORS } from './stickyParts/stickyColors'

import { activeModuleConfig, activeSubnav } from 'src/s48/Store/slices/modules'
import { useObject, useParentList, useAuth } from '../../s48Hooks/appHooks'

const StickyNotes = () => {
  const [notes, setNotes] = useState([])
  const [zIndexMap, setZIndexMap] = useState({})
  const [isTiled, setIsTiled] = useState(false)
  const containerRef = useRef(null) // Ref for the container element
  const auth = useAuth()
  const { user } = auth
  const stickyListRef = useRef(null)
  const config = useSelector(activeModuleConfig)
  const selectedSubnav = useSelector(activeSubnav)
  const { createAndSave, changeNameSpace } = useObject()

  const stickyParentId = `S48STICKY-${selectedSubnav?.stickys?.parentId}`

  const stickyList = useParentList({
    parentId: stickyParentId,
    // keep legacy filter until configs are migrated
    filterKey: selectedSubnav?.stickys?.filterKey,
    filterValue: selectedSubnav?.stickys?.filterValue
  })

  useEffect(() => {
    if (stickyList.ref !== stickyListRef.current) {
      stickyListRef.current = stickyList.ref
      //console.log(`StickyNotes: stickyList updated`, stickyList.objects)
      setNotes(stickyList.objects)
    }
  }, [stickyList.ref, stickyList.objects])

  const handleNoteMouseDown = id => {
    setZIndexMap(prev => {
      const maxZ = Math.max(...Object.values(prev), 1)
      return { ...prev, [id]: maxZ + 1 }
    })
  }

  const handleNoteChange = (id, newNote) => {
    setNotes(prev => prev.map(n => (n.obId === id ? newNote : n)))
  }

  const handleAddNote = async noteIn => {
    try {
      const newNote = await createAndSave({
        parentId: stickyParentId,
        nameSpace: 'STICKYNOTE',
        name: new Date().toISOString(),
        siloA: user.id,
        customProps: {
          notelocked: 'true',
          posx: '40',
          posy: '40',
          width: '350',
          height: '300',
          color: POSTIT_COLORS[0],
          notetext: ''
        }
      })
      console.log(`StickyNotes: handleAddNote`, newNote)
    } catch (error) {
      console.error(`Error creating sticky note`, error)
    }
  }

  const handleDeleteNote = async note => {
    console.log('Delete note', note.nameSpace)
  }

  const toggleTileMode = () => {
    setIsTiled(prev => !prev)
  }

  const calculateTiledPositions = () => {
    const containerWidth = containerRef.current?.offsetWidth || window.innerWidth
    const minNoteWidth = 250
    const maxNoteWidth = 400
    const gap = 20
    const leftMargin = 20
    const stripHeight = 40

    const columns = Math.max(1, Math.floor((containerWidth + gap) / (maxNoteWidth + gap)))
    const noteWidth = Math.min(maxNoteWidth, Math.max(minNoteWidth, (containerWidth - gap * (columns - 1)) / columns))

    let currentRowHeights = Array(columns).fill(0) // Track the height of each column

    return notes.map((note, index) => {
      const col = index % columns
      const row = Math.floor(index / columns)
      const posx = col * (noteWidth + gap) + leftMargin
      const posy = currentRowHeights[col] + stripHeight

      // Update the height of the current column
      currentRowHeights[col] += note.height ? +note.height + gap : 300 + gap

      return {
        ...note,
        posx,
        posy,
        width: noteWidth
      }
    })
  }

  const tiledNotes = isTiled ? calculateTiledPositions() : notes

  return (
    <Box
      sx={{
        position: 'relative',
        width: '100%',
        maxWidth: '100vw',
        height: '100vh',
        background: '#f5f5f5',
        display: 'flex',
        flexDirection: 'column' // Ensure the top bar and notes area are stacked vertically
      }}
    >
      {/* Static Top Bar */}
      <Box
        sx={{
          position: 'sticky', // Keep the top bar fixed at the top
          top: 0,
          left: 0,
          width: '100%',
          height: 40,
          bgcolor: '#ddd',
          display: 'flex',
          alignItems: 'center',
          px: 2,
          boxShadow: '0px 2px 4px rgba(0,0,0,0.1)',
          zIndex: 10 // Ensure it stays above the notes area
        }}
      >
        <IconButton size='small' sx={{ mr: 1, color: '#333' }} onClick={toggleTileMode}>
          <Icon icon={isTiled ? 'mdi:grid-off' : 'mdi:grid'} />
        </IconButton>
        <Box sx={{ flex: 1 }} />
      </Box>
      <Button size='small' sx={{ color: '#333' }} onClick={() => handleAddNote()} title='Add Sticky Note'>
        <Icon icon='mdi:plus' />
      </Button>
      {/* Scrollable Notes Area */}
      <Box
        ref={containerRef} // Attach the ref to the container
        sx={{
          flex: 1, // Allow the notes area to take up the remaining space
          overflowY: 'auto', // Enable vertical scrolling
          padding: 2 // Add some padding around the notes
        }}
      >
        {tiledNotes.map(note => (
          <StickyNote
            key={note.obId}
            obId={note.obId}
            zIndex={zIndexMap[note.obId] || 1}
            onChange={handleNoteChange}
            onMouseDown={handleNoteMouseDown}
            onDelete={handleDeleteNote}
            onAdd={handleAddNote}
            showAdd={false}
            overridePosition={isTiled ? { x: +note.posx, y: +note.posy } : null}
            overrideWidth={isTiled ? note.width : null}
            disableDrag={isTiled} // Disable drag when in Tile mode
          />
        ))}
      </Box>
    </Box>
  )
}

export default StickyNotes
