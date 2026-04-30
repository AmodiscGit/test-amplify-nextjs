import { useState, useEffect, useRef } from 'react'
import { useDebouncedAutoApply } from 'src/s48/Admin/s48Hooks/appHooks'

import Button from '@mui/material/Button'
import Grid from '@mui/material/Grid'
import Typography from '@mui/material/Typography'
import Alert from '@mui/material/Alert'

import ErrorBoundary from 'src/s48/Admin/s48ViewsDynamic/ErrorBoundary'
import { jsonrepair } from 'jsonrepair'
import Editor from '@monaco-editor/react'

export const JSONEdit = props => {
  const { json, onUpdate } = props
  const [jsonText, setJsonText] = useState('{}')
  const [isValidJSON, setIsValidJSON] = useState(true)
  const [isEdited, setIsEdited] = useState(false)
  const [repairMessage, setRepairMessage] = useState(undefined)

  useEffect(() => {
    setJsonText(formatJSON(json))
  }, [json])

  const unFormatJSON = JSONString => {
    try {
      const parsed = JSON.parse(JSONString)
      return JSON.stringify(parsed)
    } catch (error) {
      return null
    }
  }

  const originalJSON = useRef(unFormatJSON(json))

  const formatJSON = JSONString => {
    try {
      const parsed = JSON.parse(JSONString)
      const permsString = JSON.stringify(parsed, null, 2)
      return permsString
    } catch (error) {
      setIsValidJSON(false)
      return JSONString
    }
  }

  const validateJSON = JSONString => {
    try {
      const parsed = JSON.parse(JSONString)
      setIsValidJSON(true)
    } catch (error) {
      setIsValidJSON(false)
    }
  }

  const onSetTextCode = value => {
    setJsonText(value) // Update this line
    validateJSON(value)
    // console.log("originalJSON", originalJSON.current)
    //console.log("editedJSON", unFormatJSON(value))
    setIsEdited(originalJSON.current !== unFormatJSON(value))
  }

  const onDiscardChanges = () => {
    const formattedJSON = formatJSON(originalJSON.current)
    setJsonText(formattedJSON)
    setIsEdited(false)
  }

  const onRepair = () => {
    try {
      const repaired = jsonrepair(jsonText)
      const formattedJSON = formatJSON(repaired)
      setJsonText(formattedJSON)
      setRepairMessage(null)
      validateJSON(repaired)
      setIsEdited(originalJSON.current !== unFormatJSON(repaired))
    } catch (error) {
      setRepairMessage('Unable to repair JSON')
    }
  }

  const onApplyChanges = () => {
    if (isValidJSON === true) {
      try {
        onUpdate && onUpdate(jsonText)
        originalJSON.current = unFormatJSON(jsonText)
        setIsEdited(false)
      } catch {}
    }
  }

  // Auto-apply after 600ms when JSON is valid and edited (reduce caret jump frequency)
  useDebouncedAutoApply({
    value: jsonText,
    isValid: isValidJSON,
    isEdited,
    apply: () => onApplyChanges(),
    delay: 600
  })

  return (
    <Grid container spacing={2} style={{ width: '100%' }}>
      {isValidJSON === false ? (
        <Grid item xs={12}>
          <Alert
            severity='warning'
            action={
              <Button color='inherit' variant='outlined' size='small' sx={{ mr: 2 }} onClick={onRepair}>
                Repair
              </Button>
            }
          >{`JSON is not valid..z ${repairMessage ?? 'Click repair to try to fix common issues.'}`}</Alert>
        </Grid>
      ) : (
        <Grid item xs={12}>
          {isEdited === false ? (
            <Alert severity='info' action={<></>}>
              JSON is valid
            </Alert>
          ) : (
            <Alert
              severity='success'
              action={
                <>
                  <Button color='inherit' size='small' sx={{ mr: 2 }} onClick={onDiscardChanges}>
                    Discard
                  </Button>
                  <Button color='inherit' variant='outlined' size='small' onClick={onApplyChanges}>
                    Apply changes
                  </Button>
                </>
              }
            >
              JSON valid and edited
            </Alert>
          )}
        </Grid>
      )}
      <Grid item xs={12}>
        <div>
          <ErrorBoundary>
            <Editor
              height='300px'
              defaultLanguage='json'
              defaultValue={jsonText}
              onChange={val => onSetTextCode(val ?? '')}
              theme='vs-dark'
              options={{
                minimap: { enabled: false },
                scrollBeyondLastLine: false,
                wordWrap: 'on',
                fontSize: 14,
                automaticLayout: true
              }}
            />
          </ErrorBoundary>
        </div>
      </Grid>
    </Grid>
  )
}

export default JSONEdit
