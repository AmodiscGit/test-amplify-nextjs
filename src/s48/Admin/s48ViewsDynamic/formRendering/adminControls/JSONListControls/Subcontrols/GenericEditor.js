import React, { useState } from 'react';
import { cloneDeep } from 'lodash'
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import Select from '@mui/material/Select'
import InputLabel from '@mui/material/InputLabel'
import FormControl from '@mui/material/FormControl'
import TextField from '@mui/material/TextField'
import IconButton from '@mui/material/IconButton'
import Icon from 'src/@core/components/icon'


export const GenericEditor = ({ item, onUpdate }) => {
  const [itemEdits, setItemEdits] = useState(item)
  const [showDialog, setShowDialog] = useState(false)

  const setProperty = (key, value) => {
    const editable = cloneDeep(itemEdits) //need this to update state
    editable[key] = value
    onUpdate(editable)
    setItemEdits(editable)
  }

  //TODO: Make this a pop out JSON editor - with warning
  return (
    <>
      <Grid container spacing={1}>
        <Grid item xs={12}>

          <Typography>You need to define an edit type in the metadata or workflow template</Typography>
        </Grid>
        {/* <Grid item xs={2} sx={{
          marginTop: '10px',
          display: 'flex',       // Enables flexbox container properties
          justifyContent: 'right'
        }}>
          <IconButton aria-label='Edit' onClick={() => setShowDialog(true)}>
            <Icon icon='bx:edit' />
          </IconButton>
          <IconButton aria-label='Edit'>
            <Icon icon='material-symbols:security' />
          </IconButton>
          <IconButton aria-label='Delete'>
            <Icon icon='gg:trash' />
          </IconButton>
        </Grid> */}

      </Grid>
    </>

  );
};

export default GenericEditor;
