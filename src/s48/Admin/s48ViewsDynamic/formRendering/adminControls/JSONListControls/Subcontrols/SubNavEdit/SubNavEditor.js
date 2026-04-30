import React, { useState, useEffect, useRef } from 'react'
import { cloneDeep } from 'lodash'
import Button from '@mui/material/Button'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import Grid from '@mui/material/Grid'
import FormControlLabel from '@mui/material/FormControlLabel'
import Select from '@mui/material/Select'
import InputLabel from '@mui/material/InputLabel'
import FormControl from '@mui/material/FormControl'
import TextField from '@mui/material/TextField'
import IconButton from '@mui/material/IconButton'
import Checkbox from '@mui/material/Checkbox'
import FormGroup from '@mui/material/FormGroup'
import Icon from 'src/@core/components/icon'
import List from '@mui/material/List'
import Badge from '@mui/material/Badge'

import SideBarNavItem from './SideBarNavItem'
import SubNavEditorDialog from './SubNavEditorWindowedDialog'

import ListItemStyled from './SubNavListItemStyled'
import ListItemIcon from '@mui/material/ListItemIcon'
import ListItemText from '@mui/material/ListItemText'

export const SubNavEditor = props => {
  //console.log('??????? SubNavEditor props', props)
  const { moduleConfig, item, onUpdate, onDelete, openModal, closeModal, isOpen } = props
  const [itemEdits, setItemEdits] = useState(item)
  const [itemCount, setItemCount] = useState(4)
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)

  useEffect(() => {
    if (!item.name) {
      const newItem = cloneDeep(newSubNavTemplate)
      newItem.tid = item.tid
      //console.log(`SubNavEditor new item`, newItem)
      setItemEdits(newItem)
      onUpdate(newItem)
      //setShowDialog(true)
    }
  }, [item])

  const newSubNavTemplate = {
    tid: null,
    name: 'New module',
    icon: 'material-symbols:menu',
    type: 'nameSpace',
    typeFilter: 'NAMESPACE',
    perms: [
      {
        action: 'manage',
        subject: 'All'
      }
    ],
    showCount: false,
    contentArea: 'table',
    actions: []
  }

  const handleOpenModal = () => {
    openModal(
      <SubNavEditorDialog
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
    }, 1000)
  }

  const handleDelete = () => {
    setShowDeleteDialog(false)
    onDelete(itemEdits)
  }

  const dialogUpdate = obj => {
    console.log(`obj from dialog`, obj)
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
          Are you sure you want to delete the module sub menu: {item?.name}
        </Alert>
      </div>
    )
  }

  return (
    <>
      <Grid container spacing={1}>
        <Grid item xs={3} sx={{ paddingLeft: '10px', paddingRight: '10px' }}>
          <List dense sx={{ marginTop: '2px', backgroundColor: 'white' }}>
            {/* <SideBarNavItem item={item} /> */}
            {/* PUT THIS INLINE AS IT WAS RENDERING UNESSESARILY */}
            <ListItemStyled
              key={`subnav-${itemEdits.tid}`}
              sx={{
                cursor: 'pointer',
                borderLeftColor: 'transparent',
                '&:hover': {
                  backgroundColor: itemEdits.name ? 'rgba(0, 0, 0, 0.04)' : 'inherit'
                }
              }}
            >
              <ListItemIcon
                sx={{
                  color: 'text.secondary'
                }}
              >
                <Icon icon={itemEdits?.icon ?? 'material-symbols:data-object'} />
              </ListItemIcon>
              <ListItemText
                primary={`${itemEdits.name}`}
                primaryTypographyProps={{
                  noWrap: true,
                  sx: { fontWeight: 500 }
                }}
              />
              {itemEdits?.showCount === true ? <Badge badgeContent={itemCount} color='primary' /> : null}
            </ListItemStyled>
          </List>
        </Grid>
        <Grid item xs={2}>
          <TextField
            fullWidth
            autoComplete='off'
            label={`Sub nav name x`}
            name='input-control'
            variant='standard'
            defaultValue={itemEdits?.name}
            onChange={evt => setProperty('name', evt.target.value)}
          />
        </Grid>
        <Grid item xs={2}>
          <FormControl variant='standard' fullWidth style={{ position: 'relative' }}>
            <InputLabel htmlFor={`seltype-${item.tid}`}>Query type</InputLabel>
            <Select
              native
              id={`seltype-${item.tid}`}
              fullWidth
              onChange={evt => setProperty('type', evt.target.value)}
              label={`Query type`}
              value={itemEdits?.type || 'nameSpace'}
              style={{ paddingRight: '40px' }}
            >
              <option label='select'></option>
              <option value='nameSpace' label='nameSpace'></option>
              <option value='parentId' label='parentId'></option>
              <option value='silo' label='silo'></option>
              <option value='workflow' label='workflow'></option>
              <option value='node' label='workflow node'></option>
              <option value='assigned' label='assigned to me'></option>
            </Select>
          </FormControl>
        </Grid>
        <Grid item xs={2}>
          <FormControl variant='standard' fullWidth style={{ position: 'relative' }}>
            <InputLabel htmlFor={`contentarea-${item.tid}`}>Content area</InputLabel>
            <Select
              native
              id={`contentarea-${item.tid}`}
              fullWidth
              onChange={evt => setProperty('contentArea', evt.target.value)}
              label={`Content area`}
              value={itemEdits?.contentArea || 'table'}
              style={{ paddingRight: '40px' }}
            >
              <option value='table' label='table'></option>
              <option value='tree' label='tree'></option>
              <option value='custom' label='custom'></option>
            </Select>
          </FormControl>
        </Grid>
        <Grid item xs={2} sx={{ marginTop: '10px' }}>
          <FormGroup row sx={{ marginLeft: '10px' }}>
            <FormControlLabel
              label='Count'
              fontSize='small'
              control={
                <Checkbox
                  name='basic-checked'
                  checked={item?.showCount === true}
                  onChange={evt => {
                    setProperty('showCount', evt.target.checked)
                  }}
                />
              }
            />
          </FormGroup>
        </Grid>
        <Grid
          item
          xs={1}
          sx={{
            marginTop: '10px',
            display: 'flex',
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

export default SubNavEditor
