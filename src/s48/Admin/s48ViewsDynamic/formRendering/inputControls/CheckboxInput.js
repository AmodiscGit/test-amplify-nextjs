import { useEffect, useState } from 'react'
import Typography from '@mui/material/Typography'
import FormControlLabel from '@mui/material/FormControlLabel'
import Checkbox from '@mui/material/Checkbox'
import { emitFormFocusLocal, emitFormUnFocusLocal } from 'src/s48/Admin/s48Emitters/formControlEmitters'

export const CheckboxInput = props => {
  const { prop, setProperty, formObject, canUpdate } = props
  const [anchorEl, setAnchorEl] = useState(null)
  const [isHovered, setIsHovered] = useState(false)

  const getBooleanValue = value => {
    if (typeof value === 'boolean') return value
    if (typeof value === 'string') return value.toLowerCase() === 'true'
    return false
  }

  const defaultValue = getBooleanValue(formObject[prop.key]) ?? getBooleanValue(prop?.defaultValue) ?? false
  const [isChecked, setIsChecked] = useState(defaultValue)
  const [validationMessage, setValidationMessage] = useState('')

  useEffect(() => {
    const mandatoryError = !isChecked && prop.validation?.mandatory
    if (mandatoryError) {
      setValidationMessage(prop.validation?.mandatory?.message)
    } else {
      setValidationMessage('')
    }
  }, [isChecked, prop.validation])

  const handleChange = evt => {
    const value = evt.target.checked
    setIsChecked(value)
    setProperty(prop.key, value.toString(), prop)
  }

  let enterTimer

  const handleMouseEnter = event => {
    clearTimeout(enterTimer) // Clear any existing timer
    enterTimer = setTimeout(() => {
      if (isHovered !== true) {
        //console.log(`Prop hovered`, prop);
        setIsHovered(true)
        setAnchorEl(event.currentTarget)
        //emitFormFocusLocal(store.formObject.obId, prop, store.stateName, store)
      }
    }, 1000) // Delay of 100ms
  }

  const handleMouseLeave = () => {
    clearTimeout(enterTimer) // Clear the timer when mouse leaves
    if (isHovered === true) {
      //console.log(`Prop leave`, prop);
      setIsHovered(false)
      setAnchorEl(null)
      //emitFormUnFocusLocal(store.formObject.obId, prop, store.stateName, store)
    }
  }

  return (
    <div
      style={{ display: 'flex', flexDirection: 'column' }}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <FormControlLabel
        control={
          <Checkbox
            key={`chk-${prop.key}-${formObject.vid}`}
            disabled={canUpdate === false}
            checked={isChecked}
            onChange={handleChange}
            inputProps={{
              readOnly: prop?.readonly || canUpdate === false
            }}
          />
        }
        label={`${prop?.label ?? prop.key} ${canUpdate === false ? '(read only)' : ''}`}
      />
      {/* Display the validation message or helper text */}
      <Typography variant='caption' color={validationMessage ? 'error' : 'textSecondary'}>
        {validationMessage || prop?.helpertext}
      </Typography>
    </div>
  )
}

export default CheckboxInput
