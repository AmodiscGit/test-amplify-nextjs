// React Imports
import { useState } from 'react'

// MUI Imports
import Chip from '@mui/material/Chip'

// Components Imports
import Autocomplete from '@mui/material/Autocomplete'
import TextField from '@mui/material/TextField'


const fixedOptions = ["Operations", "Weighbridge", "Accounts"]

const LinkKeywordEdit = () => {
  // States
  const [value, setValue] = useState([...fixedOptions])

  return (
    <Autocomplete
      multiple
      value={value}
      options={fixedOptions}
      id='autocomplete-fixed-option'
      getOptionLabel={option => option.title || ''}
      renderInput={params => <TextField {...params} label='Fixed tag' placeholder='Favorites' />}
      onChange={(event, newValue) => {
        setValue([...fixedOptions, ...newValue.filter(option => fixedOptions.indexOf(option) === -1)])
      }}
      renderTags={(tagValue, getTagProps) =>
        tagValue.map((option, index) => (
          <Chip
            label={option.title}
            {...getTagProps({ index })}
            disabled={fixedOptions.indexOf(option) !== -1}
            key={index}
            size='small'
          />
        ))
      }
    />
  )
}

export default LinkKeywordEdit
