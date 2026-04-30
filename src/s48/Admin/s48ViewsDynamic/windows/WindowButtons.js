import { useState, useEffect } from 'react'
import { Alert, Box, Typography, Stack, Button, IconButton } from '@mui/material'
import Icon from 'src/@core/components/icon'
import MetaButtons from './windowButtons/MetaButtons'
import SaveButtons from './windowButtons/SaveButtons'
import CloseButton from './windowButtons/CloseButton'
import CancelButton from './windowButtons/CancelButton'
import WorkflowButtons from './windowButtons/WorkflowButtons'
import TicketButton from './windowButtons/TicketButton'

import { useWindowManager, useObjectAndMeta, useObject } from 'src/s48/Admin/s48Hooks/appHooks'

const WindowButtons = props => {
  //console.log(`WindowButtons`, props)
  const { obId, openModal, closeModal, isOpen } = props

  const { processingMessage, setProcessingMessage } = useWindowManager(obId)

  const objAndMeta = useObjectAndMeta(obId)
  const formObject = useObject(obId) // Ensure we have the latest formObject
  const { metaData } = objAndMeta
  //const [refresh, setRefresh] = useState(false)

  const windowButtonAreaStyle = {
    //backgroundColor: bgcolor,
    height: '40px',
    padding: '3px 10px 3px 3px',
    //cursor: 'move',
    display: 'flex',
    justifyContent: 'flex-end',
    alignItems: 'center',
    flexShrink: 0,
    //border: '1px solid',
    borderColor: theme => theme.palette.divider,
    //backgroundColor: 'red'
    backgroundColor: theme => theme.palette.background.paper,
    boxShadow: '0px 3px 3px rgba(0,0,0,0.12)'
    //transition: 'background-color 0.3s ease' // Optional: Smooth transition
  }

  useEffect(() => {
    //resets the processing message
    if (formObject) {
      setProcessingMessage(formObject.obId, null)
    }
  }, [formObject?.vid])

  // useEffect(() => {
  //   console.log(`BUTTONS Metadata`, metaData)
  // }, [metaData])

  return (
    <>
      {formObject && !processingMessage ? (
        <div
          style={{
            ...windowButtonAreaStyle,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between'
          }}
        >
          {/* Sticky Note IconButton aligned to the far left */}
          <div style={{ display: 'flex', alignItems: 'center' }}>
            {/* <IconButton size='small' sx={{ ml: 1 }} aria-label='Sticky Note'>
              <Icon icon='streamline:new-sticky-note' fontSize={18} />
            </IconButton> */}
          </div>

          {/* Other buttons aligned to the right */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '1px' }}>
            {metaData ? <MetaButtons formObject={formObject} metaData={metaData} modalDisable={isOpen} /> : null}

            <SaveButtons id={formObject.obId} modalDisable={isOpen} />
            {formObject?.nodeId ? (
              <WorkflowButtons
                formObject={formObject}
                openModal={openModal}
                closeModal={closeModal}
                modalDisable={isOpen}
              />
            ) : null}
            <CancelButton id={formObject.obId} modalDisable={isOpen} />
            {formObject?.nodeId && !formObject.isEdited ? (
              <TicketButton
                nodeId={formObject?.nodeId}
                obId={formObject.obId}
                openModal={openModal}
                closeModal={closeModal}
                isOpen={isOpen}
                modalDisable={isOpen}
              />
            ) : null}
            {/* <CloseButton closeWindowFrame={closeModal} /> */}
          </div>
        </div>
      ) : (
        <Box
          sx={{
            ...windowButtonAreaStyle,
            backgroundColor: 'info.main',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            padding: '3px 10px'
          }}
        >
          <Stack direction={'row'} spacing={2} alignItems={'center'} justifyContent='flex-end' sx={{ width: '100%' }}>
            <Typography
              sx={{
                color: 'white',
                fontSize: '0.9rem',
                fontWeight: 'bold',
                ml: 2
              }}
            >
              {processingMessage ?? 'Please wait...'}
            </Typography>
            <Icon icon={'line-md:loading-twotone-loop'} fontSize={20} />
          </Stack>
        </Box>
      )}
    </>
  )
}

export default WindowButtons
