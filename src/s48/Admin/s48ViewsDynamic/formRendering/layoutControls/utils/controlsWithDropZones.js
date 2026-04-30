import React from 'react'
import BetweenControlsDropZone from '../BetweenControlsDropZone'

/**
 * Enhanced controls renderer that adds between-control drop zones for layout controls
 * This utility helps integrate drop zones between sibling layout controls
 */
export const renderControlsWithDropZones = (controls, props, ControlRenderer) => {
  const { formObject, devMode } = props

  if (!controls || !Array.isArray(controls)) {
    return null
  }

  return controls.map((control, index) => {
    const isLayoutControl = ['CARD', 'BOX', 'ACCORDION', 'TAB', 'ROW', 'COLUMNS'].includes(control.type)

    return (
      <React.Fragment key={`control-with-zones-${control.key}-${index}`}>
        {/* Drop zone before first layout control */}
        {index === 0 && isLayoutControl && (
          <BetweenControlsDropZone
            beforeControlKey={null}
            afterControlKey={control.key}
            formObject={formObject}
            devMode={devMode}
            openModal={props.openModal}
            closeModal={props.closeModal}
          />
        )}

        {/* Render the actual control */}
        <ControlRenderer key={`ctrl-${control.key}-${index}`} {...props} prop={control} />

        {/* Drop zone after each layout control (but not after the last one if next is not layout) */}
        {isLayoutControl && (
          <BetweenControlsDropZone
            beforeControlKey={control.key}
            afterControlKey={index < controls.length - 1 ? controls[index + 1].key : null}
            formObject={formObject}
            devMode={devMode}
            openModal={props.openModal}
            closeModal={props.closeModal}
          />
        )}
      </React.Fragment>
    )
  })
}

/**
 * Check if a control is a layout control type
 */
export const isLayoutControl = controlType => {
  const layoutControlTypes = ['CARD', 'BOX', 'ACCORDION', 'TAB', 'ROW', 'COLUMNS', 'PATH']
  return layoutControlTypes.includes(controlType)
}

/**
 * Simple version that only adds drop zones between layout controls at the same level
 */
export const renderLayoutControlsWithDropZones = (controls, props, ControlRenderer) => {
  const { formObject, devMode } = props

  if (!controls || !Array.isArray(controls)) {
    return null
  }

  const layoutControls = controls.filter(control => isLayoutControl(control.type))

  if (layoutControls.length === 0) {
    // No layout controls, render normally
    return controls.map((control, index) => (
      <ControlRenderer key={`ctrl-${control.key}-${index}`} {...props} prop={control} />
    ))
  }

  return controls.map((control, index) => {
    const currentIsLayout = isLayoutControl(control.type)
    const nextControl = controls[index + 1]
    const nextIsLayout = nextControl ? isLayoutControl(nextControl.type) : false

    return (
      <React.Fragment key={`layout-control-with-zones-${control.key}-${index}`}>
        {/* Drop zone before first control if it's a layout control */}
        {index === 0 && currentIsLayout && (
          <BetweenControlsDropZone
            beforeControlKey={null}
            afterControlKey={control.key}
            formObject={formObject}
            devMode={devMode}
          />
        )}

        {/* Render the control */}
        <ControlRenderer key={`ctrl-${control.key}-${index}`} {...props} prop={control} />

        {/* Drop zone after layout controls */}
        {currentIsLayout && (
          <BetweenControlsDropZone
            beforeControlKey={control.key}
            afterControlKey={nextControl?.key || null}
            formObject={formObject}
            devMode={devMode}
          />
        )}
      </React.Fragment>
    )
  })
}
