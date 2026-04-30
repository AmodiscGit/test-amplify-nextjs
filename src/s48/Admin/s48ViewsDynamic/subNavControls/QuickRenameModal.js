import React, { useState, useEffect } from 'react'
import Box from '@mui/material/Box'
import TextField from '@mui/material/TextField'
import Button from '@mui/material/Button'
import Icon from 'src/@core/components/icon'

// Props: { initialName: string, onCancel: fn, onSave: fn }
const QuickRenameModal = ({ initialName = '', onCancel, onSave }) => {
  const [name, setName] = useState(initialName || '')

  useEffect(() => {
    setName(initialName || '')
  }, [initialName])

  const handleSubmit = e => {
    e?.preventDefault?.()
    const next = (name || '').trim()
    if (next.length === 0) return
    onSave?.(next)
  }

  return (
    <Box component='form' onSubmit={handleSubmit} sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 2 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <Icon icon='material-symbols:drive-file-rename-outline' fontSize={20} />
        Rename subnav
      </Box>
      <TextField
        autoFocus
        variant='standard'
        size='small'
        label='Name'
        value={name}
        onChange={e => setName(e.target.value)}
        onKeyDown={e => {
          if (e.key === 'Enter') handleSubmit(e)
        }}
        fullWidth
      />
      <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1 }}>
        <Button onClick={onCancel}>Cancel</Button>
        <Button variant='contained' onClick={handleSubmit} startIcon={<Icon icon='mdi:check' />}>
          Save
        </Button>
      </Box>
    </Box>
  )
}

export default QuickRenameModal
