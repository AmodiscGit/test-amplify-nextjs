import React from 'react'
import Popper from '@mui/material/Popper'
import Paper from '@mui/material/Paper'
import TextField from '@mui/material/TextField'
import MenuItem from '@mui/material/MenuItem'

const ObjectLookupInputPopperDisplay = ({
  open,
  popperRef,
  anchorEl,
  lookupList,
  optionValueKey,
  optionLabelKey,
  handleChange
}) => {
  const DEFAULT_MENU_ZINDEX = 2000000
  const [filterText, setFilterText] = React.useState('')

  const handleFilterChange = event => {
    setFilterText(event.target.value)
  }

  // const handleChange = event => {
  //   const { value } = event.target
  //   console.log(`Selected value: ${value}`)
  //   // Add logic for handling selection
  // }

  const displayedOptions = () => {
    if (!filterText) {
      return lookupList
    } else {
      return lookupList.filter(option => option[optionLabelKey].toLowerCase().includes(filterText.toLowerCase()))
    }
  } //
  //  )

  return (
    <Popper
      open={open}
      anchorEl={anchorEl}
      placement='bottom-start'
      style={{ zIndex: DEFAULT_MENU_ZINDEX }}
      ref={popperRef}
    >
      <Paper
        style={{
          minWidth: 'auto',
          maxHeight: '300px',
          overflowY: 'auto'
        }}
      >
        <TextField
          placeholder='Type to filter...'
          variant='standard'
          value={filterText}
          onChange={handleFilterChange}
          fullWidth
          sx={{ padding: '5px' }}
          autoFocus
        />
        <MenuItem key={'CLEAR'} value={'CLEAR'} onClick={() => handleChange({ target: { value: 'CLEAR' } })}>
          CLEAR
        </MenuItem>
        {displayedOptions().map((option, index) => (
          <MenuItem
            key={`${index}-${option.obId}`}
            value={option?.[optionValueKey] ?? option.obId}
            onClick={() =>
              handleChange({
                target: {
                  value: option[optionValueKey] ?? option.obId,
                  label: option[optionLabelKey] ?? option.objName,
                  selectedObj: option
                }
              })
            }
          >
            {option[optionLabelKey] ?? option.objName}
          </MenuItem>
        ))}
      </Paper>
    </Popper>
  )
}

export default ObjectLookupInputPopperDisplay
