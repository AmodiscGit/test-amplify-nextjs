import React from 'react'
import { Box, Typography } from '@mui/material'

const renderControls = controls => {
  return controls.map((ctrl, idx) => (
    <Box
      key={idx}
      sx={{
        border: '1px solid #ccc',
        borderRadius: 2,
        p: 2,
        mb: 2
      }}
    >
      <Typography variant='body2'>Key: {ctrl.key}</Typography>
      <Typography variant='body2'>Type: {ctrl.type}</Typography>
      {ctrl.label && <Typography variant='body2'>Label: {ctrl.label}</Typography>}

      {Array.isArray(ctrl.controls) && ctrl.controls.length > 0 && (
        <Box sx={{ mt: 1, ml: 2 }}>{renderControls(ctrl.controls)}</Box>
      )}
    </Box>
  ))
}

const TemplateEditor = ({ data }) => {
  return <Box>{renderControls(data)}</Box>
}

export default TemplateEditor

// Example usage:
// import DynamicNestedControls from './DynamicNestedControls'
//
// const myData = [...the JSON above...]
//
// <DynamicNestedControls data={myData} />
