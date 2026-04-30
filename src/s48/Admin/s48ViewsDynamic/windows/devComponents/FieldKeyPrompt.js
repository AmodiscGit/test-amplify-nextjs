import React, { useMemo, useState } from 'react'
import { Box, Stack, Button, TextField, Typography, Slider } from '@mui/material'

const normalize = s =>
  (s || '')
    .toString()
    .trim()
    .replace(/\s+/g, '_')
    .replace(/[^a-zA-Z0-9_]/g, '')

const FieldKeyPrompt = ({
  initialKey = '',
  initialLabel = '',
  existingKeys = [],
  title = 'New Field Key',
  helpText = 'Choose a unique key. Use letters, numbers, and underscore only. No spaces.',
  controlType,
  initialColsize,
  onConfirm,
  onCancel
}) => {
  const layoutTypes = useMemo(
    () =>
      new Set([
        'CARD',
        'BOX',
        'ACCORDION',
        'TAB',
        'TABS',
        'ROW',
        'COLUMNS',
        'COLUMNS2',
        'COLUMNS3',
        'DIVIDER',
        'SPACER',
        'PATH'
      ]),
    []
  )
  const isLayout = layoutTypes.has((controlType || '').toUpperCase())
  const existing = useMemo(() => new Set(existingKeys || []), [existingKeys])

  const [value, setValue] = useState(() => {
    if (isLayout) return normalize(initialKey).toUpperCase()
    // Inputs: start empty, do not pre-populate
    return ''
  })
  const [label, setLabel] = useState(() => initialLabel || (isLayout && controlType ? `New ${controlType}` : ''))
  const [colsize, setColsize] = useState(() => (isLayout ? undefined : initialColsize ?? 2))

  const isValidPattern = /^[A-Za-z_][A-Za-z0-9_]*$/.test(value)
  const isUnique = value && !existing.has(value)
  const hasError = !isValidPattern || !isUnique

  // Inline content meant to be rendered inside WindowModal via useModal
  return (
    <Box sx={{ p: 2 }}>
      <Typography variant='h6' sx={{ mb: 1 }}>
        {title}
      </Typography>
      <Typography variant='body2' sx={{ mb: 2 }}>
        {helpText}
      </Typography>
      <TextField
        sx={{ marginTop: '10px' }}
        autoFocus
        variant='standard'
        fullWidth
        size='small'
        label='Field key'
        value={value}
        onChange={e => {
          const next = normalize(e.target.value)
          setValue(isLayout ? next.toUpperCase() : next)
        }}
        error={hasError}
        helperText={
          !isValidPattern
            ? 'Must start with a letter or underscore; only letters, numbers, and underscore.'
            : !isUnique
            ? 'Key already exists.'
            : ' '
        }
      />
      <TextField
        sx={{ marginTop: '10px' }}
        variant='standard'
        fullWidth
        size='small'
        label='Label'
        value={label}
        onChange={e => setLabel(e.target.value)}
      />
      {!isLayout && (
        <Box sx={{ mt: 2 }}>
          <Typography variant='caption' sx={{ display: 'block', mb: 1 }}>
            Column size
          </Typography>
          <Slider
            size='small'
            value={colsize}
            min={1}
            max={12}
            step={1}
            onChange={(_e, v) => setColsize(Array.isArray(v) ? v[0] : v)}
            valueLabelDisplay='auto'
          />
        </Box>
      )}
      <Stack direction='row' spacing={1} sx={{ mt: 2, justifyContent: 'flex-end' }}>
        <Button onClick={onCancel}>Cancel</Button>
        <Button variant='contained' disabled={hasError} onClick={() => onConfirm?.(value, label, colsize)}>
          Create
        </Button>
      </Stack>
    </Box>
  )
}

export default FieldKeyPrompt
