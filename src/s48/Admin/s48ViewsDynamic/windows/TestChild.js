import React, { useEffect, useMemo } from 'react'

import { useMetaData, useObject } from '../../s48Hooks/appHooks'

import { Stack, TextField, Typography, Button } from '@mui/material'

export const WindowChildTestRender = props => {
  const { id } = props
  //console.log(`WindowChildTestRender`, props)
  // HOOK: get the dynamic object and extract formObject

  const formObject = useObject(id)
  const metaData = useMetaData(formObject?.nameSpace)

  useEffect(() => {
    console.log('WindowChildTestRender formObject', formObject)
  }, [formObject])

  const updateProperty = e => {
    try {
      formObject[e.target.name] = e.target.value
    } catch (error) {
      console.error('updateProperty error', error)
    }
  }

  // Only recompute output if the formObject (or its key properties) change.
  const memoizedOutput = useMemo(() => {
    console.log('WindowChildTestRender props', id)
    return (
      <>
        {metaData ? (
          <Stack spacing={2} sx={{ p: 2 }} direction={'column'}>
            <TextField
              label='First Name'
              name={'objName'}
              variant='standard'
              value={formObject?.objName || ''}
              onChange={updateProperty}
            />
            {/* {formObject.isEdited ? (
              <Button
                onClick={() => {
                  formObject.save()
                }}
              >
                Save
              </Button>
            ) : null} */}

            {/* <TextField
              label='First Name'
              name={'firstname'}
              value={formObject?.firstname || ''}
              onChange={updateProperty}
            />
            <TextField
              label='Last Name'
              name={'lastname'}
              value={formObject?.lastname || ''}
              onChange={updateProperty}
            /> */}
          </Stack>
        ) : null}
      </>
    )
  }, [id, metaData, formObject])

  return memoizedOutput
}

export default WindowChildTestRender
