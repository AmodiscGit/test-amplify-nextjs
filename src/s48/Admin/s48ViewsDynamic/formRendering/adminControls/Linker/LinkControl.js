import { useState, useEffect, use } from 'react'
import { useDispatch } from 'react-redux'
import { IconButton, Alert, Box, Button } from '@mui/material'
import Icon from 'src/@core/components/icon'

import { useLinks, useWindowManager } from 'src/s48/Admin/s48Hooks/appHooks'

// import LinkedListTable from './LinkedListTable'
import PropertyGenericEditorModal from '../../../windows/devComponents/PropertyGenericEditorModal'
import LinkGroupHeader from './LinkGroupHeader'
import LinkAddItemDialog from './LinkAddItemDialog'
import LinkLineItem from './LinkLineItem'

//DO NOT USE THIS  - USE LinkerControl.js INSTEAD
export const LinkControl = props => {
  //console.log(`LinkControl props`, props)
  return null
  const { prop, formObject } = props
  const dispatch = useDispatch()
  const { devMode } = useWindowManager()
  const { keywords, reason, direction, buttonText } = props.prop?.linklist
  const { lookups } = props.prop?.linklist || []

  const { allLinks } = useLinks({ direction: lookups?.direction ?? direction, obId: formObject?.obId })

  const handleAdd = () => {
    //console.log(`handleAdd click`)
    //setShowNew(true)
  }

  const refreshList = () => {
    setRefreshListState(Date.now())
  }

  const handleViewLinkedObjectClick = event => {
    // console.log(`handleViewLinkedObjectClick = (event)`, event)
    // dispatch(storeFuncs.setModalEditorObIdState({ data: event.obId, stateName: store.stateName }))
  }

  const handlePropEditOpenModal = () => {
    props.openModal({
      component: (
        <PropertyGenericEditorModal
          formObject={formObject}
          nameSpace={formObject.nameSpace}
          closeModal={props.closeModal}
          prop={prop}
        />
      ),
      width: 95,
      height: 90
    })
  }

  return (
    <Box sx={{ width: '100%', padding: '10px', bgcolor: 'background.paper' }}>
      <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
        {devMode ? (
          <IconButton onClick={handlePropEditOpenModal} size='small'>
            <Icon icon='akar-icons:edit' fontSize={18} />
          </IconButton>
        ) : null}
      </Box>
      {lookups?.length > 0 ? (
        lookups.map((linkGroup, idx) => {
          return (
            <Box key={idx} sx={{ mt: 2 }}>
              <LinkGroupHeader linkGroup={linkGroup} linkList={allLinks} direction={direction} {...props} />
              {/* You can add more rendering logic for each group here */}
            </Box>
          )
        })
      ) : (
        <Alert severity='info' sx={{ mt: 2 }}>
          No link groups are defined. Please define the link groups in the property settings.
        </Alert>
      )}
    </Box>
  )
}

export default LinkControl
