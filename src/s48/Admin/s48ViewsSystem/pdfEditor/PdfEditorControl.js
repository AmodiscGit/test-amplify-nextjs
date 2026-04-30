import React, { useState } from 'react'
import {
  Box,
  Paper,
  Typography,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button
} from '@mui/material'
import EditIcon from '@mui/icons-material/Edit'

function PdfElement({ element, onEdit }) {
  const [hover, setHover] = useState(false)

  // Determine element content based on type
  const content =
    element.type === 'text' ? (
      <Typography sx={{ fontSize: element.fontSize, fontWeight: element.fontWeight || 400 }}>{element.text}</Typography>
    ) : element.type === 'image' ? (
      <Box component='img' src={element.src} alt='' sx={{ width: element.width, height: element.height }} />
    ) : null

  return (
    <Box
      sx={{ position: 'absolute', top: element.y, left: element.x }}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      {content}
      {hover && (
        <IconButton size='small' onClick={() => onEdit(element)} sx={{ position: 'absolute', top: 0, right: 0 }}>
          <EditIcon fontSize='small' />
        </IconButton>
      )}
    </Box>
  )
}

function PdfPage({ pageData, pageNumber, onEdit }) {
  return (
    <Paper
      elevation={0}
      sx={{ width: pageData.width, height: pageData.height, position: 'relative', backgroundColor: '#fff', mb: 4 }}
    >
      {pageData.elements.map((el, idx) => (
        <PdfElement key={idx} element={el} onEdit={onEdit} />
      ))}
      {/* Optional page number display */}
      {pageNumber && (
        <Typography variant='caption' sx={{ position: 'absolute', bottom: 8, right: 8, color: 'gray' }}>
          {pageNumber}
        </Typography>
      )}
    </Paper>
  )
}

export default function PdfDocument({ data, showPageNumbers = true }) {
  const [selectedElement, setSelectedElement] = useState(null)
  const handleEdit = element => setSelectedElement(element)

  return (
    <Box sx={{ p: 2 }}>
      {data.pages.map((page, index) => (
        <PdfPage key={index} pageData={page} pageNumber={showPageNumbers ? index + 1 : null} onEdit={handleEdit} />
      ))}

      {/* Edit JSON Dialog */}
      <Dialog open={Boolean(selectedElement)} onClose={() => setSelectedElement(null)} maxWidth='sm' fullWidth>
        <DialogTitle>Edit Element JSON</DialogTitle>
        <DialogContent dividers>
          {selectedElement && (
            <pre style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
              {JSON.stringify(selectedElement, null, 2)}
            </pre>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSelectedElement(null)}>Close</Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}
