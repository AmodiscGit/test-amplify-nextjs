import React from 'react'
import { Grid, Box } from '@mui/material'
import ControlRenderer from '../../ControlRenderer'
import { renderLayoutControlsWithDropZones } from './utils/controlsWithDropZones'

/**
 * Example container that demonstrates how to integrate BetweenControlsDropZone
 * for layout controls like Cards, Boxes, Accordions, etc.
 *
 * This component shows how to render a form with layout controls that have
 * drop zones between them for reordering and adding new layout controls.
 */
const FormContainerWithLayoutDropZones = props => {
  const { formObject, devMode } = props

  // Get the controls from the form metadata
  const controls = formObject?.controls || []

  return (
    <Box sx={{ width: '100%', p: 2 }}>
      <Grid container spacing={3}>
        {/*
         * Use the utility function to render controls with drop zones
         * This will automatically add BetweenControlsDropZone components
         * between layout controls (Cards, Boxes, Accordions, etc.)
         */}
        {renderLayoutControlsWithDropZones(controls, props, ControlRenderer)}
      </Grid>
    </Box>
  )
}

export default FormContainerWithLayoutDropZones

/**
 * Alternative implementation showing manual integration:
 */
export const ManualFormContainerExample = props => {
  const { formObject, devMode } = props
  const controls = formObject?.controls || []

  return (
    <Box sx={{ width: '100%', p: 2 }}>
      {controls.map((control, index) => {
        const isLayoutControl = ['CARD', 'BOX', 'ACCORDION', 'TAB', 'ROW', 'COLUMNS'].includes(control.type)

        return (
          <React.Fragment key={`manual-${control.key}-${index}`}>
            {/* Manual drop zone integration */}
            {index === 0 && isLayoutControl && devMode && (
              <div style={{ margin: '8px 0' }}>
                {/* BetweenControlsDropZone would go here */}
                <div
                  style={{
                    height: '8px',
                    backgroundColor: 'rgba(138, 43, 226, 0.1)',
                    border: '1px dashed rgba(138, 43, 226, 0.3)',
                    borderRadius: '3px',
                    margin: '4px 0'
                  }}
                >
                  {/* Placeholder for drop zone */}
                </div>
              </div>
            )}

            {/* Render the control */}
            <ControlRenderer {...props} prop={control} />

            {/* Drop zone after each layout control */}
            {isLayoutControl && devMode && (
              <div style={{ margin: '8px 0' }}>
                <div
                  style={{
                    height: '8px',
                    backgroundColor: 'rgba(138, 43, 226, 0.1)',
                    border: '1px dashed rgba(138, 43, 226, 0.3)',
                    borderRadius: '3px',
                    margin: '4px 0'
                  }}
                >
                  {/* Placeholder for drop zone */}
                </div>
              </div>
            )}
          </React.Fragment>
        )
      })}
    </Box>
  )
}
