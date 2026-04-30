import { useState, useRef } from 'react'
import { TextField, Popover, MenuItem } from '@mui/material'
import IconButton from '@mui/material/IconButton'
import Icon from 'src/@core/components/icon'

const suggestions = ['apple', 'banana', 'cherry'] // Example options

export const PropertyAutocomplete = () => {
  const [value, setValue] = useState('')
  const [menuAnchor, setMenuAnchor] = useState(null)
  const [iconPosition, setIconPosition] = useState({ top: 0, left: 0, visible: false })
  const inputRef = useRef(null)

  const handleInput = e => {
    setValue(e.target.value)
    updateIconPosition()
  }

  const handleFocus = () => {
    updateIconPosition()
    setIconPosition(prev => ({ ...prev, visible: true }))
  }

  const handleBlur = () => {
    setIconPosition(prev => ({ ...prev, visible: false }))
  }

  const updateIconPosition = () => {
    if (inputRef.current) {
      const input = inputRef.current
      const { selectionStart } = input
      const textMetrics = input.getBoundingClientRect()
      const textValue = input.value.substring(0, selectionStart)
      const span = document.createElement('span')
      span.style.visibility = 'hidden'
      span.style.position = 'absolute'
      span.style.whiteSpace = 'pre'
      span.style.font = window.getComputedStyle(input).font
      span.textContent = textValue
      document.body.appendChild(span)
      const caretOffset = span.offsetWidth
      document.body.removeChild(span)
      setIconPosition({
        top: textMetrics.top + window.scrollY + textMetrics.height / 2 - 12, // Center vertically
        left: textMetrics.left + window.scrollX + caretOffset + 5, // Position to the right of the caret
        visible: true
      })
    }
  }

  const handleIconClick = event => {
    setMenuAnchor(event.currentTarget)
  }

  const handleMenuClose = () => {
    setMenuAnchor(null)
  }

  const handleOptionSelect = option => {
    if (inputRef.current) {
      const input = inputRef.current
      const start = input.selectionStart
      const end = input.selectionEnd
      const currentValue = input.value
      const newValue = `${currentValue.substring(0, start)}${option}${currentValue.substring(end)}`
      setValue(newValue)
      setTimeout(() => {
        input.setSelectionRange(start + option.length, start + option.length) // Move cursor after inserted text
        input.focus()
      }, 0)
    }
    handleMenuClose()
  }

  return (
    <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
      <TextField
        variant='standard'
        value={value}
        onChange={handleInput}
        onFocus={handleFocus}
        onBlur={handleBlur}
        inputRef={inputRef} // Attach ref to the input field
        fullWidth
      />
      {iconPosition.visible && (
        <IconButton
          onClick={handleIconClick}
          sx={{
            position: 'absolute',
            top: iconPosition.top,
            left: iconPosition.left,
            zIndex: 2000000, // Ensure the IconButton is rendered on top
            backgroundColor: 'white', // Optional: Add background to make it stand out
            boxShadow: '0px 4px 6px rgba(0, 0, 0, 0.1)' // Optional: Add shadow for better visibility
          }}
        >
          <Icon icon='material-symbols-light:error-outline' />
        </IconButton>
      )}
      <Popover
        open={Boolean(menuAnchor)}
        anchorEl={menuAnchor}
        onClose={handleMenuClose}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        sx={{ zIndex: 2000000 }} // Ensure the Popover is rendered on top
      >
        {suggestions.map((option, index) => (
          <MenuItem key={index} onClick={() => handleOptionSelect(option)}>
            {option}
          </MenuItem>
        ))}
      </Popover>
    </div>
  )
}

export default PropertyAutocomplete
