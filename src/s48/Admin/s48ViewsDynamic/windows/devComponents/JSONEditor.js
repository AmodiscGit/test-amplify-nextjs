import React, { useEffect, useState, useRef } from 'react'
import { useDebouncedAutoApply } from 'src/s48/Admin/s48Hooks/appHooks'

import { Button, Grid, Alert } from '@mui/material'

import { jsonrepair } from 'jsonrepair'
import Editor from '@monaco-editor/react'

import PerfectScrollbar from 'react-perfect-scrollbar'
import 'react-perfect-scrollbar/dist/css/styles.css'
import ErrorBoundary from 'src/s48/Admin/s48ViewsDynamic/ErrorBoundary'

const JSONEditor = props => {
  const { applyJSONChanges } = props //applies to the underlying JSON
  const [isValidJSON, setIsValidJSON] = useState(true)
  const [isEdited, setIsEdited] = useState(false)
  const [jsonText, setJsonText] = useState(null)
  const [repairMessage, setRepairMessage] = useState('')

  const originalJSON = useRef(null)

  useEffect(() => {
    if (!jsonText) {
      //console.log(`props.data`, props.data)
      const jsonString = typeof props.data === 'object' ? JSON.stringify(props.data, null, 2) : formatJSON(props.data)
      //console.log(`jsonString`, jsonString)
      setJsonText(jsonString)
      originalJSON.current = unFormatJSON(jsonString)
    }
  }, [props.data])

  useEffect(() => {
    if (jsonText) {
      const asString = JSON.stringify(props.data, null, 2)
      console.log(`base as string asString`, asString)
      if (jsonText !== asString) {
        const jsonString = typeof props.data === 'object' ? JSON.stringify(props.data, null, 2) : formatJSON(props.data)
        setJsonText(jsonString)
        originalJSON.current = unFormatJSON(jsonString)
        setIsEdited(false)
      }
    }
  }, [props.data])

  const onSetTextCode = value => {
    setJsonText(value)
    validateJSON(value)
    const isEdited = originalJSON.current !== unFormatJSON(value)
    setIsEdited(isEdited)
  }

  const onRepair = () => {
    try {
      const repaired = jsonrepair(jsonText)
      const formattedJSON = formatJSON(repaired)
      setJsonText(formattedJSON)
      setRepairMessage(null)
      validateJSON(repaired)
      const isEdited = originalJSON.current !== unFormatJSON(repaired)
      setIsEdited(isEdited)
    } catch (error) {
      setRepairMessage('Unable to repair JSON')
    }
  }

  const onApplyChanges = () => {
    if (isValidJSON === true) {
      applyJSONChanges(jsonText) //from props
      originalJSON.current = unFormatJSON(jsonText)
      setIsEdited(false)
    }
  }

  const onDiscardChanges = () => {
    const formattedJSON = formatJSON(originalJSON.current)
    setJsonText(formattedJSON)
    setIsEdited(false)
  }

  const unFormatJSON = JSONString => {
    try {
      const parsed = JSON.parse(JSONString)
      return JSON.stringify(parsed)
    } catch (error) {
      console.error('Error in unFormatJSON', error.message)
      return null
    }
  }

  const formatJSON = JSONString => {
    try {
      const parsed = JSON.parse(JSONString)
      const formattedString = JSON.stringify(parsed, null, 2)
      return formattedString
    } catch (error) {
      console.log(`ERROR in formatJSON`, error.message)
      setIsValidJSON(false)
      return JSONString
    }
  }

  const validateJSON = JSONString => {
    try {
      JSON.parse(JSONString)
      setIsValidJSON(true)
    } catch (error) {
      setIsValidJSON(false)
    }
  }

  // Auto-apply after 600ms when JSON is valid and edited to reduce flicker
  useDebouncedAutoApply({
    value: jsonText,
    isValid: isValidJSON,
    isEdited,
    apply: () => onApplyChanges(),
    delay: 600
  })

  return (
    <Grid container spacing={2} style={{ width: '100%', height: '100%' }}>
      {isValidJSON === false ? (
        <Grid item xs={12}>
          <Alert
            severity='warning'
            action={
              <Button color='inherit' variant='outlined' size='small' sx={{ mr: 2 }} onClick={onRepair}>
                Repair
              </Button>
            }
          >
            {`JSON is not valid. ${repairMessage ?? 'Click repair to try to fix common issues.'}`}
          </Alert>
        </Grid>
      ) : (
        <Grid item xs={12} sx={{ marginBottom: '5px' }}>
          {isEdited === false ? (
            <Alert
              severity='info'
              action={
                <>
                  {isEdited === true ? (
                    <Button color='inherit' size='small' sx={{ mr: 2 }} onClick={onDiscardChanges}>
                      Discard
                    </Button>
                  ) : null}
                </>
              }
            >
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
                  <Button color='inherit' variant='outlined' sx={{ mr: 2 }} size='small' onClick={onApplyChanges}>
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

      <Grid item xs={12} sx={{ height: '600px', overflow: 'auto' }}>
        <ErrorBoundary>
          <div
            style={{
              flexGrow: 1,
              display: 'flex',
              flexDirection: 'column'
            }}
          >
            <PerfectScrollbar>
              <Editor
                height='560px'
                defaultLanguage='json'
                defaultValue={jsonText ?? '{}'}
                onChange={val => onSetTextCode(val ?? '{}')}
                theme='vs-dark'
                options={{
                  minimap: { enabled: false },
                  scrollBeyondLastLine: false,
                  wordWrap: 'on',
                  fontSize: 14,
                  automaticLayout: true
                }}
              />
            </PerfectScrollbar>
          </div>
        </ErrorBoundary>
      </Grid>
    </Grid>
  )
}

export default JSONEditor
