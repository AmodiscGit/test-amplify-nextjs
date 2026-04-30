import { useEffect, useState } from 'react'
import TextField from '@mui/material/TextField'
import { formatDateTemplate } from 'src/s48/Core/s48Utilities/timeUtils'

export const LocalDateDisplay = (props) => {
  //console.log(`TextInput`, props)
  const { prop, formObject, dispatch, store, canUpdate, designMode } = props
  const defaultValue = formObject[prop.key] ?? prop?.defaultValue ?? ''

  return (
    <TextField
      fullWidth
      label={`${prop?.label ?? prop.key}`}
      name={`input-${prop.key}`}
      variant="standard"
      inputProps={{ readOnly: true }}
      key={`input-${prop.key}`}
      defaultValue={formatDateTemplate(defaultValue, 'dd - DD mm YY')}
      helperText={prop?.helpertext}
    />
  )
}

export default LocalDateDisplay
