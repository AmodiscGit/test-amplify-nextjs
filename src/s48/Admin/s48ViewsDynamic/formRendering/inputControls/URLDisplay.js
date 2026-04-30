import React from 'react';
import IconButton from '@mui/material/IconButton';
import TextField from '@mui/material/TextField'

// ** Icon Imports
import Icon from 'src/@core/components/icon'

export const URLDisplay = (props) => {
  //console.log(`TextInput`, props)
  const { prop, store, formObject, designMode } = props

  const openInNewTab = () => {
    window.open(formObject[prop.key], '_blank');
  }

  return (
    <div style={{ display: 'flex', alignItems: 'center' }}>
      <TextField
        fullWidth
        label={`${prop?.label ?? prop.key}`}
        name={`input-${prop.key}`}
        variant="standard"
        multiline={!!prop?.rows && prop?.rows > 1}
        rows={prop?.rows ?? 1}
        inputProps={{ readOnly: true }}
        key={`input-${prop.key}`}
        defaultValue={formObject[prop.key]}
        helperText={store?.formValidation?.propMessages?.[prop.key] ?? prop?.helpertext}
      />
      <IconButton color="primary" onClick={openInNewTab}>
        <Icon icon='ion:open-outline' />
      </IconButton>
    </div>
  )
}

export default URLDisplay
