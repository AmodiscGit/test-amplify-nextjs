import React, { useMemo } from 'react'
// ** MUI Imports
import Grid from '@mui/material/Grid'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import ControlRenderer from '../ControlRenderer'

const ButtonRowControl = React.memo(props => {
  const { prop, formObject } = props
  //console.log('ButtonRowControl props', props)

  return (
    <Box
      sx={{
        display: 'flex',
        width: '100%',
        marginTop: '0px',
        marginBottom: '-10px',
        padding: '5px',
        justifyContent: 'flex-end',
        gap: 2, // moved gap here
        backgroundColor: prop?.style?.bgColor ?? prop?.style?.backGroundColor ?? 'rgba(0, 0, 0, 0.04)'
      }}
    >
      {formObject && prop.controls ? (
        prop.controls.map(
          (propDef, index) =>
            propDef.key !== 'ROW' && <ControlRenderer key={`grd-${propDef.key}|${index}`} {...props} prop={propDef} />
        )
      ) : (
        <Typography>...</Typography>
      )}
    </Box>
  )
})

export default ButtonRowControl
