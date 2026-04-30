import React, { useState } from 'react'
import { Box, Card, CardContent, Typography, Switch, FormControlLabel, Divider, Alert, AlertTitle } from '@mui/material'
import { useSelector } from 'react-redux'

// Import the layout controls to test
import CardControl from '../CardControl'
import BoxControl from '../BoxControl'
import AccordionControl from '../AccordionControl'
import RowControl from '../RowControl'
import BetweenControlsDropZone from '../BetweenControlsDropZone'

/**
 * Demo component that shows the layout control drop zone system in action
 * This component creates a test environment with multiple layout controls
 * and demonstrates the purple drop zones between them
 */
const LayoutDropZoneDemo = () => {
  const [devMode, setDevMode] = useState(true)

  // Mock form object with layout controls
  const mockFormObject = {
    obId: 'demo-form',
    nameSpace: 'demo',
    vid: 1,
    controls: []
  }

  // Mock layout controls for testing
  const mockLayoutControls = [
    {
      key: 'card1',
      type: 'CARD',
      label: 'First Card',
      controls: [
        { key: 'input1', type: 'INPUT', label: 'Input 1' },
        { key: 'input2', type: 'INPUT', label: 'Input 2' }
      ],
      visible: true
    },
    {
      key: 'box1',
      type: 'BOX',
      label: 'Box Container',
      controls: [{ key: 'input3', type: 'INPUT', label: 'Input 3' }],
      visible: true
    },
    {
      key: 'accordion1',
      type: 'ACCORDION',
      label: 'Accordion Section',
      controls: [
        { key: 'input4', type: 'INPUT', label: 'Input 4' },
        { key: 'input5', type: 'INPUT', label: 'Input 5' }
      ],
      visible: true
    }
  ]

  const renderLayoutControl = (control, index) => {
    const commonProps = {
      prop: control,
      formObject: mockFormObject,
      devMode,
      store: { formObject: mockFormObject },
      storeGlobal: {},
      dispatch: action => console.log('Demo dispatch:', action),
      setProperty: () => {},
      setProperties: () => {},
      ability: {},
      abilitiesCan: () => true,
      Components: {}
    }

    switch (control.type) {
      case 'CARD':
        return <CardControl key={`card-${control.key}-${index}`} {...commonProps} />
      case 'BOX':
        return <BoxControl key={`box-${control.key}-${index}`} {...commonProps} />
      case 'ACCORDION':
        return <AccordionControl key={`accordion-${control.key}-${index}`} {...commonProps} />
      case 'ROW':
        return <RowControl key={`row-${control.key}-${index}`} {...commonProps} />
      default:
        return null
    }
  }

  return (
    <Box sx={{ p: 3, backgroundColor: '#f5f5f5', minHeight: '100vh' }}>
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant='h4' gutterBottom>
            Layout Control Drop Zone Demo
          </Typography>

          <Typography variant='body1' paragraph>
            This demo shows the layout control drop zone system with purple-themed drop zones between layout controls
            (Cards, Boxes, Accordions, etc.).
          </Typography>

          <FormControlLabel
            control={<Switch checked={devMode} onChange={e => setDevMode(e.target.checked)} color='primary' />}
            label='Developer Mode (toggles drop zones)'
          />

          <Alert severity='info' sx={{ mt: 2 }}>
            <AlertTitle>How to Test</AlertTitle>
            <Typography variant='body2'>
              1. Turn on Developer Mode above
              <br />
              2. Drag any layout control (the entire card/box/accordion)
              <br />
              3. Watch for purple drop zones appearing between other layout controls
              <br />
              4. Drop zones only appear during layout control drag operations
            </Typography>
          </Alert>
        </CardContent>
      </Card>

      <Typography variant='h6' gutterBottom>
        Layout Controls with Drop Zones:
      </Typography>

      <Box sx={{ space: 2 }}>
        {mockLayoutControls.map((control, index) => (
          <React.Fragment key={`demo-control-${control.key}-${index}`}>
            {/* Drop zone before first control */}
            {index === 0 && (
              <BetweenControlsDropZone
                beforeControlKey={null}
                afterControlKey={control.key}
                formObject={mockFormObject}
                devMode={devMode}
              />
            )}

            {/* The layout control itself */}
            <Box sx={{ mb: 2 }}>{renderLayoutControl(control, index)}</Box>

            {/* Drop zone after each control */}
            <BetweenControlsDropZone
              beforeControlKey={control.key}
              afterControlKey={index < mockLayoutControls.length - 1 ? mockLayoutControls[index + 1].key : null}
              formObject={mockFormObject}
              devMode={devMode}
            />
          </React.Fragment>
        ))}
      </Box>

      <Divider sx={{ my: 4 }} />

      <Card>
        <CardContent>
          <Typography variant='h6' gutterBottom>
            Color Coding:
          </Typography>

          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Box
                sx={{
                  width: 20,
                  height: 20,
                  backgroundColor: 'rgba(138, 43, 226, 0.3)',
                  border: '2px dashed rgba(138, 43, 226, 0.5)'
                }}
              />
              <Typography variant='body2'>
                Purple drop zones - for layout controls (Cards, Boxes, Accordions, etc.)
              </Typography>
            </Box>

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Box
                sx={{
                  width: 20,
                  height: 20,
                  backgroundColor: 'rgba(25, 118, 210, 0.3)',
                  border: '2px dashed rgba(25, 118, 210, 0.5)'
                }}
              />
              <Typography variant='body2'>Blue drop zones - for regular input controls (Text, Select, etc.)</Typography>
            </Box>
          </Box>
        </CardContent>
      </Card>
    </Box>
  )
}

export default LayoutDropZoneDemo
