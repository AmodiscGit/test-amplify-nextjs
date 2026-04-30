import { useEffect, useState } from 'react'
import { Button, Stack, Typography, Chip, Box } from '@mui/material'
import { useObject } from 'src/s48/Admin/s48Hooks/appHooks'
import TicketModal from '../ticketing/TicketModal'

const TicketButton = props => {
  const { obId, nodeId, openModal, closeModal, modalDisable } = props
  const wfNode = useObject(nodeId)
  const formObject = useObject(obId)

  // useEffect(() => {
  //   console.log(`TicketButton formObject.s48openticketcount`, formObject.s48openticketcount)
  // }, [formObject])

  const handleOpenModal = () => {
    openModal({
      component: <TicketModal obId={obId} nodeId={nodeId} closeModal={closeModal} />,
      width: 90,
      height: 90
    })
  }

  const showButton = () => {
    if (formObject?.s48openticketcount === '1') {
      return false
    }
    if (wfNode?.enableticket !== 'true') {
      return false
    }
    if (!formObject) {
      return false
    }
    if (!formObject?.s48openticketcount) {
      return true
    }
    if (formObject?.s48openticketcount === '0') {
      return true
    }
    return wfNode?.enableticket === 'true'
  }

  return (
    <>
      {formObject && showButton() === true ? (
        <Button
          key={`wfIsuueButton-${nodeId}`}
          variant='outlined'
          disabled={modalDisable}
          color={'error'}
          size='small'
          sx={{ ml: 2 }}
          onClick={handleOpenModal}
        >
          Raise Issue
        </Button>
      ) : null}
    </>
  )
}

export default TicketButton
