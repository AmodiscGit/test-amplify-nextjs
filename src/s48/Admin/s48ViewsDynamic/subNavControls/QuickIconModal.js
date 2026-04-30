import React, { useState, useEffect } from 'react'
import Box from '@mui/material/Box'
import TextField from '@mui/material/TextField'
import Button from '@mui/material/Button'
import Icon from 'src/@core/components/icon'

// Props: { initialIcon: string, onCancel: fn, onSave: fn }
const QuickIconModal = ({ initialIcon = '', onCancel, onSave }) => {
  const [iconName, setIconName] = useState(initialIcon || '')

  useEffect(() => {
    setIconName(initialIcon || '')
  }, [initialIcon])

  const handleSubmit = e => {
    e?.preventDefault?.()
    const next = (iconName || '').trim()
    if (next.length === 0) return
    onSave?.(next)
  }

  return (
    <Box component='form' onSubmit={handleSubmit} sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 2 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <Icon icon={iconName || 'mdi:shape-outline'} fontSize={20} />
        Change icon
      </Box>
      <TextField
        autoFocus
        variant='standard'
        size='small'
        label='Icon name (Iconify)'
        value={iconName}
        onChange={e => setIconName(e.target.value)}
        onKeyDown={e => {
          if (e.key === 'Enter') handleSubmit(e)
        }}
        placeholder='ri:file-list-2-line'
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

export default QuickIconModal
