import React, { useState, useEffect, useRef } from 'react'
import { Button, Grid, IconButton, TextField, Autocomplete, FormControl, Snackbar } from '@mui/material'
import Icon from 'src/@core/components/icon'

export const ObjectEditor = ({ object, updateObject }) => {
  const [pairs, setPairs] = useState([])

  const [availableKeys, setAvailableKeys] = useState([
    'objName',
    'nameSpace',
    'parentId',
    'siloA',
    'siloB',
    'siloC',
    'siloD',
    'siloE',
    'siloF',
    'siloG'
  ])
  const [errorPosition, setErrorPosition] = useState({ top: 0, left: 0 })
  const [errorMessage, setErrorMessage] = useState('')
  const inputRefs = useRef([])

  useEffect(() => {
    // Disassemble object into array of pairs
    const newPairs = Object.keys(object).map(key => ({ key, value: object[key], error: '' }))
    setPairs(newPairs)
  }, [object])

  const updateObjectState = newPairs => {
    setPairs(newPairs)

    const newObject = newPairs.reduce((acc, pair) => {
      if (pair.key) acc[pair.key] = pair.value
      return acc
    }, {})
    updateObject(newObject)
  }

  const handleKeyChange = (index, newKey) => {
    let sanitizedKey = ''
    if (newKey) {
      sanitizedKey = newKey.replace(/\s/g, '')
    }

    if (pairs.some((pair, i) => pair.key === sanitizedKey && i !== index)) {
      setErrorMessage('Duplicate key not allowed')
      if (inputRefs.current[index] && inputRefs.current[index].current) {
        const rect = inputRefs.current[index].current.getBoundingClientRect()
        const offsetTop = window.scrollY || document.documentElement.scrollTop
        const offsetLeft = window.scrollX || document.documentElement.scrollLeft
        setErrorPosition({ top: rect.bottom + offsetTop + 8, left: rect.left + offsetLeft + rect.width / 2 })
      }
      return
    }

    const newPairs = pairs.map((pair, i) => (i === index ? { ...pair, key: sanitizedKey, error: '' } : pair))
    updateObjectState(newPairs)
  }

  const handleInputChange = (index, newInputValue) => {
    let sanitizedKey = ''
    if (newInputValue) {
      sanitizedKey = newInputValue.replace(/\s/g, '')
    }

    if (pairs.some((pair, i) => pair.key === sanitizedKey && i !== index)) {
      setErrorMessage('Duplicate key not allowed')
      if (inputRefs.current[index] && inputRefs.current[index].current) {
        const rect = inputRefs.current[index].current.getBoundingClientRect()
        const offsetTop = window.scrollY || document.documentElement.scrollTop
        const offsetLeft = window.scrollX || document.documentElement.scrollLeft
        setErrorPosition({ top: rect.top + offsetTop - 10 - 50, left: rect.left + offsetLeft + rect.width / 2 })
      }
      return
    }

    const newPairs = pairs.map((pair, i) => (i === index ? { ...pair, key: sanitizedKey, error: '' } : pair))
    updateObjectState(newPairs)
  }

  const handleValueChange = (index, newValue) => {
    let sanitizedValue = newValue
    if (sanitizedValue) {
      if (pairs[index].key === 'nameSpace' || pairs[index].key === 'parentId') {
        sanitizedValue = newValue.toUpperCase().replace(/\s/g, '')
      }
    }
    const newPairs = pairs.map((pair, i) => (i === index ? { ...pair, value: sanitizedValue } : pair))
    updateObjectState(newPairs)
  }

  const addPair = () => {
    const newPairs = [...pairs, { key: '', value: '', error: '' }]
    updateObjectState(newPairs)
  }

  const removePair = index => {
    const newPairs = pairs.filter((_, i) => i !== index)
    updateObjectState(newPairs)
  }

  const handleCloseSnackbar = () => {
    setErrorMessage('')
  }

  return (
    <Grid container spacing={2} alignItems='center' sx={{ marginTop: '10px' }}>
      {pairs.map((pair, index) => {
        if (!inputRefs.current[index]) {
          inputRefs.current[index] = React.createRef()
        }
        return (
          <React.Fragment key={index}>
            <Grid item xs={5}>
              <FormControl fullWidth>
                <Autocomplete
                  value={pair.key}
                  inputValue={pair.key}
                  onInputChange={(event, newInputValue) => handleInputChange(index, newInputValue)}
                  onChange={(event, newValue) => handleKeyChange(index, newValue)}
                  options={availableKeys}
                  freeSolo // Allows free typing
                  renderInput={params => (
                    <TextField
                      {...params}
                      label='Key'
                      variant='standard'
                      inputRef={inputRefs.current[index]}
                      error={!!pair.error}
                    />
                  )}
                />
              </FormControl>
            </Grid>
            <Grid item xs={5}>
              <TextField
                fullWidth
                variant='standard'
                label='Value'
                value={pair.value}
                onChange={e => handleValueChange(index, e.target.value)}
                InputProps={{
                  readOnly: pair.key === ''
                }}
              />
            </Grid>
            <Grid item xs={2} sx={{ marginTop: '18px' }}>
              <IconButton onClick={() => removePair(index)} color='error'>
                <Icon icon='ph:trash-bold' fontSize={20} />
              </IconButton>
            </Grid>
          </React.Fragment>
        )
      })}
      <Grid item xs={12}>
        <Button startIcon={<Icon icon='ic:baseline-add' fontSize={20} />} onClick={addPair}>
          Add New Pair
        </Button>
      </Grid>
      <Snackbar
        open={!!errorMessage}
        autoHideDuration={6000}
        onClose={handleCloseSnackbar}
        message={errorMessage}
        anchorOrigin={{ vertical: 'top', horizontal: 'left' }}
        ContentProps={{
          style: {
            position: 'absolute',
            top: `${errorPosition.top}px`,
            left: `${errorPosition.left}px`,
            transform: 'translate(-50%, 0)'
          }
        }}
      />
    </Grid>
  )
}

export default ObjectEditor
