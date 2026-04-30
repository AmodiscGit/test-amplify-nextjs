import React, { useState, useRef, useEffect } from 'react'
import { Alert, Box, Typography, Stack, Button, IconButton } from '@mui/material'

import WindowBar from './WindowBar'
import WindowInfoBar from './WindowInfoBar'
import WindowContent from './WindowContent'
import WindowButtons from './WindowButtons'
import useModal from './useModal'
import { useWindowManager, useObject } from 'src/s48/Admin/s48Hooks/appHooks'
import WindowModal from './WindowModal'

import OpenTicketInfo from './ticketing/OpenTicketInfo'
import WindowSaveModal from './WindowSaveModal'

const WindowThumbComponent = props => {
  //console.log('WindowThumbComponent RERENDER', props)
  const { obId } = props
  const { devMode, windowFrame, processingMessage } = useWindowManager(obId)

  const { isOpen, openModal, closeModal, ModalContent, width, height, closeOnBackdrop, showCloseIcon } = useModal()
  const formObject = useObject(props.obId)
  const containerRef = useRef(null)

  if (!formObject) {
    return null
  }

  const scaleValue = 0.9 // Scale down to 90%

  // Calculate scaled width and height based on scaleValue
  const scaledWidth = `${(1 / scaleValue) * 100}%`
  const scaledHeight = `${(1 / scaleValue) * 100}%`

  return (
    <>
      {formObject ? (
        <div
          key={`window-thumb-${formObject?.vid}`}
          style={{
            zIndex: 1,
            width: '100%',
            height: '100%',
            overflow: 'hidden',
            position: 'relative',
            backgroundColor: 'rgba(0, 0, 0, 0.5)', // 50% transparent black
            padding: '5px'
          }}
          className='preview-thumbnail-portal'
          data-thumb-obid={formObject.obId}
          data-thumb-name={formObject?.objName || ''}
          ref={containerRef}
        >
          <Box
            sx={theme => ({
              width: '100%',
              height: '100%',
              overflow: 'hidden',
              backgroundColor: theme.palette.background.paper,
              display: 'flex',
              flexDirection: 'column'
            })}
          >
            <WindowInfoBar id={formObject.obId} />
            <WindowButtons obId={formObject.obId} openModal={openModal} closeModal={closeModal} isOpen={isOpen} />
            {+formObject?.s48openticketcount > 0 ? (
              <OpenTicketInfo
                obId={formObject?.obId}
                sx={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: '100%',
                  zIndex: 1000,
                  backgroundColor: 'rgba(255, 255, 255, 0.8)',
                  padding: '5px',
                  boxShadow: '0px 2px 4px rgba(0, 0, 0, 0.1)',
                  borderRadius: '4px'
                }}
              />
            ) : null}
            <WindowBar
              {...{
                id: formObject.obId,
                windowHeaderStyle: null,
                closeWindowFrame: null,
                isInPanel: true
              }}
            />

            <WindowButtons obId={obId} openModal={openModal} closeModal={closeModal} isOpen={isOpen} />

            {isOpen && (
              <WindowModal
                isOpen={isOpen}
                onClose={closeModal}
                width={width}
                height={height}
                zIndex={(typeof windowFrame?.zIndex === 'number' ? windowFrame.zIndex : 0) + 100}
                portalContainer={containerRef.current}
                scope='window'
                closeOnBackdrop={closeOnBackdrop}
                showCloseIcon={showCloseIcon}
              >
                {ModalContent}
              </WindowModal>
            )}

            <div style={{ flex: '1 1 auto', minHeight: 0, overflow: 'hidden' }}>
              <WindowContent
                key={`window-content-${props.obId}`}
                id={formObject.obId}
                openModal={openModal}
                closeModal={closeModal}
                isThumbnail={true}
                disableToolTip={true}
              />
            </div>
          </Box>
        </div>
      ) : null}
    </>
  )
}

export default WindowThumbComponent
