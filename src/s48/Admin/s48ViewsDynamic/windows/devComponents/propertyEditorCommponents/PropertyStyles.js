import { useEffect, useState, useRef } from 'react'
import {
  Button,
  Stack,
  Typography,
  Chip,
  Box,
  TextField,
  Checkbox,
  RadioGroup,
  Radio,
  FormControl,
  FormControlLabel,
  FormLabel,
  Slider
} from '@mui/material'

const PropertyStyles = props => {
  const { propData, handleStyleChange, onChange } = props

  return (
    <>
      <Stack direction={'row'} spacing={5} sx={{ marginBottom: 5 }}>
        <TextField
          name='icon'
          variant='standard'
          label='Icon'
          value={propData?.icon ?? ''}
          fullWidth
          onChange={onChange}
        />
        <TextField
          name='fontSize'
          variant='standard'
          type='number'
          label='Font size'
          value={propData?.style?.fontSize ?? ''}
          fullWidth
          onChange={handleStyleChange}
        />
        <TextField
          name='fontWeight'
          variant='standard'
          label='Font weight'
          value={propData?.style?.fontWeight ?? ''}
          fullWidth
          onChange={handleStyleChange}
        />
        <TextField
          name='color'
          variant='standard'
          label='Color'
          value={propData?.style?.color ?? ''}
          fullWidth
          onChange={handleStyleChange}
        />
        <TextField
          name='textAlign'
          variant='standard'
          label='Text Align'
          value={propData?.style?.textAlign ?? ''}
          fullWidth
          onChange={handleStyleChange}
        />
      </Stack>
      <Stack direction={'row'} spacing={5}>
        <TextField
          name='margin'
          variant='standard'
          label='Margin'
          value={propData?.style?.margin ?? ''}
          fullWidth
          onChange={handleStyleChange}
        />
        <TextField
          name='marginTop'
          variant='standard'
          label='Margin Top'
          value={propData?.style?.marginTop ?? ''}
          fullWidth
          onChange={handleStyleChange}
        />
        <TextField
          name='marginBottom'
          variant='standard'
          label='Margin Bottom'
          value={propData?.style?.marginBottom ?? ''}
          fullWidth
          onChange={handleStyleChange}
        />
      </Stack>
    </>
  )
}

export default PropertyStyles
