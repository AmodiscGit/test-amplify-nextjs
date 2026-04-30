// ** React Imports
import React, { useEffect, useMemo, useState } from 'react'
import { throttle } from 'lodash'
import { useDispatch, useSelector, shallowEqual } from 'react-redux'

// ** MUI Imports
import Grid from '@mui/material/Grid'
import Stack from '@mui/material/Stack'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'

import ControlRenderer from '../formRendering/ControlRenderer'
import RootEmptyDropZone from '../formRendering/layoutControls/components/RootEmptyDropZone'
import ControlLibraryPanel from './ControlLibraryPanel'

import { useObject, useTemplate, useWindowManager } from '../../s48Hooks/appHooks'

/**
 * WindowFormBase Component
 *
 * Renders different forms based on the provided store or stateName.
 *
 * @param {Object} props - Component props
 * @param {Object} props.Components - Additional components to render
 * @returns {JSX.Element} The rendered form component
 */
const WindowEditor = React.memo(
  ({ ...props }) => {
    //console.log('WindowEditor RERENDER', props.id)
    const formObject = useObject(props.id)
    const { template } = useTemplate(props.id)
    const { openWindow, devMode } = useWindowManager()
    const isMock = false
    const mockEdit = null
    const zIndex = 0
    const abilitesCan = []
    const ability = ''
    const user = null

    const { id, openModal, closeModal, isOpen } = props

    const containerRef = React.useRef(null)
    const devPanelRef = React.useRef(null)

    // Catch Cmd+S (Mac) or Ctrl+S (Windows/Linux) when mouse is over this area
    useEffect(() => {
      const handleKeyDown = e => {
        // Check for Cmd+S or Ctrl+S
        if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
          if (formObject?.isEdited) {
            // Ensure the formObject is marked as edited)
            e.preventDefault()
            e.stopPropagation()

            console.log('Save triggered from WindowContent')
          }
        }
      }

      window.addEventListener('keydown', handleKeyDown)
      return () => window.removeEventListener('keydown', handleKeyDown)
    }, [formObject?.isEdited])

    const setProperty = (prop, value) => {
      console.log('setProperty', prop, value)
      formObject[prop] = value
    }

    const setProperties = props => {
      console.log('setProperties', props)
      throw new Error('setProperties not implemented')
    }

    // // Control hover handlers - delegate to dev panel
    // const handleControlMouseEnter = propDef => {
    //   if (devMode && devPanelRef.current?.handleControlHover ) {
    //     devPanelRef.current.handleControlHover(propDef)
    //   }
    // }

    // const handleControlMouseLeave = () => {
    //   if (devMode && devPanelRef.current?.handleControlLeave) {
    //     devPanelRef.current.handleControlLeave()
    //   }
    // }

    if (!formObject) {
      return (
        <Stack>
          <Alert severity='warning'>Loading Document data...</Alert>
        </Stack>
      )
    }
    if (!template) {
      return (
        <Stack>
          {!formObject ? <Alert severity='info'>Loading document</Alert> : null}
          {formObject ? (
            <>
              <Alert severity='success'>
                Loaded: {formObject?.objName}. {formObject?.nodeId ? 'The document is in workflow' : ''}
              </Alert>
              <Alert severity='info'>'Loading form...'</Alert>
            </>
          ) : null}
        </Stack>
      )
    } else {
      const hasControls = Array.isArray(template) && template.length > 0
      // Disable DevInspector for system namespaces
      const ns = (formObject?.nameSpace || '').split('>>')[0]
      const showDevPanel = devMode === true && !(typeof ns === 'string' && ns.startsWith('S48.SYS'))
      return (
        <Box ref={containerRef} sx={{ position: 'relative', width: '100%', height: '100%', display: 'flex' }}>
          {/* Main form content - takes remaining space */}
          <Box
            data-form-area
            sx={{
              position: 'relative',
              flexGrow: 1,
              marginRight: showDevPanel ? '20px' : '0px',
              transition: 'margin-right 0.3s ease-in-out'
            }}
          >
            <Grid container style={{ marginTop: '0px' }}>
              {formObject && hasControls
                ? template.map((propDef, index) => (
                    <ControlRenderer
                      key={`grd-${propDef.key}|${index}`}
                      prop={propDef}
                      obId={id}
                      winId={id}
                      isMock={isMock}
                      mockEdit={mockEdit}
                      formObject={formObject}
                      setProperty={setProperty}
                      setProperties={setProperties}
                      templateInfo={template}
                      openNewWindow={openWindow}
                      abilitesCan={abilitesCan}
                      ability={ability}
                      user={user}
                      devMode={showDevPanel}
                      zIndex={zIndex}
                      openModal={openModal}
                      closeModal={closeModal}
                      isOpen={isOpen}
                    />
                  ))
                : formObject && (
                    <Box sx={{ width: '100%', mt: 2 }}>
                      <RootEmptyDropZone
                        devMode={showDevPanel}
                        formObject={formObject}
                        openModal={openModal}
                        closeModal={closeModal}
                        minHeight={160}
                      />
                    </Box>
                  )}
            </Grid>
          </Box>

          {/* Control Library Panel */}
          {showDevPanel ? (
            <ControlLibraryPanel ref={devPanelRef} winId={id} formObject={formObject} containerRef={containerRef} />
          ) : null}
        </Box>
      )
    }
  },
  (prevProps, nextProps) => {
    // And assume that if winId doesn't change, then formObject, template, and obId haven't changed,

    return prevProps.id === nextProps.id
  }
)

export default WindowEditor
