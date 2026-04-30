import { useState, useEffect } from 'react'
import { useDispatch } from 'react-redux'

import Button from '@mui/material/Button'
import Box from '@mui/material/Box'
import Alert from '@mui/material/Alert'
import Icon from 'src/@core/components/icon'

import * as gqlAPI from 'src/s48/Core/s48GQL/gqlAPI'

import LinkedListTable from './LinkedListTable'
import LinkAddItemDialog from './LinkAddItemDialog'

export const LinkReversedControl = props => {
  const { store, prop } = props
  const dispatch = useDispatch()
  const { keywords, reason } = props.prop.linklist
  const { formObject } = store
  const [refreshListState, setRefreshListState] = useState(null)
  const [linkListItems, setLinkListItems] = useState(null)
  const [showNew, setShowNew] = useState(false)

  //shows all object the object is linked to

  useEffect(() => {
    console.log('>>>> LinkReversedControl Mounted')
    return () => console.log('>>>>> LinkReversedControl Unmounted')
  }, [])

  useEffect(() => {
    const loadLinks = async () => {
      //if (!linkListItems) {
      const listQuery = await gqlAPI.gqlAPIListLinkedObjects(formObject.obId, reason)
      //console.log(`listQuery`, listQuery)
      setLinkListItems(listQuery?.objects)
      //}
    }
    loadLinks()
  }, [refreshListState])

  const handleAdd = () => {
    //console.log(`handleAdd click`)
    setShowNew(true)
  }

  const refreshList = () => {
    setRefreshListState(Date.now())
  }

  const handleViewLinkedObjectClick = event => {
    console.log(`handleViewLinkedObjectClick = (event)`, event)
  }

  return (
    <>
      {showNew === true ? (
        <LinkAddItemDialog
          showDialog={showNew}
          setShowDialog={setShowNew}
          {...props}
          existingLinks={linkListItems}
          refreshList={refreshList}
          handleViewLinkedObjectClick={handleViewLinkedObjectClick}
        />
      ) : null}
      <Box display='flex' justifyContent='flex-end'>
        <Button
          onClick={handleAdd}
          sx={{ marginRight: '10px' }}
          size='small'
          variant='contained'
          startIcon={<Icon icon='ic:baseline-add' />}
        >
          {props?.prop?.linklist?.buttonText ?? 'Add item'}
        </Button>
      </Box>
      {linkListItems ? (
        <LinkedListTable
          items={linkListItems}
          refreshList={refreshList}
          handleViewLinkedObjectClick={handleViewLinkedObjectClick}
          confg={props.prop.linklist}
        />
      ) : (
        <Alert severity='info' icon={<Icon icon='svg-spinners:270-ring' />} variant='filled'>
          Loading linked items...
        </Alert>
      )}
    </>
  )
}

export default LinkReversedControl
