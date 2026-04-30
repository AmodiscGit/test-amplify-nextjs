import React, { useMemo } from 'react'
// ** MUI Imports
import Grid from '@mui/material/Grid'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import ControlRenderer from '../ControlRenderer'

const RowControl = React.memo(props => {
  const { prop, formObject } = props

  const contents = useMemo(
    () => (
      <Box style={{ flexGrow: 1, width: '100%', padding: '0px' }}>
        {formObject && prop.controls ? (
          <Grid container spacing={5} sx={{ marginTop: '0px' }}>
            {prop.controls.map((propDef, index) =>
              propDef.key !== 'ROW' ? (
                <ControlRenderer key={`grd-${propDef.key}|${index}`} {...props} prop={propDef} />
              ) : null
            )}
          </Grid>
        ) : (
          <Typography>...</Typography>
        )}
      </Box>
    ),
    [prop]
  )

  return (
    <div style={{ display: 'flex', width: '100%', marginTop: '-20px', marginBottom: '0px', padding: '0px' }}>
      {contents}
    </div>
  )
})

export default RowControl
