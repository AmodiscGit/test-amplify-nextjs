import React, { useState, useEffect, useRef } from 'react'
import { cloneDeep } from 'lodash'
import Button from '@mui/material/Button'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Grid from '@mui/material/Grid'
import Select from '@mui/material/Select'
import InputLabel from '@mui/material/InputLabel'
import FormControl from '@mui/material/FormControl'
import TextField from '@mui/material/TextField'
import IconButton from '@mui/material/IconButton'
import Icon from 'src/@core/components/icon'

import ActionEditorWindowedDialog from './ActionEditorWindowedDialog'

export const ActionEditor = props => {
  console.log(`ActionEditor props`, props)
  const { moduleConfig, item, onUpdate, onDelete, controlVariant, openModal, closeModal, isOpen } = props
  const [itemEdits, setItemEdits] = useState(item)
  const [showDialog, setShowDialog] = useState(false)
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)

  useEffect(() => {
    //console.log(`ActionEditor item`, item)
    if (!item.name) {
      const newItem = cloneDeep(newItemTemplate)
      newItem.tid = item.tid
      newItem.name = item.tid
      console.log(`ActionEditor new item`, newItem)
      setItemEdits(newItem)
      onUpdate(newItem)
      setShowDialog(true)
    }
  }, [item])

  useEffect(() => {
    //console.log(`useEffect ActionEdit itemEdits`, itemEdits)
  }, [itemEdits])

  const newItemTemplate = {
    tid: null,
    name: 'Ref',
    text: 'New button',
    perms: [
      {
        action: 'manage',
        subject: 'All'
      }
    ],
    action: 'create',
    object: {
      objName: 'New module',
      nameSpace: 'NAMESPACE'
    },
    color: 'primary',
    variant: 'contained'
  }

  const handleOpenModal = () => {
    openModal(
      <ActionEditorWindowedDialog
        {...props}
        moduleConfig={moduleConfig}
        show={isOpen}
        item={itemEdits}
        setItem={setItemEdits}
        dialogUpdate={dialogUpdate}
      />
    )
  }

  const setPropertyTimeoutRef = useRef(null)

  const setProperty = (key, value) => {
    const editable = cloneDeep(itemEdits)
    editable[key] = value
    setItemEdits(editable)
    if (setPropertyTimeoutRef.current) clearTimeout(setPropertyTimeoutRef.current)
    setPropertyTimeoutRef.current = setTimeout(() => {
      onUpdate(editable)
    }, 500)
  }

  const handleDelete = () => {
    setShowDeleteDialog(false)
    onDelete(itemEdits)
  }

  const dialogUpdate = obj => {
    //console.log(`obj from dialog`, obj)
    onUpdate(obj)
    setItemEdits(obj)
  }

  if (showDeleteDialog === true) {
    return (
      <div className='flex flex-col gap-4'>
        <Alert
          severity='error'
          action={
            <>
              <Button color='inherit' size='small' onClick={() => handleDelete()}>
                Delete
              </Button>
              <Button color='inherit' size='small' onClick={() => setShowDeleteDialog(false)}>
                Cancel
              </Button>
            </>
          }
          variant='outlined'
        >
          Are you sure you want to delete the button: {item?.name}
        </Alert>
      </div>
    )
  }

  return (
    <>
      <Grid container spacing={1}>
        <Grid
          item
          xs={3}
          sx={{
            display: 'flex', // Enables flexbox container properties
            justifyContent: 'center' // Centers the content horizontally
          }}
        >
          <Box sx={{ marginTop: '10px' }}>
            <Button
              size='small'
              onClick={() => setShowDialog(true)}
              color={itemEdits?.color ?? 'primary'}
              variant={itemEdits?.variant ?? 'contained'}
              startIcon={<Icon icon={itemEdits?.icon} fontSize='small' />}
            >
              {itemEdits?.text ?? 'ADD BUTTON TEXT!'}
            </Button>
          </Box>
        </Grid>
        <Grid item xs={2}>
          <TextField
            fullWidth
            autoComplete='off'
            label={`Text for ${item?.action ?? 'create action'}`}
            name='input-control'
            variant='standard'
            defaultValue={itemEdits?.text}
            onChange={evt => setProperty('text', evt.target.value)}
          />
        </Grid>
        <Grid item xs={2}>
          <FormControl variant='standard' fullWidth style={{ position: 'relative' }}>
            <InputLabel htmlFor={`selectcol-${item.tid}`}>Color</InputLabel>
            <Select
              native
              id={`selectcol-${item.tid}`}
              fullWidth
              onChange={evt => setProperty('color', evt.target.value)}
              label={`Colour`}
              value={itemEdits?.color || 'primary'}
              style={{ paddingRight: '40px' }}
              // helperText={store?.formValidation?.propMessages?.[prop.key] ?? prop?.helpertext}// Make space for the IconButton
            >
              <option label='select'></option>
              <option value='primary' label='primary'></option>
              <option value='secondary' label='secondary'></option>
              <option value='info' label='info'></option>
              <option value='warning' label='warning'></option>
              <option value='error' label='error'></option>
            </Select>
          </FormControl>
        </Grid>
        <Grid item xs={2}>
          <FormControl variant='standard' fullWidth style={{ position: 'relative' }}>
            <InputLabel htmlFor={`selectstyle-${item.tid}`}>Style</InputLabel>
            <Select
              native
              id={`selectstyle-${item.tid}`}
              fullWidth
              onChange={evt => setProperty('variant', evt.target.value)}
              label={`Style`}
              value={itemEdits?.variant || 'contained'}
              style={{ paddingRight: '40px' }}
              // helperText={store?.formValidation?.propMessages?.[prop.key] ?? prop?.helpertext}// Make space for the IconButton
            >
              <option value='contained' label='solid'></option>
              <option value='outlined' label='outlined'></option>
              <option value='tonal' label='tonal'></option>
            </Select>
          </FormControl>
        </Grid>
        <Grid item xs={2}>
          <FormControl variant='standard' fullWidth style={{ position: 'relative' }}>
            <InputLabel htmlFor={`selecttype-${item.action}`}>Action</InputLabel>
            <Select
              native
              id={`selecttype-${item.action}`}
              fullWidth
              onChange={evt => setProperty('action', evt.target.value)}
              label={`Action`}
              value={itemEdits?.action || 'create'}
              style={{ paddingRight: '40px' }}
              // helperText={store?.formValidation?.propMessages?.[prop.key] ?? prop?.helpertext}// Make space for the IconButton
            >
              <option value='create' label='create'></option>
              <option value='transform' label='transform'></option>
              <option value='invokeWorkflow' label='workflow'></option>
              <option value='invoke' label='invoke'></option>
            </Select>
          </FormControl>
        </Grid>
        <Grid
          item
          xs={1}
          sx={{
            marginTop: '10px',
            display: 'flex', // Enables flexbox container properties
            justifyContent: 'right'
          }}
        >
          <IconButton aria-label='Edit' onClick={() => handleOpenModal()}>
            <Icon icon='bx:edit' />
          </IconButton>
          <IconButton aria-label='Delete' onClick={() => setShowDeleteDialog(true)}>
            <Icon icon='bx:trash' />
          </IconButton>
        </Grid>
      </Grid>
    </>
  )
}

export default ActionEditor
