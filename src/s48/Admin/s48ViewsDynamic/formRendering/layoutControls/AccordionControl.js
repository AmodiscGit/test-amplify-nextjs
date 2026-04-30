import React, { useEffect, useState, useMemo } from 'react'
import { useSelector, shallowEqual } from 'react-redux'
// ** MUI Imports
import Grid from '@mui/material/Grid'
import Accordion from '@mui/material/Accordion'
import Typography from '@mui/material/Typography'
import AccordionSummary from '@mui/material/AccordionSummary'
import AccordionDetails from '@mui/material/AccordionDetails'
import ControlRenderer from '../ControlRenderer'
import ControlsEmptyDropZone from './components/ControlsEmptyDropZone'

// ** Icon Imports
import Icon from 'src/@core/components/icon'

const AccordionControl = React.memo(props => {
  //console.log('AccordionControl props', props)
  const { prop, formObject } = props
  //const formObject = useSelector(state => state.objects.objectData[props.obId], shallowEqual)
  //console.log('Accordion prop', prop)
  //console.log('Accordion formObject', formObject)

  const [acExpanded, setAcExpanded] = useState(prop?.expanded ?? true)

  const handleChange = () => (event, isExpanded) => {
    setAcExpanded(!acExpanded)
  }

  const accordionContent = useMemo(
    () => (
      <Accordion
        expanded={acExpanded}
        onChange={handleChange()}
        style={{ flexGrow: 1, width: '100%', marginBottom: prop?.style?.marginBottom ?? '0x', marginTop: '0px' }}
      >
        <AccordionSummary
          id={`acc-pnl-head-${prop.key}`}
          aria-controls={`panel-content--${prop.key}`}
          expandIcon={prop?.label ? <Icon fontSize='1rem' icon='tabler:chevron-down' /> : null}
        >
          <Typography>{prop?.label}</Typography>
        </AccordionSummary>
        <AccordionDetails>
          {formObject && Array.isArray(prop.controls) && prop.controls.length > 0 ? (
            <Grid container spacing={5} sx={{ marginTop: '0px' }}>
              {prop.controls.map((propDef, index) =>
                propDef.key !== 'ACCORDIAN' ? (
                  <ControlRenderer key={`grd-${propDef.key}|${index}`} {...props} prop={propDef} />
                ) : null
              )}
            </Grid>
          ) : (
            <ControlsEmptyDropZone
              devMode={props?.devMode}
              parentKey={prop.key}
              formObject={formObject}
              openModal={props.openModal}
              closeModal={props.closeModal}
              minHeight={40}
              bandMin={28}
            />
          )}
        </AccordionDetails>
      </Accordion>
    ),
    [prop, acExpanded]
  )

  return (
    <div style={{ display: 'flex', width: '100%', marginTop: '-4px', marginBottom: '4px' }}>{accordionContent}</div>
  )
})

export default AccordionControl
