import React, { useEffect, useState, useMemo } from 'react'
import { useSelector, shallowEqual } from 'react-redux'
// ** MUI Imports
import Grid from '@mui/material/Grid'
import Box from '@mui/material/Box'
import CardContent from '@mui/material/CardContent'
import Typography from '@mui/material/Typography'
import ControlRenderer from '../ControlRenderer'

// ** Icon Imports
import Icon from 'src/@core/components/icon'
import { useTheme } from '@mui/material/styles'

const BoxControl = React.memo(props => {
  //console.log('AccordionControl props', props)
  const { prop, formObject } = props
  //const formObject = useSelector(state => state.objects.objectData[props.obId], shallowEqual)
  //console.log('Accordion prop', prop)
  //console.log('Accordion formObject', formObject)

  // Import useTheme from MUI

  const theme = useTheme()

  const boxContent = useMemo(
    () => (
      <Box
        sx={{
          zIndex: 1, // Ensure the box is on the same z-index level as other components
          flexGrow: 1,
          width: '100%',
          height: prop?.style?.height,
          padding: prop?.style?.padding ?? '0px',
          marginTop: prop?.style?.marginTop ?? '0px',
          marginBottom: prop?.style?.marginBottom ?? '10px',
          backgroundColor: prop?.style?.backgroundColor ?? theme.palette.background.paper,
          boxShadow: prop?.style?.boxShadow ?? 'none',
          opacity: prop?.style?.opacity ?? 1,
          border: `1px solid ${theme.palette.divider}`, // Add Card-like border
          borderRadius: theme.shape.borderRadius // Match Card's border radius
        }}
      >
        {formObject && prop.controls ? (
          <Grid spacing={prop?.spacing ?? 5} container style={{ marginTop: '-30px' }}>
            {prop.controls.map((propDef, index) =>
              propDef.key !== 'BOX' ? (
                <ControlRenderer key={`grd-${propDef.key}|${index}`} {...props} prop={propDef} />
              ) : null
            )}
          </Grid>
        ) : (
          <Typography>...</Typography>
        )}
      </Box>
    ),
    [prop, theme]
  )

  return <div style={{ display: 'flex', width: '100%' }}>{boxContent}</div>
})

export default BoxControl
